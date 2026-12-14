import { setVapidDetails, sendNotification } from 'web-push';
import { User } from './models/User.js';

// Web Push: il server consegna il messaggio al servizio push del browser (Google, Mozilla, Apple...),
// che lo recapita al Service Worker anche se la scheda del sito è chiusa

let attivo = false;

// Le chiavi VAPID sono la "firma" del nostro server verso il servizio push
export function avviaPush() {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;

  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    console.log('Chiavi VAPID mancanti: notifiche push disattivate');
    return;
  }

  setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  attivo = true;
}

// Manda un messaggio a tutti i browser degli utenti che rispettano il filtro,
// ad esempio { _id: idUtente } oppure { ruolo: 'responsabile' }
async function invia(filtro, messaggio) {
  if (!attivo) return;

  try {
    const utenti = await User.find(filtro).select('pushSubscriptions').lean();

    for (const utente of utenti) {
      for (const iscrizione of utente.pushSubscriptions ?? []) {
        try {
          await sendNotification(iscrizione, JSON.stringify(messaggio));
        } catch (err) {
          // 404 e 410: l'iscrizione non esiste più (permesso tolto, browser disinstallato)
          if (err.statusCode === 404 || err.statusCode === 410) {
            await User.updateOne(
              { _id: utente._id },
              { $pull: { pushSubscriptions: { endpoint: iscrizione.endpoint } } }
            );
          } else {
            console.error('Notifica push non inviata:', err.message);
          }
        }
      }
    }
  } catch (err) {
    console.error('Errore nelle notifiche push:', err.message);
  }
}

// La pagina da aprire quando si clicca la notifica
function messaggio(titolo, testo, segnalazione) {
  return { titolo, testo, url: `/segnalazioni/${segnalazione._id}` };
}

function nome(segnalazione) {
  return segnalazione.indirizzo || segnalazione.categoria;
}

export function notificaPresaInCarico(segnalazione) {
  invia({ _id: segnalazione.autore },
    messaggio('Presa in carico', `La tua segnalazione (${nome(segnalazione)}) è stata presa in carico`, segnalazione));
}

export function notificaRisolta(segnalazione) {
  invia({ _id: segnalazione.autore },
    messaggio('Risolta', `La tua segnalazione (${nome(segnalazione)}) è stata risolta`, segnalazione));
}

export function notificaScalata(segnalazione) {
  invia({ ruolo: 'responsabile' },
    messaggio('Segnalazione scalata', `Nessuno ha preso in carico: ${nome(segnalazione)}`, segnalazione));
}

export function notificaAssegnata(segnalazione) {
  invia({ _id: segnalazione.operatore },
    messaggio('Nuova assegnazione', `Ti è stata assegnata: ${nome(segnalazione)}`, segnalazione));
}
