import express from 'express';
import mongoose from 'mongoose';
import authRouter from './routes/auth.js';
import segnalazioniRouter from './routes/segnalazioni.js';
import utentiRouter from './routes/utenti.js';
import pushRouter from './routes/push.js';
import { avviaPush } from './push.js';
import { avviaEscalation } from './escalation.js';
import { avviaRealtime } from './realtime.js';

// La chiave con cui il server firma i token di login: senza non si può partire
if (!process.env.JWT_SECRET) {
  console.error('Manca JWT_SECRET nel file .env');
  process.exit(1);
}

const app = express();

app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/segnalazioni', segnalazioniRouter);
app.use('/api/utenti', utentiRouter);
app.use('/api/push', pushRouter);

app.get('/api/health', (req, res) => {
  const connesso = mongoose.connection.readyState === 1;
  res.json({ server: 'ok', database: connesso ? 'connesso' : 'non connesso' });
});

try {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB connesso');
} catch (err) {
  console.error('Impossibile connettersi a MongoDB:', err.message);
  process.exit(1);
}

avviaPush();

const server = app.listen(3000, (err) => {
  if (err) {
    console.error('Impossibile avviare il server:', err.message);
    process.exit(1);
  }
  console.log('Server in ascolto su http://localhost:3000');
  avviaEscalation();
});

avviaRealtime(server); // Socket.IO usa lo stesso server e la stessa porta delle rotte