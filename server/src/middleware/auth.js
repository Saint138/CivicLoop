import jwt from 'jsonwebtoken';

// Un middleware è una funzione che Express esegue prima della rotta vera e propria:
// può bloccare la richiesta (risponde subito) oppure lasciarla passare con next()

// Controlla che la richiesta abbia un token valido. Se sì, mette id e ruolo in req.utente
export function verificaToken(req, res, next) {
  const intestazione = req.headers.authorization; // il client manda: Authorization: Bearer <token>

  if (!intestazione || !intestazione.startsWith('Bearer ')) {
    return res.status(401).json({ errore: 'Token mancante' });
  }

  const token = intestazione.slice(7); // toglie "Bearer " e lascia solo il token

  try {
    const dati = jwt.verify(token, process.env.JWT_SECRET); // controlla firma e scadenza
    req.utente = { id: dati.id, ruolo: dati.ruolo };
    next();
  } catch {
    res.status(401).json({ errore: 'Token non valido o scaduto' });
  }
}

// Lascia passare solo gli utenti con uno dei ruoli indicati. Va messo DOPO verificaToken
// Esempio: router.get('/coda', verificaToken, richiediRuolo('operatore', 'responsabile'), ...)
export function richiediRuolo(...ruoli) {
  return (req, res, next) => {
    if (!ruoli.includes(req.utente.ruolo)) {
      return res.status(403).json({ errore: 'Non hai i permessi per questa operazione' });
    }
    next();
  };
}
