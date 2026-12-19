<script setup>
import { useRouter } from 'vue-router';
import { sessione, logout } from '../sessione.js';
import MappaSegnalazioni from '../components/MappaSegnalazioni.vue';

const router = useRouter();

function esci() {
  logout();
  router.push('/login');
}
</script>

<template>
  <div v-if="sessione.utente" class="pagina">
    <header class="barra">
      <div class="marchio">
        <img src="/logo.svg" alt="" />
        <h1>CivicLoop</h1>
      </div>
      <span class="nota">{{ sessione.utente.nome }} ({{ sessione.utente.ruolo }})</span>
      <button class="esci" @click="esci">Esci</button>
    </header>

    <main v-if="sessione.utente.ruolo === 'cittadino'">
      <h2>Segnalazioni vicine</h2>
      <MappaSegnalazioni />
    </main>

    <main v-else>
      <p>Le schermate per operatori e responsabile arrivano nei prossimi giorni.</p>
    </main>
  </div>
</template>

<style scoped>
.pagina {
  max-width: 760px;
  margin: 0 auto;
  padding: 16px;
}

.barra {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 8px;
}

.barra .marchio {
  flex: 1;
  margin-bottom: 0;
}

.barra h1 {
  font-size: 22px;
}

.esci {
  width: auto;
  padding: 8px 16px;
}
</style>
