import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { offlineDataPlugin } from './vite.offline-data';

// Single-file offline build: one HTML (code + CSS + data embedded) plus the
// local evidence folder. Works from file:// on Windows, macOS and Linux.
export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [react(), offlineDataPlugin(true), viteSingleFile({ removeViteModuleLoader: true })],
  build: {
    outDir: 'offline',
    emptyOutDir: true,
    cssCodeSplit: false,
    assetsInlineLimit: 100000000,
    sourcemap: false,
    chunkSizeWarningLimit: 8000,
  },
});
