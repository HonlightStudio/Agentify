import { defineConfig } from "vite";
import { copyFileSync, mkdirSync } from "node:fs";

export default defineConfig(({ mode }) => ({
  base: mode === "pages" ? "/Agentify/" : "/",
  server: { port: 5173, proxy: { "/api": "http://localhost:5080" } },
  plugins: mode === "pages" ? [{
    name: "playground-route-pages",
    writeBundle({ dir }) {
      for (const route of ["products", "products/new", "orders", "customers", "profile", "settings"]) {
        mkdirSync(`${dir}/${route}`, { recursive: true });
        copyFileSync(`${dir}/index.html`, `${dir}/${route}/index.html`);
      }
    },
  }] : [],
}));
