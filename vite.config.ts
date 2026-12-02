/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// GitHub Pages ではリポジトリ名がパスになる。Actions から VITE_BASE で渡す（既定は /infra-sim/）
export default defineConfig(({ command, isPreview }) => ({
  base: command === "build" || isPreview ? (process.env.VITE_BASE ?? "/infra-sim/") : "/",
  plugins: [react(), tailwindcss()],
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
  },
}));
