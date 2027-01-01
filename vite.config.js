import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    assetsDir: "bundle",
    sourcemap: false,
    rollupOptions: {
      output: {
        entryFileNames: "bundle/app.js",
        chunkFileNames: "bundle/[name].js",
        assetFileNames: "bundle/app[extname]",
      },
    },
  },
  test: {
    environment: "happy-dom",
    setupFiles: ["./tests/setup.js"],
  },
});
