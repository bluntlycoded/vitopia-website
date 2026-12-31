import Link from "@/components/shared/Link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/admin/Chrome";
import { Pending } from "@/components/admin/Approvals";
import { RecordForm } from "@/components/admin/RecordForm";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { currentEdition, loadMedia, loadOptions, toForm } from "@/lib/admin/data";
import { EVENT_VIEWS, resource } from "@/lib/admin/resources";
import { emptyValues } from "@/lib/admin/schema";
import { can } from "@/lib/auth/permissions";
import { asUser, type Row } from "@/lib/database/client";
import { getSiteState } from "@/lib/content/site";
import { formatIst } from "@/lib/time";
import { restoreRevision } from "../../../actions";
import { SQL, table } from "@/lib/database/query";
export default async function Page({ params }: { params: Promise<{ section: string; id: string }> }) {
  const { section, id } = await params;
  const isView = Object.hasOwn(EVENT_VIEWS, section), r = resource(isView ? "events" : section);
  if (!r) notFound();
  const user = await pageUser(r.area);
  if (!user) return <Denied />;
  const isNew = id === "new";
  if (isNew && !can(user.role, r.area)) return <Denied />;
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const options = await loadOptions(user.id), current = await currentEdition(user.id), { theme } = await getSiteState();
  const media = r.fields.some((f) => f.type === "media") ? await loadMedia(user.id) : [];
  if (isView) { const ok = await asUser(user.id, (sql) => sql<{ id: string }>(SQL`select id from public.event_categories where grouping = any($1)`, [EVENT_VIEWS[section]!.groupings])); options.category = options.category.filter((c) => ok.some((o) => o.id === c.value)); }
  const [row] = isNew ? [] : await asUser(user.id, (sql) => sql<Row>(SQL`select * from ${table(r.table)} where id = $1`, [id]));
  if (!isNew && !row) notFound();
  const revisions = isNew ? [] : await asUser(user.id, (sql) => sql<{ id: string; action: string; created_at: string; name: string | null }>(SQL`select v.id, v.action, v.created_at, p.display_name as name from public.content_revisions v left join public.profiles p on p.id = v.actor_id where v.entity = $1 and v.entity_id = $2 order by v.created_at desc limit 10`, [r.table, id]));
  const values = row ? toForm(r.fields, row) : emptyValues(r.fields, { edition_id: current?.id ?? "" });
  const view = row && r.view ? `/preview/${theme}${r.view.replace(":slug", String(row.slug ?? ""))}` : undefined, back = `/vitapadmins/${section}`;
  const seen = row ? new Date(row.updated_at as string).toISOString() : null;
  return <><p className="crumbs"><Link href={back}>{isView ? EVENT_VIEWS[section]!.title : r.title}</Link></p><Head title={row ? String(row[r.labelField] || `Edit ${r.one}`) : `Add ${/^[aeiou]/.test(r.one) ? "an" : "a"} ${r.one}`} />
    {row && <Pending user={user} targets={[`${r.table}:${id}`]} />}
    <RecordForm key={seen ?? "new"} target={{ kind: "record", resource: r.key, id: isNew ? null : id, seen }} values={values} options={options} media={media} view={view} back={back} />
    {revisions.length > 1 && <details className="card"><summary>Earlier versions</summary><ul className="lines">{revisions.map((v, i) => <li key={v.id}><span>{formatIst(v.created_at, "dateTime")}, {v.name ?? "someone"}</span>{i === 0 ? <em>Current</em> : <ActionButton run={restoreRevision.bind(null, v.id)}>Restore</ActionButton>}</li>)}</ul></details>}</>;
}
