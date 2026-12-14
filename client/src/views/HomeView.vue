<script setup>
import { useRouter } from 'vue-router';
import { sessione, logout } from '../sessione.js';

const router = useRouter();

function esci() {
  logout();
  router.push('/login');
}
</script>

<template>
  <!-- Pagina provvisoria: qui arriveranno la mappa del cittadino e le schermate del Comune -->
  <main class="scheda" v-if="sessione.utente">
    <h1>Ciao, {{ sessione.utente.nome }}</h1>
    <p>Sei collegato come <strong>{{ sessione.utente.ruolo }}</strong>.</p>
    <button @click="esci">Esci</button>
  </main>
</template>
