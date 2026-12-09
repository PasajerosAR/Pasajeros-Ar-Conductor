import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Etiqueta de compilación que muestra la app (para saber qué APK está instalado): commit (Codemagic) y fecha/hora de armado.
const builtAt = new Date().toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
const buildInfo = `${(process.env.CM_COMMIT ?? 'local').slice(0, 7)} · ${builtAt}`;

export default defineConfig({
  plugins: [react()],
  define: { __BUILD_INFO__: JSON.stringify(buildInfo) },
  build: { target: 'es2018' },   // compatible con WebView de Android más viejos
  server: {
    host: '0.0.0.0',
    allowedHosts: ['.trycloudflare.com', '.loca.lt']
  },
  test: {
    environment: 'node'
  }
});