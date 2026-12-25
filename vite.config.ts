import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'WARDROBE_');
  const target = env.WARDROBE_API_ORIGIN || 'http://127.0.0.1:5113';
  const proxy = {
    '/api': { target, changeOrigin: true },
    '/uploads': { target, changeOrigin: true },
  };

  const loopback = { host: '127.0.0.1', strictPort: true, proxy };
  return {
    server: { ...loopback, port: 5173 },
    preview: { ...loopback, port: 4173 },
  };
});
