// vite.config.ts
// Settings for Vite, the tool that runs the local site and builds the final files.
// The preview server reads the security headers from public/_headers, so there is only one copy.

import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Reads "Name: value" lines from the _headers file (the "/*" path line is skipped).
function readSecurityHeaders(): Record<string, string> {
  const text = readFileSync("public/_headers", "utf8");
  const headers: Record<string, string> = {};
  for (const line of text.split("\n")) {
    const separatorIndex = line.indexOf(":");
    if (!line.startsWith("  ") || separatorIndex === -1) {
      continue;
    }
    headers[line.slice(0, separatorIndex).trim()] = line.slice(separatorIndex + 1).trim();
  }
  return headers;
}

export default defineConfig({
  plugins: [react()],
  preview: { headers: readSecurityHeaders() },
  test: { include: ["src/**/*.test.ts", "scripts/**/*.test.ts"], passWithNoTests: true },
});
