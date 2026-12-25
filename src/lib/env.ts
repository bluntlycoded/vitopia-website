import "server-only";

export type Backend = "local" | "supabase";

function read(name: string): string | undefined {
  const v = process.env[name]?.trim();
  return v ? v : undefined;
}
/** A key has no spaces or line breaks in it, so any that came along when it was pasted are dropped. */
const key = (name: string) => read(name)?.replace(/\s+/g, "");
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
  siteUrl: () => read("SITE_URL") ?? read("NEXT_PUBLIC_SITE_URL") ?? (read("VERCEL_PROJECT_PRODUCTION_URL") ? `https://${read("VERCEL_PROJECT_PRODUCTION_URL")}` : undefined) ?? "http://localhost:3000",
  // Hosts keep whatever was pasted, so take just the address even if a name or neighbouring lines came with it.
  databaseUrl: () => { const v = required("DATABASE_URL"); return v.match(/postgres(?:ql)?:\/\/[^\s"']+/)?.[0] ?? v; },
  supabaseUrl: () => required("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseKey: () => required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
  supabaseSecret: () => key("SUPABASE_SECRET_KEY"),
  /** Null until DigiLocker has approved the university and issued credentials. */
  digilocker: () => { const id = read("DIGILOCKER_CLIENT_ID"), secret = read("DIGILOCKER_CLIENT_SECRET"); return id && secret ? { id, secret, base: read("DIGILOCKER_BASE_URL") ?? "https://api.digitallocker.gov.in/public" } : null; },
  /** T-shirt vote. The secret signs voters' cookies; the client ID is public. */
  voteSecret: () => { // without its own secret it uses the server's Supabase key, which token.ts turns into separate keys, so the key itself never leaves
    const v = read("VOTE_SECRET") ?? key("SUPABASE_SECRET_KEY"); return v && v.length >= 32 ? v : undefined;
  },
  voteGoogleId: () => read("VOTE_GOOGLE_CLIENT_ID"),
  turnstile: () => { const site = key("TURNSTILE_SITE_KEY"), secret = key("TURNSTILE_SECRET_KEY"); return site && secret ? { site, secret } : null; },
  localDir: () => read("LOCAL_DATA_DIR") ?? ".data",
  localSecret: () => required("LOCAL_AUTH_SECRET"),
  localAdminPassword: () => required("LOCAL_ADMIN_PASSWORD"),
};
