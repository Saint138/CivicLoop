import express from 'express';
import { Report, CATEGORIE } from '../models/Report.js';
import { verificaToken, richiediRuolo } from '../middleware/auth.js';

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
    });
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

export default router;
