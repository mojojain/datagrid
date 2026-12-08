import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = defineConfig([
  ...nextVitals,
  { settings: { next: { rootDir: "apps/showcase/" } } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    "**/.next/**",
    "**/node_modules/**",
    "**/out/**",
    "**/build/**",
    "coverage/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
