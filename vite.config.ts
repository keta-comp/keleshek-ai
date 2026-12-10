import path from 'path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // lokal-stack/cli.mjs banneri shu portni ko'rsatadi — manzil o'zgarsa,
  // README va CLI ham yangilanishi kerak.
  server: { port: 5199, strictPort: true },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
    include: ['react-router-dom', 'framer-motion', 'zustand'],
  },
  build: {
    // recharts faqat admin panel va o'quvchi analitikasida kerak — alohida
    // chunk bo'lmasa admin bundle'ini 500 kB dan oshiradi.
    rollupOptions: {
      output: {
        manualChunks: { charts: ['recharts'] },
      },
    },
  },
});
