import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// O frontend chama /api/... e o Vite repassa para o Django em localhost:8000.
export default defineConfig({
  plugins: [react()],
  build: {
    // O recharts é grande por natureza; o aviso padrão (500 kB) não é útil aqui.
    chunkSizeWarningLimit: 900,
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
        // A consulta à GDELT pode levar mais de 10 s; não corta a conexão.
        timeout: 0,
        proxyTimeout: 0,
      },
    },
  },
});
