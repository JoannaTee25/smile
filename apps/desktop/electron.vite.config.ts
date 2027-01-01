import { resolve } from 'path';
import { defineConfig, externalizeDepsPlugin } from 'electron-vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin({ exclude: ['@smile/shared'] })],
    resolve: {
      alias: {
        '@smile/shared': resolve('../../packages/shared/src/index.ts'),
      },
    },
    build: {
      rollupOptions: {
        external: ['node:sqlite'],
      },
    },
  },
  preload: {
    plugins: [externalizeDepsPlugin({ exclude: ['@smile/shared'] })],
  },
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src'),
        '@smile/shared': resolve('../../packages/shared/src/index.ts'),
      },
    },
    plugins: [react()],
  },
});
