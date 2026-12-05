import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  preview: {
    // Allow Railway's *.up.railway.app hosts (DNS-rebinding protection otherwise
    // blocks them). localhost and IP addresses remain allowed automatically.
    allowedHosts: ['trees-production-532e48ab.up.railway.app'],
  },
});
