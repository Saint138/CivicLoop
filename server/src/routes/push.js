import express from 'express';
import { User } from '../models/User.js';
import { verificaToken } from '../middleware/auth.js';

const router = express.Router();

router.use(verificaToken);

// Il browser ha bisogno della chiave pubblica VAPID per iscriversi alle notifiche
router.get('/chiave', (req, res) => {
  res.json({ chiave: process.env.VAPID_PUBLIC_KEY });
});

// Salva l'iscrizione creata dal browser
router.post('/iscrizione', async (req, res) => {
  const { endpoint, keys } = req.body ?? {};

  // L'endpoint è un indirizzo a cui il server spedirà: accettiamo solo stringhe che iniziano con https
  if (
    typeof endpoint !== 'string' ||
    !endpoint.startsWith('https://') ||
    typeof keys?.p256dh !== 'string' ||
    typeof keys?.auth !== 'string'
  ) {
    return res.status(400).json({ errore: 'Iscrizione non valida' });
  }

  // Lo stesso browser può essere usato da utenti diversi: l'iscrizione appartiene solo all'ultimo
  await User.updateMany({}, { $pull: { pushSubscriptions: { endpoint } } });
  await User.updateOne(
    { _id: req.utente.id },
    { $push: { pushSubscriptions: { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } } } }
  );

  res.status(201).json({ messaggio: 'Notifiche attivate' });
});

// Toglie l'iscrizione di questo browser (al logout o se l'utente disattiva le notifiche)
router.delete('/iscrizione', async (req, res) => {
  const { endpoint } = req.body ?? {};

  if (typeof endpoint !== 'string') {
    return res.status(400).json({ errore: 'Iscrizione non valida' });
  }

  await User.updateOne({ _id: req.utente.id }, { $pull: { pushSubscriptions: { endpoint } } });
  res.json({ messaggio: 'Notifiche disattivate' });
});

export default router;
