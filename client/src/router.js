import { createRouter, createWebHistory } from 'vue-router';
import LoginView from './views/LoginView.vue';
import HomeView from './views/HomeView.vue';
import RegistrazioneView from './views/RegistrazioneView.vue';
import { sessione, ripristinaSessione } from './sessione.js';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: LoginView },
    { path: '/registrazione', component: RegistrazioneView },
    { path: '/', component: HomeView, meta: { richiedeLogin: true } },
  ],
});

// Controllo prima di cambiare pagina. Serve solo a mostrare la schermata giusta:
// la sicurezza vera è sul server, che controlla token e ruolo a ogni richiesta
router.beforeEach(async (destinazione) => {
  await ripristinaSessione();

  if (destinazione.meta.richiedeLogin && !sessione.utente) return '/login';
  if (['/login', '/registrazione'].includes(destinazione.path) && sessione.utente) return '/';
});

export default router;
