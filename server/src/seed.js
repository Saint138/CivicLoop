import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from './models/User.js';

// Crea gli utenti di prova (solo per lo sviluppo). Chi si registra dal sito è sempre cittadino,
// quindi operatore e responsabile si possono creare solo da qui o direttamente nel database.
// Si lancia con: npm run seed (si può ripetere: non crea due volte lo stesso utente)

const utenti = [
  { nome: 'Franco Verdi', email: 'franco@civicloop.it', ruolo: 'cittadino' },
  { nome: 'Marco Rossi', email: 'marco@civicloop.it', ruolo: 'operatore' },
  { nome: 'Laura Bianchi', email: 'laura@civicloop.it', ruolo: 'operatore' },
  { nome: 'Anna Ferri', email: 'anna@civicloop.it', ruolo: 'responsabile' },
];
const passwordDiProva = 'password123';

await mongoose.connect(process.env.MONGODB_URI);
const passwordHash = await bcrypt.hash(passwordDiProva, 10);

for (const u of utenti) {
  const esiste = await User.findOne({ email: u.email });
  if (esiste) {
    console.log(`Già presente: ${u.email}`);
  } else {
    await User.create({ ...u, passwordHash });
    console.log(`Creato: ${u.email} (${u.ruolo})`);
  }
}

await mongoose.disconnect();
