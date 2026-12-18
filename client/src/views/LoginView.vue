<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { login } from '../sessione.js';

const router = useRouter();
const email = ref('');
const password = ref('');
const errore = ref('');
const attesa = ref(false);

async function accedi() {
  errore.value = '';
  attesa.value = true;
  try {
    await login(email.value, password.value);
    router.push('/');
  } catch (err) {
    errore.value = err.message;
  } finally {
    attesa.value = false;
  }
}
</script>

<template>
  <main class="scheda">
    <div class="marchio">
      <img src="/logo.svg" alt="" />
      <h1>CivicLoop</h1>
    </div>
    <p class="nota">Accedi per segnalare e seguire i problemi della tua città.</p>

    <!-- .prevent evita che il browser ricarichi la pagina quando si invia il modulo -->
    <form @submit.prevent="accedi">
      <label>
        Email
        <input v-model="email" type="email" autocomplete="username" required />
      </label>
      <label>
        Password
        <input v-model="password" type="password" autocomplete="current-password" required />
      </label>

      <p v-if="errore" class="errore" role="alert">{{ errore }}</p>

      <button :disabled="attesa">Accedi</button>
    </form>

    <p class="nota">Non hai un account? <RouterLink to="/registrazione">Registrati</RouterLink></p>
    <p class="nota">Operatori e responsabili accedono con le credenziali fornite dal Comune.</p>
  </main>
</template>
