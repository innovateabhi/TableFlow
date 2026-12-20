import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('recharts') || id.includes('d3-')) return 'charts';
            if (id.includes('qrcode')) return 'qrcode';
            if (id.includes('react-router')) return 'router';
            if (id.includes('@tanstack') || id.includes('axios') || id.includes('zustand')) return 'data';
            return 'vendor';
          }
        },
      },
    },
  },
});
