// @ts-check
import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";
import wxtAutoImports from "./.wxt/eslint-auto-imports.mjs";

export default defineConfig(
  globalIgnores([".output/", ".wxt/", "node_modules/", "public/libs/"]),

  {
    linterOptions: { reportUnusedDisableDirectives: "error" },
  },

  js.configs.recommended,

  // TypeScript (WXT entrypoints + config): type-aware rules.
  {
    files: ["**/*.ts"],
    extends: [
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
    },
  },
  {
    files: ["entrypoints/**/*.ts"],
    extends: [wxtAutoImports],
    languageOptions: { globals: { ...globals.browser, ...globals.webextensions } },
  },

  // Node scripts and config files.
  {
    files: ["scripts/**/*.{js,mjs}", "*.config.{ts,mjs,js}"],
    languageOptions: { globals: globals.node },
  },

  // Legacy extension code: classic (non-module) scripts sharing globals across
  // files via <script> tags / importScripts, so cross-file references can't be
  // resolved by ESLint. `tsc -p tsconfig.checked-js.json` covers typing.
  {
    files: ["public/**/*.js"],
    languageOptions: {
      sourceType: "script",
      globals: {
        ...globals.browser,
        ...globals.serviceworker,
        ...globals.webextensions,
      },
    },
    rules: {
      "no-undef": "off",
      "no-redeclare": "off",
      "no-unused-vars": [
        "warn",
        { vars: "local", args: "none", caughtErrors: "none" },
      ],
      "no-empty": ["warn", { allowEmptyCatch: true }],
      "no-var": "off",
      "prefer-const": "off",
      eqeqeq: ["warn", "smart"],
      // Pre-existing legacy issues: surfaced, not blocking.
      "no-constant-condition": "warn",
      "no-useless-assignment": "warn",
      "no-unreachable": "warn",
      "no-useless-escape": "warn",
      "no-cond-assign": ["warn", "except-parens"],
      "no-sparse-arrays": "warn",
      "no-prototype-builtins": "warn",
      "no-unassigned-vars": "warn",
      "no-dupe-class-members": "warn",
    },
  },

  // Rules for all JS/TS.
  {
    rules: {
      curly: ["error", "multi-line"],
      "no-useless-rename": "error",
      "object-shorthand": ["error", "properties"],
      "prefer-template": "off",
      "no-unneeded-ternary": "error",
      "no-else-return": ["error", { allowElseIf: false }],
    },
  },
);
