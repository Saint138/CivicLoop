import express from 'express';
import mongoose from 'mongoose';

const app = express();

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