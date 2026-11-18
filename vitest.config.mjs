import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { transformWithOxc } from "vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    // Next.js permits JSX in .js files; Vite needs an explicit parser.
    {
      name: "jsx-in-js",
      enforce: "pre",
      transform(code, id) {
        if (/\.js$/.test(id) && !id.includes("/node_modules/")) {
          return transformWithOxc(code, id, {
            lang: "jsx",
            jsx: { runtime: "automatic" },
          });
        }
      },
    },
    react(),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.js"],
    coverage: {
      provider: "v8",
      include: [
        "components/data-grid/**/*.{js,jsx}",
        "features/records/**/*.{js,jsx}",
        "app/api/employees/route.js",
      ],
      exclude: ["**/*.test.{js,jsx}"],
      reporter: ["text", "html", "json-summary"],
      thresholds: {
        perFile: true,
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
    },
  },
});
