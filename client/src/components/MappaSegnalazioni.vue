<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { api } from '../api.js';
import { categorie, nomiStato } from '../categorie.js';

const CESENA = { lat: 44.1396, lng: 12.2464 };

const elementoMappa = ref(null);
const segnalazioni = ref([]);
const posizione = ref(CESENA);
const avviso = ref('');
let mappa = null;
let marcatori = {};

// distanza in metri tra due punti (formula di Haversine)
function distanza(lat1, lng1, lat2, lng2) {
  const rad = (g) => (g * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(a));
}

function testoDistanza(s) {
  const metri = Math.round(
    distanza(posizione.value.lat, posizione.value.lng, s.posizione.coordinates[1], s.posizione.coordinates[0])
  );
  return metri < 1000 ? `${metri} m` : `${(metri / 1000).toFixed(1)} km`;
}

function ottieniPosizione() {
  return new Promise((risolvi) => {
    if (!navigator.geolocation) return risolvi(null);
    navigator.geolocation.getCurrentPosition(
      (p) => risolvi({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => risolvi(null),
      { timeout: 5000 }
    );
  });
}

async function carica() {
  const { lat, lng } = posizione.value;
  const dati = await api(`/segnalazioni/vicine?lat=${lat}&lng=${lng}&raggio=3000`);
  // GeoJSON ha prima la longitudine, Leaflet vuole prima la latitudine
  segnalazioni.value = dati;

  Object.values(marcatori).forEach((m) => m.remove());
  marcatori = {};
  for (const s of dati) {
    const [lngS, latS] = s.posizione.coordinates;
    marcatori[s._id] = L.circleMarker([latS, lngS], {
      radius: 10,
      color: '#1f1f1d',
      weight: 2,
      fillColor: s.stato === 'aperta' ? '#ff6a13' : '#ffffff',
      fillOpacity: 1,
    })
      .addTo(mappa)
      .bindTooltip(`${categorie[s.categoria].nome}: ${s.indirizzo || s.descrizione}`);
  }
}

function vaiA(s) {
  const [lng, lat] = s.posizione.coordinates;
  mappa.flyTo([lat, lng], 17);
  marcatori[s._id].openTooltip();
}

onMounted(async () => {
  mappa = L.map(elementoMappa.value).setView([CESENA.lat, CESENA.lng], 15);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; contributori di <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(mappa);

  const mia = await ottieniPosizione();
  if (mia) {
    posizione.value = mia;
    mappa.setView([mia.lat, mia.lng], 16);
    L.circleMarker([mia.lat, mia.lng], { radius: 6, color: '#ffffff', weight: 3, fillColor: '#185fa5', fillOpacity: 1 }).addTo(mappa);
  } else {
    avviso.value = 'Non riesco a trovare la tua posizione: sto mostrando il centro di Cesena.';
  }

  try {
    await carica();
  } catch (err) {
    avviso.value = err.message;
  }
});

onBeforeUnmount(() => mappa?.remove());
</script>

<template>
  <div ref="elementoMappa" class="mappa"></div>
  <p v-if="avviso" class="nota">{{ avviso }}</p>

  <ul class="elenco">
    <li v-for="s in segnalazioni" :key="s._id">
      <button class="voce" @click="vaiA(s)">
        <img :src="categorie[s.categoria].icona" alt="" />
        <span class="testo">
          <strong>{{ categorie[s.categoria].nome }}: {{ s.indirizzo || s.descrizione }}</strong>
          <small>A {{ testoDistanza(s) }} · {{ nomiStato[s.stato] }}</small>
        </span>
      </button>
    </li>
  </ul>
  <p v-if="!segnalazioni.length" class="nota">Nessuna segnalazione nelle vicinanze.</p>
</template>

<style scoped>
.mappa {
  height: 340px;
  border: 2px solid var(--scuro);
  border-radius: var(--raggio);
}

.elenco {
  margin: 16px 0;
  padding: 0;
  list-style: none;
}

.voce {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
  padding: 10px 12px;
  color: var(--scuro);
  text-align: left;
  background: var(--bianco);
  border: 1px solid var(--bordo);
}

.voce img {
  width: 36px;
  height: 36px;
  padding: 4px;
  background: var(--arancione);
  border-radius: var(--raggio);
}

.testo {
  display: flex;
  flex-direction: column;
}

.testo small {
  color: var(--grigio);
  font-weight: 400;
}
</style>
