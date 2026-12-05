// npm run eval: accuracy report on real receipt photos (see tests/ai/eval).
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/ai/eval/**/*.eval.ts"],
    environment: "node",
  },
});
