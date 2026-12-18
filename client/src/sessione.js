import { reactive } from 'vue';
import { api } from './api.js';

// Chi è collegato. È "reactive": quando cambia, le schermate che lo usano si aggiornano da sole
export const sessione = reactive({ utente: null });

export async function login(email, password) {
  const { token, utente } = await api('/auth/login', { metodo: 'POST', corpo: { email, password } });
  localStorage.setItem('token', token); // il token resta anche se si ricarica la pagina
  sessione.utente = utente;
}

export async function registrati(nome, email, password) {
  await api('/auth/registrazione', { metodo: 'POST', corpo: { nome, email, password } });
  await login(email, password); // la registrazione non dà il token, quindi accediamo subito
}

export function logout() {
  localStorage.removeItem('token');
  sessione.utente = null;
}

// Dopo un ricaricamento abbiamo ancora il token ma non i dati dell'utente: li chiediamo al server
export async function ripristinaSessione() {
  if (sessione.utente || !localStorage.getItem('token')) return;

  try {
    sessione.utente = await api('/auth/me');
  } catch (err) {
    if (err.stato === 401) logout(); // token scaduto o non valido
  }
}
