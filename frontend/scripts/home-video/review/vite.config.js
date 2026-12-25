/* The review page: the films to choose from, in the real home page layout.
   It has its own build and is never part of the site's.
   Not port 4190: browsers refuse it.

     npx vite build   --config scripts/home-video/review/vite.config.js
     npx vite preview --config scripts/home-video/review/vite.config.js --host 0.0.0.0 --port 4200
*/
import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

const here = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: here,
  envDir: path.resolve(here, "../../.."),
  resolve: { alias: { "/src": path.resolve(here, "../../../src") } }, // the site's fonts
  plugins: [react(), tailwindcss()],
  build: { outDir: path.resolve(here, "../../../dist/review"), emptyOutDir: true },
});
