import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { orcaDevPlugin } from "./backend/orca-dev.mjs";

export default defineConfig({
  plugins: [react(), orcaDevPlugin()],
  server: {
    host: "127.0.0.1",
    port: 1420,
    strictPort: true
  }
});
