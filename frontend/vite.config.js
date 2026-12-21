import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  root: path.resolve(__dirname),
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:4000',
      '/auth': 'http://127.0.0.1:4000',
      '/users': {
        target: 'http://127.0.0.1:4000',
        bypass(req) {
          if (req.method === 'GET' && (req.headers.accept || '').includes('text/html')) {
            return '/index.html';
          }
        },
      },
    },
  },
});