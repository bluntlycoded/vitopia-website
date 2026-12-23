import path from "node:path";

// the build runs this from its own folder, so the project's plugin is named by its full path
const config = { plugins: { "@tailwindcss/postcss": {}, [path.join(process.cwd(), "scripts/older-phones.cjs")]: {} } };

export default config;
