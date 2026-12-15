import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from "path";
import fs from "fs";

function keepImageDirectories() {
  return {
    name: 'keep-image-directories-without-files',
    closeBundle() {
      const imagesDir = path.resolve(__dirname, 'docs/imgs');

      if (!fs.existsSync(imagesDir)) return;

      const removeFiles = (directory) => {
        for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
          const entryPath = path.join(directory, entry.name);

          if (entry.isDirectory()) {
            removeFiles(entryPath);
          } else {
            fs.rmSync(entryPath);
          }
        }
      };

      removeFiles(imagesDir);
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue(), keepImageDirectories()],
  base: './',
  build: {
    outDir: 'docs',
    emptyOutDir: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "/src"),
      "~@": path.resolve(__dirname, "/src"),
    },
  },
})
