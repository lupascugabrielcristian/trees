import { defineConfig } from 'vite';
import { groveStorage } from './server/storage.js';

export default defineConfig({
  base: './',
  plugins: [groveStorage()],
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/grove.db*'] } },
});
