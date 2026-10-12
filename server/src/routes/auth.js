import express from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';

const router = express.Router();

router.post('/registrazione', async (req, res) => { // Endpoint per la registrazione di un nuovo utente
  const { nome, email, password } = req.body;

  if (!password || password.length < 8) { // Controllo della lunghezza della password
    return res.status(400).json({ errore: 'La password deve avere almeno 8 caratteri' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10); // Hashing della password con bcrypt
    const utente = await User.create({ nome, email, passwordHash }); // Creazione del nuovo utente nel database

    res.status(201).json({ // Risposta con i dati dell'utente creato
      id: utente._id,
      nome: utente.nome,
      email: utente.email,
      ruolo: utente.ruolo,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ errore: 'Email già registrata' });
    }
    if (err.name === 'ValidationError') {
      return res.status(400).json({ errore: 'Dati mancanti o non validi' });
    }
    console.error(err);
    res.status(500).json({ errore: 'Errore del server' });
  }
});

export default router;