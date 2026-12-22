import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    watch: {
      // Ignore build/test output folders so the dev server never watches them
      // (a transient file there would otherwise crash the watcher).
      ignored: ['**/.smoke/**', '**/dist/**'],
    },
  },
});
