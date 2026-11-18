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
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);