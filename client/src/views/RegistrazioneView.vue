<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { registrati } from '../sessione.js';

const router = useRouter();
const nome = ref('');
const email = ref('');
const password = ref('');
const errore = ref('');
const attesa = ref(false);

async function creaAccount() {
  errore.value = '';
  attesa.value = true;
  try {
    await registrati(nome.value, email.value, password.value);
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
      <h1>Crea account</h1>
    </div>

    <form @submit.prevent="creaAccount">
      <label>
        Nome
        <input v-model="nome" autocomplete="name" required />
      </label>
      <label>
        Email
        <input v-model="email" type="email" autocomplete="username" required />
      </label>
      <label>
        Password (almeno 8 caratteri)
        <input v-model="password" type="password" autocomplete="new-password" minlength="8" required />
      </label>

      <p v-if="errore" class="errore" role="alert">{{ errore }}</p>

      <button :disabled="attesa">Crea account</button>
    </form>

    <p class="nota">Ti registri come cittadino. Gli account di operatori e responsabili li crea il Comune.</p>
    <p class="nota">Hai già un account? <RouterLink to="/login">Accedi</RouterLink></p>
  </main>
</template>
