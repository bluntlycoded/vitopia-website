import Link from "@/components/shared/Link";
import { ActionButton } from "@/components/admin/Chrome";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { RESOURCES, resourceByTable } from "@/lib/admin/resources";
import { canView } from "@/lib/auth/permissions";
import { asUser } from "@/lib/database/client";
import { formatIst } from "@/lib/time";
import { THEMES, THEME_SLUGS } from "@/lib/theme/definitions";
import { restoreRevision, setStatus } from "../../actions";
import { column, join, place, SQL, table } from "@/lib/database/query";
export const metadata = { title: "Preview and publishing" };
export default async function Page() {
  const user = await pageUser("publishing"); if (!user) return <Denied />;
  const mine = RESOURCES.filter((r) => canView(user.role, r.area));
  const { drafts, revs } = await asUser(user.id, async (sql) => ({
    drafts: await sql<{ id: string; label: string; tbl: string; updated_at: string }>(SQL`${join(mine.map((r, i) => SQL`select id, ${column(r.labelField)}::text as label, ${place(i + 1)}::text as tbl, updated_at from ${table(r.table)} where status = 'draft'`), SQL` union all `)} order by updated_at desc`, mine.map((r) => r.table)),
    revs: await sql<{ id: string; entity: string; action: string; label: string; name: string | null; created_at: string }>(SQL`select v.id, v.entity, v.action, coalesce(v.snapshot->>'title', v.snapshot->>'name', v.snapshot->>'question', v.snapshot->>'caption', '') as label, p.display_name as name, v.created_at from public.content_revisions v left join public.profiles p on p.id = v.actor_id where v.entity = any($1) order by v.created_at desc limit 40`, [mine.map((r) => r.table)]) }));
  return <><Head title="Preview and publishing"><p>A preview shows drafts and unpublished theme settings to signed-in staff. Visitors never see it.</p></Head>
    <section className="card"><h2>Preview the whole site</h2><div className="row">{THEME_SLUGS.map((t) => <a key={t} className="b" href={`/preview/${t}`} target="_blank">Preview in {THEMES[t].name}</a>)}</div></section>
    <section className="card"><h2>Drafts waiting</h2>{drafts.length ? <ul className="lines">{drafts.map((d) => { const r = resourceByTable(d.tbl)!; return <li key={d.id}><span><Link href={`/vitapadmins/${r.key}/${d.id}`}>{d.label || "Untitled"}</Link> <span className="quiet">in {r.title}</span></span><ActionButton run={setStatus.bind(null, d.tbl, d.id, "published")}>Publish</ActionButton></li>; })}</ul> : <p>No drafts. Everything is either published or archived.</p>}</section>
    <section className="card"><h2>Recent versions</h2>{revs.length ? <ul className="lines">{revs.map((v) => <li key={v.id}><span>{v.action === "delete" ? "Deleted" : v.action === "insert" ? "Added" : "Saved"} <b>{v.label || "Untitled"}</b> <span className="quiet">by {v.name ?? "someone"}, {formatIst(v.created_at, "dateTime")}</span></span><ActionButton run={restoreRevision.bind(null, v.id)} confirm={{ title: "Restore this version?", body: "It replaces what is there now. The current version stays in this list.", yes: "Restore" }}>{v.action === "delete" ? "Bring back" : "Restore"}</ActionButton></li>)}</ul> : <p>Versions appear here after the first edit.</p>}</section></>;
}
