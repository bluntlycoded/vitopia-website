import "server-only";

export type Backend = "local" | "supabase";

function read(name: string): string | undefined {
  const v = process.env[name]?.trim();
  return v ? v : undefined;
}
function required(name: string): string {
  const v = read(name);
  if (!v) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return v;
}

/** The local backend must be chosen explicitly, so a misconfigured deployment fails instead of serving sample data. */
export function backend(): Backend {
  const v = read("VITOPIA_BACKEND");
  if (v === "local" || v === "supabase") return v;
  throw new Error('Set VITOPIA_BACKEND to "supabase" or "local". For local development run: npm run setup:local');
}
export const env = {
  siteUrl: () => read("NEXT_PUBLIC_SITE_URL") ?? "http://localhost:3000",
  databaseUrl: () => required("DATABASE_URL"),
  supabaseUrl: () => required("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseKey: () => required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
  supabaseSecret: () => read("SUPABASE_SECRET_KEY"),
  localDir: () => read("LOCAL_DATA_DIR") ?? ".data",
  localSecret: () => required("LOCAL_AUTH_SECRET"),
  localAdminPassword: () => required("LOCAL_ADMIN_PASSWORD"),
};
