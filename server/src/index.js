import express from 'express';

const app = express();

app.get('/api/health', (req, res) => {
  res.json({ server: 'ok' });
});

app.listen(3000, () => {
  console.log('Server in ascolto su http://localhost:3000');
});