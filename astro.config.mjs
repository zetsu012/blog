// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://blog.example.com',
  output: 'server',
  adapter: cloudflare({ imageService: 'passthrough' }),
  security: { checkOrigin: true },
  devToolbar: { enabled: false },
  vite: { plugins: [tailwindcss()] },
});
