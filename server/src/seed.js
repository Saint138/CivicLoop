import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from './models/User.js';
import { Report } from './models/Report.js';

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

// Qualche segnalazione di esempio vicino a Cesena, solo se non ce ne sono ancora
if ((await Report.countDocuments()) === 0) {
  const franco = await User.findOne({ email: 'franco@civicloop.it' });
  const marco = await User.findOne({ email: 'marco@civicloop.it' });
  const scadenza = new Date(Date.now() + 48 * 60 * 60 * 1000);

  const esempi = [
    ['buche', 'Buca profonda all\'incrocio', 'Via Verdi', 0.0012, -0.001],
    ['illuminazione', 'Il lampione è spento da alcune sere', 'Via Roma 42', -0.0018, 0.0021],
    ['rifiuti', 'Rifiuti abbandonati vicino al cassonetto', 'Parcheggio scuole', 0.003, 0.0035],
    ['verde', 'La siepe invade il marciapiede', 'Via Mazzini', -0.003, -0.0028],
    ['arredo', 'Panchina danneggiata', 'Parco giochi', 0.0008, 0.005],
  ];

  for (const [categoria, descrizione, indirizzo, dLat, dLng] of esempi) {
    await Report.create({
      categoria,
      descrizione,
      indirizzo,
      posizione: { coordinates: [12.2464 + dLng, 44.1396 + dLat] },
      scadenza,
      autore: franco._id,
      storico: [{ azione: 'creata', utente: franco._id }],
      // la panchina è già in carico a Marco
      ...(categoria === 'arredo' && { stato: 'in_carico', operatore: marco._id }),
    });
  }
  console.log(`Create ${esempi.length} segnalazioni di esempio`);
}

await mongoose.disconnect();
