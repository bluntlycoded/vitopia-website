import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  ...next, ...ts,
  { ignores: [".next*/**", ".data-*/**", "node_modules/**", ".data/**", "public/**", "vendor/**", "next-env.d.ts", "test-results/**", "playwright-report/**"] },
  { rules: { "@typescript-eslint/no-explicit-any": "error", "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }] } },
];
export default config;
