import "server-only";

export type Backend = "local" | "supabase" | "aws";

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

/** True anywhere but a developer's own computer. */
function hosted(): boolean {
  if (read("VERCEL") || read("AWS_REGION") || read("AWS_EXECUTION_ENV")) return true;
  try { return !["localhost", "127.0.0.1", "[::1]"].includes(new URL(read("SITE_URL") ?? "http://localhost").hostname); } catch { return true; }
}
/** The link to an older festival's website, unless this website takes over its address (as it does the 2026 one's): then there is nothing older to see there. */
export function olderSite(url: string): string {
  try { return ["vitopia.vitap.ac.in", new URL(env.siteUrl()).host].includes(new URL(url).host) ? "" : url; } catch { return ""; }
}
/** The local backend must be chosen explicitly, so a misconfigured deployment fails instead of serving sample data. */
export function backend(): Backend {
  const v = read("VITOPIA_BACKEND");
  // The local backend holds sample accounts and shows sign-in codes on screen. A hosted server refuses to run on it, whatever its settings say.
  if (v === "local" && hosted()) throw new Error("VITOPIA_BACKEND=local works only on your own computer. Set it to supabase or aws here.");
  if (v === "local" || v === "supabase" || v === "aws") return v;
  throw new Error('Set VITOPIA_BACKEND to "supabase", "aws" or "local". For local development run: npm run setup:local');
}
export const env = {
  siteUrl: () => read("SITE_URL") ?? read("NEXT_PUBLIC_SITE_URL") ?? (read("VERCEL_PROJECT_PRODUCTION_URL") ? `https://${read("VERCEL_PROJECT_PRODUCTION_URL")}` : undefined) ?? "http://localhost:3000",
  // Hosts keep whatever was pasted, so take just the address even if a name or neighbouring lines came with it.
  // A trial deployment of a branch runs code nobody has approved, so it never gets the real database, even if the address was left in its settings.
  databaseUrl: () => { if (read("VERCEL_ENV") === "preview" && read("PREVIEW_HAS_ITS_OWN_DATABASE") !== "1") throw new Error("A preview does not use the live database"); const v = required("DATABASE_URL"); return v.match(/postgres(?:ql)?:\/\/[^\s"']+/)?.[0] ?? v; },
  supabaseUrl: () => required("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseKey: () => required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
  supabaseSecret: () => key("SUPABASE_SECRET_KEY"),
  /** AWS only. Lambda sets AWS_REGION itself; everything of ours is in Mumbai. */
  awsRegion: () => read("AWS_REGION") ?? "ap-south-1",
  /** True where the website is one server that keeps running, such as on Hostinger, while its database and pictures are on AWS (SERVER=own). On Amplify it is many short-lived copies behind CloudFront. */
  ownServer: () => read("SERVER") === "own",
  mediaBucket: () => required("MEDIA_BUCKET"),
  mailFrom: () => read("MAIL_FROM"),
  /** Null until DigiLocker has approved the university and issued credentials. */
  digilocker: () => { const id = read("DIGILOCKER_CLIENT_ID"), secret = read("DIGILOCKER_CLIENT_SECRET"); return id && secret ? { id, secret, base: read("DIGILOCKER_BASE_URL") ?? "https://api.digitallocker.gov.in/public" } : null; },
  /** T-shirt vote. The secret signs voters' cookies; the client ID is public. */
  voteSecret: () => { const v = read("VOTE_SECRET"); return v && v.length >= 32 ? v : undefined; }, // a secret of its own: it never borrows another key
  /** Encrypts the authenticator secrets, signs picture links and hides the addresses in the rate limiter. */
  authSecret: () => { const v = read("AUTH_SECRET") ?? (backend() === "local" ? read("LOCAL_AUTH_SECRET") : undefined); return v && v.length >= 32 ? v : undefined; },
  /** Only the automatic tests set this, and only the local backend listens to it. */
  testSignIn: () => read("TEST_SIGN_IN") === "1" && backend() === "local" && !hosted(),
  securityWebhook: () => { const v = read("SECURITY_WEBHOOK_URL"); return v?.startsWith("https://") ? v : undefined; },
  voteGoogleId: () => read("VOTE_GOOGLE_CLIENT_ID"),
  turnstile: () => { const site = key("TURNSTILE_SITE_KEY"), secret = key("TURNSTILE_SECRET_KEY"); return site && secret ? { site, secret } : null; },
  localDir: () => read("LOCAL_DATA_DIR") ?? ".data",
  localSecret: () => required("LOCAL_AUTH_SECRET"),
  localAdminPassword: () => required("LOCAL_ADMIN_PASSWORD"),
};
