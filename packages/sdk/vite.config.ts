import { defineConfig } from 'vite'
export default defineConfig({
  // Classic scripts can inherit a legacy encoding from the embedding page.
  esbuild: { charset: 'ascii' },
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    lib: {
      entry: 'src/index.tsx',
      formats: ['es', 'iife'],
      name: 'AgentifySDK',
      fileName: (f) => (f === 'es' ? 'index.js' : 'agentify.min.js'),
    },
    target: 'es2020',
  },
})
