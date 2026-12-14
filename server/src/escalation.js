import { Report } from './models/Report.js';
import { avvisa } from './realtime.js';
import { notificaScalata } from './push.js';

// Escalation: le segnalazioni che nessuno ha preso in carico entro la scadenza passano al responsabile.
// La scadenza è salvata nel database, quindi non si perde se il server si riavvia.

export async function controllaScadenze() {
  let quante = 0;

  while (true) {
    // Operazione atomica: MongoDB trova UNA segnalazione scaduta e la marca "scalata" in un passo solo.
    // Anche se il controllo girasse due volte insieme, ogni segnalazione verrebbe presa una volta sola
    const segnalazione = await Report.findOneAndUpdate(
      { stato: 'aperta', scalata: false, scadenza: { $lte: new Date() } },
      { scalata: true, $push: { storico: { azione: 'scalata al responsabile' } } },
      { returnDocument: 'after' }
    );

    if (!segnalazione) break; // non ce ne sono altre

    quante++;
    console.log(`Escalation: segnalazione ${segnalazione._id} (${segnalazione.categoria})`);
    avvisa('segnalazione:scalata', segnalazione);
    notificaScalata(segnalazione); // parte una volta sola, perché la segnalazione è presa da un solo controllo
  }

  return quante;
}

// Un solo timer per tutto il server, che ripete il controllo ogni tot secondi
export function avviaEscalation() {
  const secondi = Number(process.env.CONTROLLO_SECONDI) || 30;

  const controlla = async () => {
    try {
      await controllaScadenze();
    } catch (err) {
      console.error('Errore nel controllo delle scadenze:', err.message);
    }
  };

  controlla(); // subito all'avvio, per recuperare quelle scadute mentre il server era spento
  setInterval(controlla, secondi * 1000);
}
