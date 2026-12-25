import Link from "next/link";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { asUser } from "@/lib/database/client";
import { formatIst } from "@/lib/time";
export const metadata = { title: "Activity log" };
const VERB: Record<string, string> = { insert: "added", update: "changed", delete: "deleted", activate: "switched the theme to", restore: "went back to the theme", customise: "published settings for", reset: "reset", restore_config: "restored settings for", set_current: "made current", set_access: "changed access:" };
const PER = 50;
export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await pageUser("activity"); if (!user) return <Denied />;
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const rows = await asUser(user.id, (sql) => sql<{ id: string; actor_email: string; action: string; entity: string; summary: string; created_at: string }>("select * from public.activity_logs order by created_at desc limit $1 offset $2", [PER + 1, (page - 1) * PER]));
  return <><Head title="Activity log"><p>{user.role === "viewer" ? "Changes made through this dashboard, except those that name a voter or a player." : "Every change made through this dashboard."} Nobody can edit or delete these entries here.</p></Head>{rows.length ? <ul className="lines card">{rows.slice(0, PER).map((r) => <li key={r.id}><span><b>{r.actor_email}</b> {VERB[r.action] ?? r.action} {r.summary} <span className="quiet">in {r.entity.replaceAll("_", " ")}</span></span><time dateTime={r.created_at}>{formatIst(r.created_at, "dateTime")}</time></li>)}</ul> : <p className="empty">Nothing has been changed yet.</p>}
    <div className="row">{page > 1 && <Link className="b" href={`?page=${page - 1}`}>Newer</Link>}{rows.length > PER && <Link className="b" href={`?page=${page + 1}`}>Older</Link>}</div></>;
}
