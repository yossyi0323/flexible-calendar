import playwright from "eslint-plugin-playwright";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig({
  files: ["tests/browser/**/*.ts"],
  extends: [tseslint.configs.base, playwright.configs["flat/recommended"]],
  rules: {
    // Prettier owns formatting.
    "playwright/consistent-spacing-between-blocks": "off",
    // Parameterized tests branch on their parameters, not on page state.
    "playwright/no-conditional-in-test": "off",
    "playwright/no-conditional-expect": "off",
    "no-restricted-syntax": [
      "error",
      {
        selector:
          "CallExpression[callee.name='expect'] > AwaitExpression.arguments",
        message:
          "This reads the page once without waiting. Use a locator assertion or expect.poll().",
      },
      {
        selector:
          "CallExpression[callee.object.property.name='keyboard'][callee.property.name='press'] > Literal.arguments:not([value=/^(Escape|Tab|Shift\\+Tab)$/])",
        message:
          "Focus can move before the key arrives. Use locator.press() on the element that should receive it.",
      },
    ],
  },
});
