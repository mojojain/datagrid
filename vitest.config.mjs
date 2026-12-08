import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { transformWithOxc } from "vite";
import { defineConfig } from "vitest/config";
import { playwright } from "@vitest/browser-playwright";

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
      "@": fileURLToPath(new URL("./apps/showcase/src", import.meta.url)),
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "jsdom",
          setupFiles: ["./vitest.setup.js"],
          exclude: ["**/*.browser.test.jsx", "**/node_modules/**", "**/.git/**"],
        },
      },
      {
        extends: true,
        test: {
          name: "browser",
          include: ["**/*.browser.test.jsx"],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
            commands: {
              async wheel({ page }, x, y, deltaY, deltaX = 0) {
                await page.mouse.move(x, y);
                await page.mouse.wheel(deltaX, deltaY);
              },
              async emulateReducedMotion({ page }, reducedMotion) {
                await page.emulateMedia({ reducedMotion });
              },
            },
          },
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: [
        "packages/*/src/**/*.{js,jsx}",
        "apps/showcase/src/components/**/*.{js,jsx}",
        "apps/showcase/src/lib/**/*.{js,jsx}",
        "apps/showcase/src/server/**/*.{js,jsx}",
        "apps/showcase/src/app/api/**/route.js",
      ],
      exclude: ["**/*.test.{js,jsx}", "**/index.js", "**/locales/**"],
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
