// QUÉ HACE: configura Vite con React, Tailwind y el "puente" hacia la API.
// POR QUÉ ASÍ: el navegador ve la web y la API como un mismo sitio (no hace falta CORS).
// CÓMO EXPLICARLO: "lo que empieza con /api, Vite lo reenvía al puerto 3000".
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // xfwd: le pasa a la API la IP real del navegador (para la auditoría)
    proxy: { '/api': { target: 'http://127.0.0.1:3000', xfwd: true } },
  },
})
