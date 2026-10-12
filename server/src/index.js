import express from 'express';
import mongoose from 'mongoose';
import authRouter from './routes/auth.js';

const app = express();

app.use(express.json());
app.use('/api/auth', authRouter);

app.get('/api/health', (req, res) => {
  const connesso = mongoose.connection.readyState === 1;
  res.json({ server: 'ok', database: connesso ? 'connesso' : 'non connesso' });
});

try {
  await mongoose.connect('mongodb://localhost:27017/segnalacomune');
  console.log('MongoDB connesso');
} catch (err) {
  console.error('Impossibile connettersi a MongoDB:', err.message);
  process.exit(1);
}

app.listen(3000, (err) => {
  if (err) {
    console.error('Impossibile avviare il server:', err.message);
    process.exit(1);
  }
  console.log('Server in ascolto su http://localhost:3000');
});