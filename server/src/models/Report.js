import mongoose from 'mongoose';

export const CATEGORIE = ['buche', 'illuminazione', 'rifiuti', 'verde', 'arredo'];

const reportSchema = new mongoose.Schema(
  {
    categoria: { type: String, enum: CATEGORIE, required: true },
    descrizione: { type: String, required: true, trim: true, maxlength: 500 },
    indirizzo: { type: String, trim: true }, // facoltativo, es. "Via Roma 42"

    // Punto in formato GeoJSON. Attenzione all'ordine: prima la longitudine, poi la latitudine
    posizione: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },

    stato: { type: String, enum: ['aperta', 'in_carico', 'risolta'], default: 'aperta' },
    scalata: { type: Boolean, default: false }, // true quando passa al responsabile
    scadenza: { type: Date, required: true }, // entro quando va presa in carico

    autore: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    operatore: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    // Note e storico stanno dentro la segnalazione (documenti "embedded"):
    // sono pochi e si leggono sempre insieme a lei
    note: [
      {
        testo: { type: String, required: true },
        autore: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        data: { type: Date, default: Date.now },
      },
    ],
    storico: [
      {
        azione: { type: String, required: true }, // es. "creata", "presa in carico", "risolta"
        utente: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        data: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

// Indice geografico: serve a MongoDB per cercare "i punti vicini a questo punto" (query $near)
reportSchema.index({ posizione: '2dsphere' });

export const Report = mongoose.model('Report', reportSchema);
