import { defineConfig } from 'vite';
// base './' để chạy được dưới https://<tên>.github.io/<repo>/
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1200, assetsInlineLimit: 0, rollupOptions: { input: ['index.html', 'the-gioi.html', 'nhan-vat.html', 'thanh-pho.html'] } } });
