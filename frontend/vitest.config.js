import { defineConfig, mergeConfig } from "vitest/config";

import viteConfig from "./vite.config.js";

export default defineConfig((env) =>
  mergeConfig(
    typeof viteConfig === "function" ? viteConfig(env) : viteConfig,
    {
      test: {
        environment: "jsdom",
        setupFiles: "./src/test/setup.js",
        include: ["src/**/*.test.{js,jsx}"],
        css: false,
        // Every test starts with fresh mocks
        mockReset: true,
      },
    }
  )
);