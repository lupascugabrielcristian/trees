import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { groveStorage } from './server/storage.js';

// Allow the database location to be overridden so it can live on a persistent
// volume in production (e.g. GROVE_DB=/data/grove.db). Defaults to ./grove.db.
const defaultDb = fileURLToPath(new URL('./grove.db', import.meta.url));

export default defineConfig({
  base: './',
  plugins: [groveStorage(process.env.GROVE_DB ?? defaultDb)],
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/grove.db*'] } },
  preview: {
    // Allow Railway's *.up.railway.app hosts (DNS-rebinding protection otherwise
    // blocks them). localhost and IP addresses remain allowed automatically.
    allowedHosts: ['trees-production-532e48ab.up.railway.app'],
  },
});
