import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const { PORT = 5000 } = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwind()],
    server: {
      port: 5173,
      strictPort: true,
      proxy: { '/api': 'http://127.0.0.1:' + PORT }
    }
  };
});
