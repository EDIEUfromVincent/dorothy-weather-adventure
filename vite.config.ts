import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["models/**/*", "audio/**/*", "draco/**/*"],
      workbox: {
        globPatterns: ["**/*.{js,css,html,json,webmanifest,glb,opus}"],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true
      },
      manifest: {
        name: "Dorothy's Weather Adventure",
        short_name: "Dorothy Weather",
        description: "A branching 3D English storybook for young learners.",
        theme_color: "#17313d",
        background_color: "#0b151d",
        display: "standalone",
        start_url: ".",
        lang: "ko"
      }
    })
  ],
  build: {
    target: "es2022",
    sourcemap: true,
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/node_modules/three/")) return "three-core";
          if (id.includes("/node_modules/@react-three/")) return "react-three";
          return undefined;
        }
      }
    }
  }
});
