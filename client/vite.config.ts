import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
  server: {
    // dev: same-origin /api like stage/prod (nginx), forwarded to the local API.
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  resolve: {
    tsconfigPaths: true,
  },
});
