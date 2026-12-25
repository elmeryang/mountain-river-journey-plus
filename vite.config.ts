import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: { include: ['three', 'three/examples/jsm/geometries/RoundedBoxGeometry.js'] },
  // Load the renderer with the QR page. Don't leave old tabs looking for
  // a deleted, hashed scene module when a new version ships before pairing.
  build: { rollupOptions: { output: { manualChunks: { three: ['three'] } } } },
  base: '/mountain-river-journey-plus/',
});
