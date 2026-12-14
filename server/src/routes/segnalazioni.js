import express from 'express';
import mongoose from 'mongoose';
import { Report, CATEGORIE } from '../models/Report.js';
import { User } from '../models/User.js';
import { verificaToken, richiediRuolo } from '../middleware/auth.js';
import { avvisa } from '../realtime.js';
import { notificaPresaInCarico, notificaRisolta, notificaAssegnata } from '../push.js';

const router = express.Router();

const RAGGIO_DUPLICATI = 30; // metri
const RAGGIO_VICINE = 1000; // metri

router.use(verificaToken); // tutte le rotte di questo file richiedono il login

// Controlla che latitudine e longitudine siano numeri sensati
function coordinateValide(lat, lng) {
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

// Condizione "entro tot metri da questo punto", dal più vicino al più lontano
function vicinoA(lat, lng, metri) {
  return {
    $near: {
      $geometry: { type: 'Point', coordinates: [lng, lat] },
      $maxDistance: metri,
    },
  };
}

// Nuova segnalazione (solo cittadini)
router.post('/', richiediRuolo('cittadino'), async (req, res) => {
  const { categoria, descrizione, indirizzo, lat, lng, creaComunque } = req.body;

  if (!CATEGORIE.includes(categoria)) {
    return res.status(400).json({ errore: 'Categoria non valida' });
  }
  if (!coordinateValide(lat, lng)) {
    return res.status(400).json({ errore: 'Posizione non valida' });
  }

  // Controllo duplicati: stessa categoria, non ancora risolta, entro 30 metri
  if (creaComunque !== true) {
    const simili = await Report.find({
      categoria,
      stato: { $ne: 'risolta' },
      posizione: vicinoA(lat, lng, RAGGIO_DUPLICATI),
    });

    if (simili.length > 0) {
      return res.status(409).json({ errore: 'Esiste già una segnalazione simile nelle vicinanze', simili });
    }
  }

  // Quanto tempo c'è per la presa in carico: 48 ore, oppure il valore scritto nel .env
  const minuti = Number(process.env.SCADENZA_MINUTI) || 48 * 60;

  try {
    // autore, stato e scadenza li decide il server: quello che manda il client viene ignorato
    const segnalazione = await Report.create({
      categoria,
      descrizione,
      indirizzo,
      posizione: { coordinates: [lng, lat] },
      scadenza: new Date(Date.now() + minuti * 60 * 1000),
      autore: req.utente.id,
      storico: [{ azione: 'creata', utente: req.utente.id }],
    });
    avvisa('segnalazione:nuova', segnalazione);
    res.status(201).json(segnalazione);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ errore: 'Dati mancanti o non validi' });
    }
    throw err; // gli altri errori li gestisce Express (risposta 500)
  }
});

// Segnalazioni non risolte vicine a un punto: GET /vicine?lat=44.2&lng=12.0&raggio=500
router.get('/vicine', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const raggio = Number(req.query.raggio) || RAGGIO_VICINE;

  if (req.query.lat === undefined || req.query.lng === undefined || !coordinateValide(lat, lng)) {
    return res.status(400).json({ errore: 'Posizione non valida' });
  }

  const segnalazioni = await Report.find({
    stato: { $ne: 'risolta' },
    posizione: vicinoA(lat, lng, raggio),
  }).limit(50);

  res.json(segnalazioni);
});

// Coda di lavoro: segnalazioni non risolte, prima quelle con la scadenza più vicina
router.get('/coda', richiediRuolo('operatore', 'responsabile'), async (req, res) => {
  const segnalazioni = await Report.find({ stato: { $ne: 'risolta' } })
    .sort({ scadenza: 1 })
    .populate('operatore', 'nome'); // al posto dell'id dell'operatore mette il suo nome

  res.json(segnalazioni);
});

// Segnalazioni scalate che aspettano il responsabile (non ancora assegnate a nessuno)
router.get('/scalate', richiediRuolo('responsabile'), async (req, res) => {
  const segnalazioni = await Report.find({ scalata: true, stato: 'aperta' }).sort({ scadenza: 1 });
  res.json(segnalazioni);
});

// Se nell'indirizzo c'è qualcosa che non è un id di MongoDB, rispondiamo subito 404
function controllaId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ errore: 'Segnalazione non trovata' });
  }
  next();
}

// Usata quando un aggiornamento non trova nulla: la segnalazione non esiste, o non è nello stato giusto
async function nonModificata(res, id, codice, messaggio) {
  if (!(await Report.exists({ _id: id }))) {
    return res.status(404).json({ errore: 'Segnalazione non trovata' });
  }
  res.status(codice).json({ errore: messaggio });
}

