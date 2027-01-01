import css from "@eslint/css";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { cssRules, plainText, pluginRules, rules } from "./eslint-rules/index.mjs";
import { evenCssRules, evenRules } from "./eslint-rules/even.mjs";
import { oneHomeCss, oneHomeRules } from "./eslint-rules/one-home.mjs";
import { oneWayRules } from "./eslint-rules/one-way.mjs";
import { partRules } from "./eslint-rules/parts.mjs";
import { testRules } from "./eslint-rules/tests.mjs";

const a11y = nextVitals.find((c) => c.plugins?.["jsx-a11y"]).plugins["jsx-a11y"];
const code = { ...rules, ...partRules, ...oneWayRules, ...evenRules, ...oneHomeRules, ...pluginRules(a11y) };
const TS = ["**/*.{ts,tsx}"];
const on = (names, prefix) => Object.fromEntries(Object.keys(names).map((n) => [`${prefix}/${n}`, "error"]));

/** Copied from the Stageshow kit. It keeps its own way of writing, but it may not switch TypeScript off either: our code uses it */
const KIT = "components/stageshow/kit/**";
/** Every part of this list is for our own code */
const ours = (list) => list.map((c) => ({ ...c, ignores: [...(c.ignores ?? []), KIT] }));

export default defineConfig([
  ...ours([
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
        // Types that cannot lie. Data from outside is checked once, where it comes in: see lib/contract.ts
        "@typescript-eslint/no-unsafe-type-assertion": "error",
        "@typescript-eslint/no-unnecessary-condition": "error",
        // Not for true and false: data-on={on || undefined} leaves the attribute out, and ?? would write data-on="false"
        "@typescript-eslint/prefer-nullish-coalescing": ["error", { ignorePrimitives: { boolean: true } }],
        "@typescript-eslint/prefer-optional-chain": "error",
        "@typescript-eslint/consistent-type-definitions": "error",
        "@typescript-eslint/no-unsafe-member-access": "error",
        "@typescript-eslint/no-unsafe-argument": "error",
        "@typescript-eslint/no-unsafe-assignment": "error",
        "@typescript-eslint/no-unsafe-return": "error",
        "@typescript-eslint/no-unsafe-call": "error",
        "@typescript-eslint/only-throw-error": "error",
        "@typescript-eslint/use-unknown-in-catch-callback-variable": "error",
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
        "no-restricted-imports": [
          "error",
          {
            paths: [
              {
                name: "next/font/google",
                message:
                  "\n    Why: builds failed whenever Google Fonts was slow (fixed in c5d310e).\n    Fix: use the fonts stored in lib/fonts.ts.",
              },
            ],
          },
        ],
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
      plugins: { css, house: { rules: { ...cssRules, ...evenCssRules, ...oneHomeCss } } },
      rules: {
        ...on({ ...cssRules, ...evenCssRules, ...oneHomeCss }, "house"),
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
      plugins: { house: { rules: { ...rules, ...oneHomeRules } } },
      rules: { "house/house-words": "error", "house/one-fact": "error" },
    },
    { linterOptions: { reportUnusedDisableDirectives: "error" } },
  ]),
  {
    // Also for the kit, and without a way out: @ts-nocheck in four of its files once hid every mistake in them
    files: TS,
    languageOptions: { parser: tseslint.parser },
    plugins: { "@typescript-eslint": tseslint.plugin },
    rules: {
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-nocheck": true, "ts-ignore": true, "ts-expect-error": true },
      ],
    },
  },
  // Its own comments name a rule for hooks, so that rule has to be known here
  {
    files: [KIT],
    plugins: { "react-hooks": nextVitals.find((c) => c.plugins?.["react-hooks"]).plugins["react-hooks"] },
    linterOptions: { reportUnusedDisableDirectives: "off" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", ".agents/**"]),
]);
