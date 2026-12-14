// Un solo punto da cui partono le richieste al server: aggiunge il token e gestisce gli errori
export async function api(percorso, { metodo = 'GET', corpo } = {}) {
  const token = localStorage.getItem('token');
  const headers = {};
  if (corpo) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const risposta = await fetch(`/api${percorso}`, {
    method: metodo,
    headers,
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const dati = await risposta.json().catch(() => ({}));

  if (!risposta.ok) {
    const errore = new Error(dati.errore || 'Il server non risponde');
    errore.stato = risposta.status;
    throw errore;
  }
  return dati;
}