// Dettaglio di una segnalazione
router.get('/:id', controllaId, async (req, res) => {
  const segnalazione = await Report.findById(req.params.id)
    .populate('operatore', 'nome') // solo il nome: email e password non devono uscire
    .populate('note.autore', 'nome');

  if (!segnalazione) {
    return res.status(404).json({ errore: 'Segnalazione non trovata' });
  }
  res.json(segnalazione);
});

// Presa in carico (solo operatori)
router.patch('/:id/presa-in-carico', richiediRuolo('operatore'), controllaId, async (req, res) => {
  // Operazione atomica: MongoDB controlla il filtro e modifica il documento in un passo solo.
  // Se due operatori premono insieme, solo il primo trova ancora lo stato "aperta"
  const segnalazione = await Report.findOneAndUpdate(
    { _id: req.params.id, stato: 'aperta', scalata: false },
    {
      stato: 'in_carico',
      operatore: req.utente.id,
      $push: { storico: { azione: 'presa in carico', utente: req.utente.id } },
    },
    { returnDocument: 'after' } // restituisce il documento già aggiornato
  );

  if (!segnalazione) {
    return nonModificata(res, req.params.id, 409, 'La segnalazione non è più disponibile');
  }
  avvisa('segnalazione:aggiornata', segnalazione);
  notificaPresaInCarico(segnalazione); // senza await: la risposta non aspetta l'invio
  res.json(segnalazione);
});

// Chiusura: può farla solo l'operatore che ha la segnalazione in carico
router.patch('/:id/risolvi', richiediRuolo('operatore'), controllaId, async (req, res) => {
  const segnalazione = await Report.findOneAndUpdate(
    { _id: req.params.id, stato: 'in_carico', operatore: req.utente.id },
    { stato: 'risolta', $push: { storico: { azione: 'risolta', utente: req.utente.id } } },
    { returnDocument: 'after' }
  );

  if (!segnalazione) {
    return nonModificata(res, req.params.id, 409, 'Puoi risolvere solo una segnalazione che hai in carico');
  }
  avvisa('segnalazione:aggiornata', segnalazione);
  notificaRisolta(segnalazione);
  res.json(segnalazione);
});

// Riassegnazione: il responsabile dà una segnalazione scalata a un operatore
router.patch('/:id/riassegna', richiediRuolo('responsabile'), controllaId, async (req, res) => {
  const { operatoreId } = req.body ?? {};

  // Controlliamo sul database che l'id sia davvero di un operatore
  const operatore = mongoose.isValidObjectId(operatoreId)
    ? await User.findOne({ _id: operatoreId, ruolo: 'operatore' })
    : null;

  if (!operatore) {
    return res.status(400).json({ errore: 'Operatore non valido' });
  }

  const segnalazione = await Report.findOneAndUpdate(
    { _id: req.params.id, scalata: true, stato: { $ne: 'risolta' } },
    {
      stato: 'in_carico',
      operatore: operatore._id,
      $push: { storico: { azione: `riassegnata a ${operatore.nome}`, utente: req.utente.id } },
    },
    { returnDocument: 'after' }
  );

  if (!segnalazione) {
    return nonModificata(res, req.params.id, 409, 'Si possono riassegnare solo le segnalazioni scalate e non risolte');
  }
  avvisa('segnalazione:aggiornata', segnalazione);
  notificaAssegnata(segnalazione);
  notificaPresaInCarico(segnalazione);
  res.json(segnalazione);
});

// Nota: l'operatore solo sulle sue segnalazioni, il responsabile su tutte
router.post('/:id/note', richiediRuolo('operatore', 'responsabile'), controllaId, async (req, res) => {
  const testo = typeof req.body?.testo === 'string' ? req.body.testo.trim() : '';

  if (testo.length === 0 || testo.length > 500) {
    return res.status(400).json({ errore: 'La nota deve avere da 1 a 500 caratteri' });
  }

  const filtro = { _id: req.params.id };
  if (req.utente.ruolo === 'operatore') {
    filtro.operatore = req.utente.id;
  }

  const segnalazione = await Report.findOneAndUpdate(
    filtro,
    { $push: { note: { testo, autore: req.utente.id } } },
    { returnDocument: 'after' }
  );

  if (!segnalazione) {
    return nonModificata(res, req.params.id, 403, 'Puoi aggiungere note solo alle segnalazioni che hai in carico');
  }
  avvisa('segnalazione:aggiornata', segnalazione);
  res.status(201).json(segnalazione);
});

export default router;
