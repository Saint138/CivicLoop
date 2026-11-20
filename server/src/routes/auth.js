import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { verificaToken } from '../middleware/auth.js';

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

router.post('/login', async (req, res) => { // Endpoint per il login: se i dati sono giusti restituisce un token JWT
  const { email, password } = req.body;

  // Accettiamo solo stringhe: se arrivasse un oggetto (es. {"$ne": null}) la ricerca su MongoDB potrebbe essere ingannata
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ errore: 'Email e password sono obbligatorie' });
  }

  try {
    const utente = await User.findOne({ email: email.toLowerCase().trim() });

    // Stesso messaggio se l'email non esiste o la password è sbagliata, così non si scopre quali email sono registrate
    if (!utente) {
      return res.status(401).json({ errore: 'Credenziali non valide' });
    }

    const passwordGiusta = await bcrypt.compare(password, utente.passwordHash); // Confronto con l'hash salvato
    if (!passwordGiusta) {
      return res.status(401).json({ errore: 'Credenziali non valide' });
    }

    // Il token contiene id e ruolo, firmati con JWT_SECRET: il client non può cambiarli senza rompere la firma
    const token = jwt.sign(
      { id: utente._id, ruolo: utente.ruolo },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      token,
      utente: { id: utente._id, nome: utente.nome, email: utente.email, ruolo: utente.ruolo },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ errore: 'Errore del server' });
  }
});

router.get('/me', verificaToken, async (req, res) => { // Rotta protetta: restituisce i dati dell'utente loggato
  const utente = await User.findById(req.utente.id);

  if (!utente) {
    return res.status(401).json({ errore: 'Utente non trovato' });
  }

  res.json({ id: utente._id, nome: utente.nome, email: utente.email, ruolo: utente.ruolo });
});

export default router;