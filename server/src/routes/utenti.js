import express from 'express';
import { User } from '../models/User.js';
import { verificaToken, richiediRuolo } from '../middleware/auth.js';

const router = express.Router();

// Elenco degli operatori: serve al responsabile per scegliere a chi riassegnare
router.get('/operatori', verificaToken, richiediRuolo('responsabile'), async (req, res) => {
  const operatori = await User.find({ ruolo: 'operatore' }).select('nome').sort({ nome: 1 });
  res.json(operatori);
});

export default router;
