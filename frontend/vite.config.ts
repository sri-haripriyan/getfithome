import fs from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

function injectSwPrecacheManifest(): Plugin {
  let outDir = "dist";
  return {
    name: "inject-sw-precache-manifest",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const swPath = path.join(outDir, "sw.js");
      if (!fs.existsSync(swPath)) return;

      const assetsDir = path.join(outDir, "assets");
      const assetUrls: string[] = [];
      if (fs.existsSync(assetsDir)) {
        for (const file of fs.readdirSync(assetsDir)) {
          assetUrls.push(`/assets/${file}`);
        }
      }

      const swContent = fs.readFileSync(swPath, "utf8");
      const updated = swContent.replace(
        "/*__PRECACHE_MANIFEST__*/ []",
        JSON.stringify(assetUrls),
      );
      fs.writeFileSync(swPath, updated, "utf8");
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), injectSwPrecacheManifest()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
