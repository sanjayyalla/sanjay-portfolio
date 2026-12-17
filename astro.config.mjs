// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

// https://astro.build/config
export default defineConfig({
  base: process.env.PORTFOLIO_BASE || "/",
  vite: {
    // Diagnostic runs write locked Chromium profiles here on Windows.
    server: { watch: { ignored: ["**/.taste-skill/**"] } },
    plugins: [tailwindcss()],
  },
});
