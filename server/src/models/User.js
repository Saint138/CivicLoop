import mongoose from 'mongoose';

const userSchema = new mongoose.Schema( 
  {
    nome: { type: String, required: true, trim: true }, // Nome dell'utente, campo obbligatorio e senza spazi iniziali o finali
    email: { // Email dell'utente, campo obbligatorio, unico, in minuscolo e senza spazi iniziali o finali
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    ruolo: { // Ruolo dell'utente: 'cittadino', 'operatore' o 'responsabile'; di default è 'cittadino'
      type: String,
      enum: ['cittadino', 'operatore', 'responsabile'],
      default: 'cittadino',
    },
    // Iscrizioni alle notifiche push: una per ogni browser o telefono su cui l'utente le ha attivate.
    // Le crea il browser; il server le usa per sapere dove spedire la notifica
    pushSubscriptions: [
      {
        _id: false,
        endpoint: { type: String, required: true },
        keys: {
          p256dh: { type: String, required: true },
          auth: { type: String, required: true },
        },
      },
    ],
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);