// eslint.config.js
// Lint rules: catches mistakes and bans every API that could inject raw HTML or run strings as code.
// The banned list comes from the security rules in docs/SECURITY.md.

import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

const rawHtmlMessage = "Raw HTML is banned. Render text with React instead.";

export default tseslint.config(
  { ignores: ["dist", "public/questions", "node_modules", ".github", ".claude"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/ban-ts-comment": "error",
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      "no-console": "error",
      "no-restricted-globals": ["error", "eval", "alert", "confirm", "prompt"],
      "no-restricted-properties": [
        "error",
        { property: "innerHTML", message: rawHtmlMessage },
        { property: "outerHTML", message: rawHtmlMessage },
        { property: "insertAdjacentHTML", message: rawHtmlMessage },
        { object: "document", property: "write", message: rawHtmlMessage },
        { object: "document", property: "writeln", message: rawHtmlMessage },
        { object: "window", property: "eval", message: "eval is banned." },
        { object: "window", property: "alert", message: "Use ConfirmBox instead." },
        { object: "window", property: "confirm", message: "Use ConfirmBox instead." },
        { object: "window", property: "prompt", message: "Use an in-app input instead." },
      ],
      "no-restricted-syntax": [
        "error",
        { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: rawHtmlMessage },
        { selector: "Property[key.name='dangerouslySetInnerHTML']", message: rawHtmlMessage },
        { selector: "NewExpression[callee.name='Function']", message: "new Function is banned." },
        {
          selector:
            "CallExpression[callee.name=/^set(Timeout|Interval)$/][arguments.0.type='Literal']",
          message: "Pass a function to setTimeout/setInterval, never a string.",
        },
        { selector: "ExportDefaultDeclaration", message: "Use named exports only." },
      ],
    },
  },
  {
    // Config files must use a default export because the tools expect one.
    files: ["*.config.{js,ts}"],
    rules: { "no-restricted-syntax": "off" },
  },
);
