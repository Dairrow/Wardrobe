import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'WARDROBE_');
  const target = env.WARDROBE_API_ORIGIN || 'http://localhost:5113';
  const proxy = {
    '/api': { target, changeOrigin: true },
    '/uploads': { target, changeOrigin: true },
  };

  return { server: { proxy }, preview: { proxy } };
});
