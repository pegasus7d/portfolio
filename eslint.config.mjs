import css from "@eslint/css";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { cssRules, rules } from "./eslint-rules/index.mjs";

const TS = ["**/*.{ts,tsx}"];
const on = (names, prefix) => Object.fromEntries(Object.keys(names).map((n) => [`${prefix}/${n}`, "error"]));

export default defineConfig([
  ...nextVitals.map((c) => ({ ...c, files: c.files ?? ["**/*.{ts,tsx,js,jsx,mjs}"] })),
  ...nextTs.map((c) => ({ ...c, files: c.files ?? TS })),
  {
    // Rules that need to know the types: promises nobody waits for, checks that can never fail, missing cases
    files: TS,
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    plugins: { house: { rules } },
    rules: {
      ...on(rules, "house"),
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": ["error", { checksVoidReturn: { attributes: false } }],
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/no-unnecessary-type-assertion": "error",
      "@typescript-eslint/no-unused-vars": "error",
      "react-hooks/exhaustive-deps": "error",
      "react-hooks/incompatible-library": "error",
      "react-hooks/unsupported-syntax": "error",
      "react/button-has-type": "error",
      "react/no-array-index-key": "off",
      "no-restricted-imports": ["error", { paths: [{ name: "next/font/google", message: "\n    Why: builds failed whenever Google Fonts was slow (fixed in c5d310e).\n    Fix: use the fonts stored in lib/fonts.ts." }] }],
      eqeqeq: ["error", "smart"],
      "no-console": ["error", { allow: ["warn", "error"] }],
    },
  },
  {
    files: ["**/*.css"],
    ignores: ["components/stageshow/**", "components/demos/preview.css"],
    language: "css/css",
    languageOptions: { tolerant: true },
    plugins: { css, house: { rules: cssRules } },
    rules: { ...on(cssRules, "house"), "css/no-duplicate-imports": "error", "css/no-empty-blocks": "error" },
  },
  { linterOptions: { reportUnusedDisableDirectives: "error" } },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", ".agents/**", /* Copied from the Stageshow kit, kept as published */ "components/stageshow/kit/**",
    // Nobody imports these any more. They are only here until their owner says they can go.
    "components/graph/{CareerGraph,GraphErrorBoundary,SystemVisualization}.tsx", "components/graph/index.ts", "components/particles/**", "components/textify/**", "hooks/useInView.ts", "lib/{stack-match,system-graph}.ts"]),
]);
