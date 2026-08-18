import { defineConfig, type Plugin } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import path from "node:path"

/** 开发服务器始终 noindex，生产构建保留 index.html 中的公开站点元数据。 */
function developmentNoIndex(): Plugin {
  return {
    name: "development-noindex",
    apply: "serve",
    transformIndexHtml() {
      return [
        {
          tag: "meta",
          attrs: { name: "robots", content: "noindex, nofollow" },
          injectTo: "head",
        },
      ]
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), developmentNoIndex()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: "0.0.0.0",
    port: parseInt(process.env.PORT || "8443"),
    strictPort: true,
  },
  preview: {
    host: "0.0.0.0",
    port: parseInt(process.env.PORT || "8443"),
  },
})
