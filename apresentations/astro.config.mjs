import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

// BASE_PATH is set by the GitHub Pages workflow (e.g. /c-otimization-studies/).
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  server: { host: true, port: 4321 },
  devToolbar: { enabled: false },
});
