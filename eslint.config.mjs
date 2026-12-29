import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  ...next, ...ts,
  { ignores: [".next*/**", ".amplify/**", ".data-*/**", "node_modules/**", ".data/**", "public/**", "vendor/**", "next-env.d.ts", "test-results/**", "playwright-report/**"] },
  // SQL reaches the database in one place only, and only as our own templates (src/lib/database/query.ts)
  { files: ["src/**/*.{ts,tsx}"], ignores: ["src/lib/database/**"], rules: {
    "no-restricted-imports": ["error", { paths: [{ name: "postgres", message: "Use src/lib/database/client.ts" }, { name: "@electric-sql/pglite", message: "Use src/lib/database/client.ts" }, { name: "@/lib/database/query", importNames: ["textOf"], message: "Only the database client reads the text of a statement" }] }],
    "no-restricted-syntax": ["error",
      { selector: "MemberExpression[property.name='unsafe'], MemberExpression[property.value='unsafe']", message: "Raw SQL. Write it as SQL`...` and bind the values." },
      { selector: "CallExpression[callee.name='SQL']", message: "SQL is a template tag: SQL`...`" }],
  } },
  { rules: { "@typescript-eslint/no-explicit-any": "error", "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }] } },
];
export default config;
