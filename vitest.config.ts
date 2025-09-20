import { defineConfig } from "vitest/config";
import path from "path";

const rootDir = __dirname;

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["lib/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@/app": path.resolve(rootDir, "app"),
      "@/components": path.resolve(rootDir, "components"),
      "@/lib": path.resolve(rootDir, "lib"),
    },
  },
});
