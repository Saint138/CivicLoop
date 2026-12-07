import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

// Socket.IO tiene aperta una connessione tra browser e server: così è il server
// ad avvisare il client quando qualcosa cambia, senza ricaricare la pagina

let io = null;

export function avviaRealtime(server) {
  io = new Server(server);

  // Controllo alla connessione, come verificaToken per le rotte
  io.use((socket, next) => {
    try {
      const dati = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
      socket.utente = { id: dati.id, ruolo: dati.ruolo };
      next();
    } catch {
      next(new Error('Token non valido'));
    }
  });

  // Le "stanze" sono gruppi di connessioni. Le sceglie il server in base al token, non il client
  io.on('connection', (socket) => {
    socket.join(`utente:${socket.utente.id}`);
    socket.join(`ruolo:${socket.utente.ruolo}`);
  });
}

// Avvisa operatori, responsabile e il cittadino che ha creato la segnalazione.
// Mandiamo solo il minimo: i dettagli il client li chiede alle rotte, che controllano i permessi
export function avvisa(evento, segnalazione) {
  if (!io) return;

  io.to(['ruolo:operatore', 'ruolo:responsabile', `utente:${segnalazione.autore}`]).emit(evento, {
    id: segnalazione._id,
    categoria: segnalazione.categoria,
    indirizzo: segnalazione.indirizzo,
    stato: segnalazione.stato,
    scalata: segnalazione.scalata,
  });
}
