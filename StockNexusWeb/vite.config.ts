import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  server: {
    port: 3000,
    proxy: {
      "/api": {
        target: loadEnv(mode, process.cwd(), "STOCKNEXUS_").STOCKNEXUS_API_TARGET || "https://localhost:8000",
        changeOrigin: true,
        secure: false,
      },
    },
  },
}));
