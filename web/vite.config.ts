import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { aiGradingPlugin } from "./server/gradeMiddleware";

export default defineConfig({
  plugins: [react(), tailwindcss(), aiGradingPlugin()],
  test: {
    environment: "jsdom",
    globals: true,
  },
});
