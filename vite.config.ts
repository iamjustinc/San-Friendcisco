// Local Vite config. The Figma Make original also loaded Figma-only sandbox
// plugins (site config, error overlay, MakeKit, preview hosting); those are
// not available outside Figma and are omitted here.
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import path from "node:path"
import { apiPlugin } from "./server/vite-plugin"

export default defineConfig({
  plugins: [react(), tailwindcss(), apiPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
