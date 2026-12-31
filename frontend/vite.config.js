import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

const FRONTEND_ROOT = import.meta.dirname;
const PROJECT_ROOT = path.resolve(FRONTEND_ROOT, '..');

export default defineConfig(() => {
  return {
    root: FRONTEND_ROOT,
    publicDir: path.resolve(FRONTEND_ROOT, 'public'),
    envDir: PROJECT_ROOT,
    build: {
      outDir: path.resolve(PROJECT_ROOT, 'dist'),
      emptyOutDir: true,
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies frontend/src/assets into dist/src/assets so root-relative URLs
      // like "/src/assets/images/..." continue to resolve in production builds.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error) {
          if (error) {
            return;
          }
          const distDir = path.resolve(PROJECT_ROOT, 'dist');
          const srcAssets = path.resolve(FRONTEND_ROOT, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(FRONTEND_ROOT, 'src'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
