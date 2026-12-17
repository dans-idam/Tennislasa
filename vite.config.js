import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { localDatabasePlugin } from './server/api.js';
export default defineConfig({
  resolve:{alias:{"@":fileURLToPath(new URL("./src",import.meta.url))}},
  plugins:[react(),tailwindcss(),localDatabasePlugin(process.env.TENNISLASA_DB_PATH || fileURLToPath(new URL('./data/tennislasa.sqlite',import.meta.url)))],
  server:{host:'127.0.0.1',port:5173,strictPort:true,fs:{deny:['**/data/**','**/.git/**','**/.env*']}},
  preview:{host:'127.0.0.1',port:5173,strictPort:true},
});
