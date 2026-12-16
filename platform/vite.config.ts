import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { offlineDataPlugin } from './vite.offline-data';

// Relative base + HashRouter keeps the built static site portable
// (works from any sub-path or a static file server without rewrites).
export default defineConfig({
  base: './',
  plugins: [react(), offlineDataPlugin(false)],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          antd: ['antd', '@ant-design/icons'],
          charts: ['echarts', 'echarts-for-react'],
          flow: ['@xyflow/react'],
        },
      },
    },
  },
});
