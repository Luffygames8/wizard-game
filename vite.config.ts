import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' makes the build work from any sub-path (GitHub Pages, Netlify, Vercel, a local folder).
// Phase 13: the game data (src/data, about two thirds of the code) and the libraries get their own chunks, so a
// code-only update re-downloads only the engine chunk and the three load in parallel.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    chunkSizeWarningLimit: 1500, // the content chunk is game data (≈430 kB gzip); everything else stays under 600 kB
    rollupOptions: {
      output: {
        manualChunks: id => (id.includes('node_modules') ? 'vendor' : id.includes('/src/data/') ? 'content' : undefined),
      },
    },
  },
});
