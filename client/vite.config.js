import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    // In sviluppo le richieste a /api passano al server Express.
    // Per il browser è tutto lo stesso indirizzo, quindi non serve configurare CORS
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
