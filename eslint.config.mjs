import css from "@eslint/css";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { cssRules, plainText, pluginRules, rules } from "./eslint-rules/index.mjs";
import { partRules } from "./eslint-rules/parts.mjs";
import { testRules } from "./eslint-rules/tests.mjs";

const a11y = nextVitals.find((c) => c.plugins?.["jsx-a11y"]).plugins["jsx-a11y"];
const code = { ...rules, ...partRules, ...pluginRules(a11y) };
const TS = ["**/*.{ts,tsx}"];
const on = (names, prefix) => Object.fromEntries(Object.keys(names).map((n) => [`${prefix}/${n}`, "error"]));

export default defineConfig([
  ...nextVitals.map((c) => ({ ...c, files: c.files ?? ["**/*.{ts,tsx,js,jsx,mjs}"] })),
  ...nextTs.map((c) => ({ ...c, files: c.files ?? TS })),
  {
    // Rules that need to know the types: promises nobody waits for, checks that can never fail, missing cases
    files: TS,
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    plugins: { house: { rules: code } },
    rules: {
      ...on(code, "house"),
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": ["error", { checksVoidReturn: { attributes: false } }],
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/no-unnecessary-type-assertion": "error",
      "@typescript-eslint/no-unused-vars": "error",
      // An option that no longer does anything: SectionWrapper passed one on for months
      "@typescript-eslint/no-deprecated": "error",
      // Types leave the bundle, and the import rules can tell them from real code
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "separate-type-imports" }],
      // One way for types: import type { … } on a line of its own, so everyone sees that nothing is loaded
      "import/consistent-type-specifier-style": ["error", "prefer-top-level"],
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
    files: ["tests/**/*.ts"],
    plugins: { tests: { rules: testRules } },
    rules: on(testRules, "tests"),
  },
  {
    files: ["**/*.css"],
    language: "css/css",
    languageOptions: { tolerant: true },
    plugins: { css, house: { rules: cssRules } },
    rules: {
      ...on(cssRules, "house"),
      "css/no-duplicate-imports": "error",
      "css/no-empty-blocks": "error",
      // A value the browser does not understand is dropped without a word, like a background in 386a0bc
      "css/no-invalid-properties": ["error", { allowUnknownVariables: true }],
    },
  },
  {
    // The texts of the site
    files: ["content/**/*.md"],
    languageOptions: { parser: plainText },
    plugins: { house: { rules } },
    rules: { "house/house-words": "error" },
  },
  { linterOptions: { reportUnusedDisableDirectives: "error" } },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", ".agents/**", /* Copied from the Stageshow kit, kept as published */ "components/stageshow/kit/**",]),
]);
