# CivicLoop

Progetto per l'esame di Applicazioni e Servizi Web (Università di Bologna, 2025/2026).

È una web app per segnalare problemi in città: buche, lampioni spenti, rifiuti, verde e arredo urbano. Il cittadino fa la segnalazione, un operatore la prende in carico e la risolve. Se nessuno la prende entro 48 ore, passa al responsabile.

Ho usato Vue, Node con Express, MongoDB, Socket.IO e le notifiche Web Push.

## Come si avvia

Servono Node.js (dalla versione 20.19) e Docker.

1. Dalla cartella del progetto avviare il database:

   ```
   docker compose up -d
   ```

2. Entrare in `server` e installare:

   ```
   cd server
   npm install
   ```

3. Copiare `.env.example` in `.env`, scrivere un `JWT_SECRET` a piacere (lungo) e aggiungere le chiavi per le notifiche, che si generano con `npx web-push generate-vapid-keys`.

4. Creare gli utenti di prova e avviare il server:

   ```
   npm run seed
   npm run dev
   ```

5. In un altro terminale avviare il sito:

   ```
   cd client
   npm install
   npm run dev
   ```

Il sito è su http://localhost:5173.

## Utenti di prova

La password è `password123` per tutti.

- `franco@civicloop.it`: cittadino
- `marco@civicloop.it` e `laura@civicloop.it`: operatori
- `anna@civicloop.it`: responsabile

Per vedere il passaggio al responsabile senza aspettare due giorni, mettere `SCADENZA_MINUTI=1` nel file `.env`.

## Cosa manca

Il sito è ancora in costruzione: per ora c'è solo il login.

## Icone

Vengono da [Noun Project](https://thenounproject.com) (CC BY 3.0, ritagliate):

- Illuminazione: Brickclay
- Rifiuti: Arjuna Ilham
- Verde: Eskak
- Arredo urbano: Side Project
- Buche: Iconathon (pubblico dominio)
