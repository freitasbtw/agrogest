import path from "node:path"
import { fileURLToPath } from "node:url"

import { defineConfig } from "vitest/config"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    coverage: {
      exclude: ["src/lib/data/**", "src/lib/supabase/database.types.ts"],
      include: ["src/lib/**/*.ts"],
      provider: "v8",
      reporter: ["text", "html"],
    },
    include: ["src/**/*.test.ts"],
  },
})
