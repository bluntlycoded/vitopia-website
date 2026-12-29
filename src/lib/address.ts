/**
 * A part of the site with an address of its own, set by an environment variable. Both of these work:
 *   https://sports.example.edu            an address of its own
 *   https://example.edu/some-private-name  a page address on the main website
 *   /some-private-name                    the same on whatever address SITE_URL says, so that moving the website takes one setting
 * Without the variable it does not exist at all, except on a developer's computer.
 */
export function ownAddress(variable: string, localPath: string) {
  const url = (): string | null => {
    const own = process.env.SITE_URL?.trim(), set = process.env[variable]?.trim(), v = set?.startsWith("/") && !set.startsWith("//") ? own && own.replace(/\/+$/, "") + set : set;
    if (set && !v) return null;
    if (v) {
      try { const u = new URL(v), path = u.pathname.replace(/\/+$/, ""); return /^https?:$/.test(u.protocol) && /^(\/[\w-]+)*$/.test(path) ? u.origin + path : null; } catch { return null; }
    }
    if (process.env.VITOPIA_BACKEND?.trim() !== "local") return null;
    return new URL(process.env.SITE_URL?.trim() || "http://localhost:3000").origin + localPath;
  };
  const base = () => { const u = url(); return u ? new URL(u).pathname.replace(/\/$/, "") : ""; };
  return {
    url,
    /** The address of one of its own pages, for links inside it. */
    at: (path: string) => (path === "/" ? base() || "/" : base() + path),
    /** The part of the address after its own, or null when the request is not for it. */
    inside: (host: string | null, path: string): string | null => {
      const u = url();
      if (!u || !host || new URL(u).host !== host.toLowerCase()) return null;
      const b = base();
      if (path !== b && !path.startsWith(b + "/")) return null;
      return path.slice(b.length) || "/";
    },
  };
}
