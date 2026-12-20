/// <reference types="vite/client" />

export const base = import.meta.env.BASE_URL;
export const hosted = import.meta.env.MODE === "pages";

// GitHub Pages resolves directories through index.html, including on reload.
export function sitePath(path: string) {
  return base + path.slice(1) + (hosted && path !== "/" ? "/" : "");
}

export function currentPath() {
  const relative = location.pathname.slice(base.length).replace(/\/$/, "");
  return "/" + relative;
}
