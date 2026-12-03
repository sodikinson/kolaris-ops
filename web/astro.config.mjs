// @ts-check
import react from "@astrojs/react"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "astro/config"

export default defineConfig({
  output: "static",
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    server: {
      // changeOrigin hanya menulis ulang Host; Origin tetap http://localhost:4321.
      proxy: { "/api": { target: "http://127.0.0.1:4310", changeOrigin: true } },
    },
  },
})
