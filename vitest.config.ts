import { defineConfig } from "vitest/config";
import path from "node:path";
export default defineConfig({ test: { environment: "node", exclude: ["**/node_modules/**", "**/dist/**", "agent/**/*.test.mjs"] }, resolve: { alias: { "@core": path.resolve(__dirname, "packages/core/src") } } });
