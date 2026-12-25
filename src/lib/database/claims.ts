/** Who the database is told is asking. No one signed in means no "sub" at all: Supabase's auth.uid() fails on an empty one, and every public page with it. */
export const claims = (s: { role: string; userId: string | null }) => JSON.stringify({ ...(s.userId && { sub: s.userId }), role: s.role });
