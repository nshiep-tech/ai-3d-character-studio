import { defineConfig } from 'vite';
// base './' để chạy được dưới https://<tên>.github.io/<repo>/
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1200, assetsInlineLimit: 0 } });
