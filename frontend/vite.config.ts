import { fileURLToPath, URL } from 'node:url';

import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Bind the dev/preview server on all interfaces so the app is reachable via
  // `localhost`, `127.0.0.1`, AND the machine's LAN IP. Vite's default binds
  // only to `localhost` (IPv6 `::1` on Windows), which some browsers/tools that
  // resolve `127.0.0.1` cannot reach — a common "blank page in one browser"
  // gotcha during a demo. `host: true` removes that whole class of surprise.
  server: { host: true },
  preview: { host: true },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    // Performance: split vendor chunks so the initial payload stays lean.
    // Aligns with Blueprint §26 (code-splitting per route/feature).
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'query-vendor': ['@tanstack/react-query'],
          'motion-vendor': ['framer-motion'],
        },
      },
    },
  },
});
