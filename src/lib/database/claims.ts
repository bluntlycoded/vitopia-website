/**
 * Who the database is told is asking. No one signed in means no "sub" at all: Supabase's auth.uid() fails on an empty one, and every public page with it.
 * "via" says that this server is asking. A token made by Supabase cannot carry it, so a role means nothing when someone goes around the server.
 * "step" is the hash of the cookie that proves the second step of signing in.
 */
export const claims = (s: { role: string; userId: string | null; step?: string | null }) => JSON.stringify({ ...(s.userId && { sub: s.userId }), role: s.role, via: "vitopia", ...(s.step && { step: s.step }) });
