import { readFile } from "node:fs/promises";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

function fieldDevConvexMeta(convexUrl: string): Plugin {
  return {
    name: "caregrid-field-dev-meta",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const cleanUrl = req.url?.split("?")[0];
        if (cleanUrl === "/crew") {
          res.statusCode = 302;
          res.setHeader("Location", "/design-system/field-home.html");
          res.end();
          return;
        }
        if (cleanUrl === "/design-system/field-home.html" || cleanUrl === "/design-system/field-home") {
          try {
            const raw = await readFile(new URL("./design-system/field-home.html", import.meta.url), "utf8");
            const injected = raw.replace(
              "<title>",
              `<meta name="caregrid-convex-url" content="${convexUrl}">\n<title>`,
            );
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.end(injected);
            return;
          } catch {
            // Fall through to default static handler if file read fails
          }
        }
        next();
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const convexUrl = env.VITE_CONVEX_URL?.trim() || "https://rosy-mandrill-524.convex.cloud";

  return {
    plugins: [react(), fieldDevConvexMeta(convexUrl)],
    build: {
      outDir: "dist",
      emptyOutDir: true,
    },
  };
});
