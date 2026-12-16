import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // The site ships as a static export with no image optimizer, so next/image would only add
      // a loader shim. Images are pre-sized WebP files served from public/ with explicit
      // loading/decoding hints instead.
      "@next/next/no-img-element": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "backup/**",
    "next-env.d.ts",
    // Build output and local tool state:
    "dist/**",
    ".wrangler/**",
    "outputs/**",
  ]),
]);

export default eslintConfig;
