import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
    // Los tests de tests/ usan una base en memoria; los de src/ son puros y no la tocan.
    setupFiles: ["tests/helpers/setup.ts"],
  },
});
