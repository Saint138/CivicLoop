# CivicLoop

Applicazione web per segnalare disservizi urbani (buche, lampioni spenti, rifiuti, verde incolto, arredo urbano) e seguirne la risoluzione. Se nessun operatore prende in carico una segnalazione entro la scadenza, il server la passa automaticamente al responsabile.

Progetto individuale per il corso di Applicazioni e Servizi Web, Università di Bologna, A.A. 2025/2026.

**Stato:** il server è funzionante (autenticazione, segnalazioni, operatori, escalation, aggiornamento in tempo reale). Sono in sviluppo le notifiche push e l'interfaccia web.

## Ruoli

| Ruolo | Cosa può fare |
|---|---|
| Cittadino | Crea segnalazioni e segue quelle vicine. È il ruolo di chi si registra |
| Operatore | Prende in carico, aggiunge note e chiude le segnalazioni |
| Responsabile | Riceve le segnalazioni scadute e le riassegna a un operatore |

## Tecnologie

Node.js, Express 5, MongoDB con Mongoose, Socket.IO, JWT, bcrypt, Docker (per MongoDB).

## Come avviarlo

Servono Node.js 20.19 o successivo e Docker.

1. Avviare il database dalla cartella principale:

   ```bash
   docker compose up -d
   ```

2. Installare le dipendenze del server:

   ```bash
   cd server
   npm install
   ```

3. Copiare `server/.env.example` in `server/.env` e sostituire `cambiami` con una stringa lunga e casuale.

4. Creare gli utenti di prova e avviare il server:

   ```bash
   npm run seed
   npm run dev
   ```

Il server risponde su `http://localhost:3000` (controllo: `/api/health`).

## Configurazione

| Variabile | Significato |
|---|---|
| `MONGODB_URI` | Indirizzo del database |
| `JWT_SECRET` | Chiave con cui il server firma i token di accesso |
| `SCADENZA_MINUTI` | Tempo per la presa in carico (2880 = 48 ore) |
| `CONTROLLO_SECONDI` | Ogni quanto il server controlla le scadenze |

Per provare l'escalation senza aspettare due giorni basta impostare `SCADENZA_MINUTI=1` e riavviare il server.

## Utenti di prova

Creati da `npm run seed`, solo per lo sviluppo. La password è `password123` per tutti.

| Email | Ruolo |
|---|---|
| `franco@civicloop.it` | cittadino |
| `marco@civicloop.it` | operatore |
| `laura@civicloop.it` | operatore |
| `anna@civicloop.it` | responsabile |

## API

Tutte le rotte, tranne registrazione, login e health, richiedono l'intestazione `Authorization: Bearer <token>`.

| Metodo e percorso | Chi | Cosa fa |
|---|---|---|
| `POST /api/auth/registrazione` | tutti | Crea un account cittadino |
| `POST /api/auth/login` | tutti | Restituisce il token |
| `GET /api/auth/me` | utente loggato | Dati dell'utente |
| `POST /api/segnalazioni` | cittadino | Crea una segnalazione, con controllo dei duplicati entro 30 m |
| `GET /api/segnalazioni/vicine?lat=&lng=&raggio=` | utente loggato | Segnalazioni non risolte vicine a un punto |
| `GET /api/segnalazioni/:id` | utente loggato | Dettaglio |
| `GET /api/segnalazioni/coda` | operatore, responsabile | Segnalazioni da gestire, per scadenza |
| `PATCH /api/segnalazioni/:id/presa-in-carico` | operatore | Presa in carico |
| `PATCH /api/segnalazioni/:id/risolvi` | operatore che l'ha in carico | Chiude la segnalazione |
| `POST /api/segnalazioni/:id/note` | operatore che l'ha in carico, responsabile | Aggiunge una nota |
| `GET /api/segnalazioni/scalate` | responsabile | Segnalazioni scadute da riassegnare |
| `PATCH /api/segnalazioni/:id/riassegna` | responsabile | Assegna a un operatore (`operatoreId`) |
| `GET /api/utenti/operatori` | responsabile | Elenco degli operatori |

## Tempo reale

Il client si collega con Socket.IO sulla stessa porta del server, passando il token in `auth: { token }`. Gli avvisi arrivano a operatori, responsabile e al cittadino che ha creato la segnalazione.

| Evento | Quando |
|---|---|
| `segnalazione:nuova` | Un cittadino crea una segnalazione |
| `segnalazione:aggiornata` | Presa in carico, nota, risoluzione o riassegnazione |
| `segnalazione:scalata` | La scadenza è passata |

Ogni avviso contiene `id`, `categoria`, `indirizzo`, `stato` e `scalata`.
