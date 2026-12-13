// Lint: npm run lint. Catches undefined names, unused code and any use of innerHTML (the app builds DOM with h()).
import js from "@eslint/js";
import globals from "globals";

const noHtml = ["error",
  { property: "innerHTML", message: "Build elements with h() (app/js/ui.js): no HTML strings." },
  { property: "outerHTML", message: "Build elements with h() (app/js/ui.js): no HTML strings." },
  { property: "insertAdjacentHTML", message: "Build elements with h() (app/js/ui.js): no HTML strings." }];

export default [
  { ignores: ["node_modules/**", "app/vendor/**", "tools/voices/**", "app/css/**"] },
  js.configs.recommended,
  // empty catch blocks are deliberate (storage can be off); Japanese text uses full-width spaces
  { rules: { "no-empty": ["error", { allowEmptyCatch: true }], "no-irregular-whitespace": "off", "no-control-regex": "off" } },
  { files: ["app/**/*.js", "sw.js"], languageOptions: { globals: { ...globals.browser, ...globals.serviceworker } },
    rules: { "no-restricted-properties": noHtml, "no-unused-vars": ["error", { args: "none", caughtErrors: "none" }] } },
  { files: ["app/js/boot.js"], languageOptions: { sourceType: "script" } },
  { files: ["tests/**/*.mjs", "tools/**/*.mjs", "tools/**/*.js", "eslint.config.js"], languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: { "no-unused-vars": ["error", { args: "none", caughtErrors: "none" }] } },
];
