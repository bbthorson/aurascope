import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { cloudflare } from '@cloudflare/vite-plugin';

export default defineConfig({
  // The Cloudflare plugin runs the worker in dev, so `vite` gives you the SPA
  // and the XRPC endpoints together on one origin — same shape as production.
  plugins: [react(), cloudflare()],
});
