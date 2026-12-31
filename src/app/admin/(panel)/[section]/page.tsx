import { Plus } from "lucide-react";
import Link from "@/components/shared/Link";
import { notFound } from "next/navigation";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { RecordTable, type Cell } from "@/components/admin/Table";
import { ActionButton } from "@/components/admin/Chrome";
import { Pending } from "@/components/admin/Approvals";
import { RadioDesk } from "@/components/admin/RadioDesk";
import sports2027 from "@/content/sports2027.json";
import { loadSports2027, makeCurrent, showSponsors } from "../../actions";
import { currentEdition, loadOptions } from "@/lib/admin/data";
import { homepageSchema } from "@/lib/content/settings";
import { EVENT_VIEWS, resource } from "@/lib/admin/resources";
import { can } from "@/lib/auth/permissions";
import { asUser, type Row } from "@/lib/database/client";
import { formatIst } from "@/lib/time";
import { EMPTY, order, SQL, table } from "@/lib/database/query";
type Props = { params: Promise<{ section: string }> };
export async function generateMetadata({ params }: Props) { const { section } = await params; return { title: EVENT_VIEWS[section]?.title ?? resource(section)?.title ?? "Not found" }; }
export default async function Page({ params }: Props) {
  const { section } = await params;
  const ev = Object.hasOwn(EVENT_VIEWS, section) ? EVENT_VIEWS[section] : undefined, r = resource(ev ? "events" : section);
  if (!r) notFound();
  const user = await pageUser(r.area);
  if (!user) return <Denied />;
  const [rows, options, current, media] = [
    await asUser(user.id, (sql) => sql<Row>(SQL`select * from ${table(r.table)} ${ev ? SQL`where category_id in (select id from public.event_categories where grouping = any($1))` : EMPTY} order by ${order(r.order)}`, ev ? [ev.groupings] : [])),
    await loadOptions(user.id), await currentEdition(user.id),
    await asUser(user.id, (sql) => sql<{ id: string; url: string }>(SQL`select id, url from public.media`)) ];
  const editionName = (id: unknown) => options.edition.find((o) => o.value === id)?.label ?? "";
  const cell = (row: Row, name: string): Cell => {
    const f = r.fields.find((x) => x.name === name), v = row[name];
    if (name === "status") return { text: { draft: "Draft", published: "Published", archived: "Archived" }[String(v)] ?? "", badge: v as Cell["badge"] };
    if (f?.type === "media") return { text: String(row.caption || "Photograph"), image: media.find((m) => m.id === v)?.url };
    if (f?.type === "ref") return { text: options[f.ref!].find((o) => o.value === v)?.label ?? "" };
    if (f?.type === "bool") return { text: name === "is_revealed" ? (v || (row.reveal_at && new Date(row.reveal_at as string) <= new Date()) ? "Yes" : row.reveal_at ? `From ${formatIst(row.reveal_at as string, "dateTime")}` : "Hidden") : v ? "Yes" : "No" };
    if (f?.type === "datetime") return { text: v ? formatIst(v as string, "dateTime") : "Not set" };
    if (f?.type === "select") return { text: f.options!.find((o) => o.value === v)?.label ?? "" };
    return { text: v == null ? "" : String(v) };
  };
  const base = `/vitapadmins/${section}`, edit = can(user.role, r.area);
  const shown = r.key === "sponsors" && !!homepageSchema.safeParse((await asUser(user.id, (sql) => sql<{ value: unknown }>(SQL`select value from public.site_settings where key = 'homepage'`)))[0]?.value ?? {}).data?.sponsorsShown;
  return <><Head title={ev?.title ?? r.title} action={edit && section !== "radio" && <Link className="b main" href={`${base}/new`}><Plus size={17} aria-hidden />Add {r.one}</Link>}><p>{ev?.blurb ?? r.blurb}</p></Head>
    {section === "editions" && <section className="card row between"><p>The site promotes <b>{current?.name ?? "no edition"}</b>.</p><div className="row">{rows.filter((e) => e.status === "published" && e.id !== current?.id && Number(e.year) > (current?.year ?? 0)).map((e) => <ActionButton key={String(e.id)} run={makeCurrent.bind(null, String(e.id))} confirm={{ title: `Promote ${String(e.name)}?`, body: "The homepage, countdown and registration switch to this edition for everyone.", yes: "Make it current" }}>Promote {String(e.name)}</ActionButton>)}</div></section>}
    {r.key === "sponsors" && <><Pending user={user} targets={["site_settings:homepage"]} /><section className="card row between"><p>{shown ? <>Sponsors are <b>on the website</b>: on the home page and on their own page.</> : <>Sponsors are <b>hidden from the website</b>. Their page says “Will be announced soon”. You can still add and edit them here.</>}</p>{can(user.role, "homepage") && <ActionButton run={showSponsors.bind(null, !shown)}>{shown ? "Hide sponsors" : "Show sponsors"}</ActionButton>}</section></>}
    {section === "sports" && user.role === "super_admin" && sports2027.some((n) => !rows.find((e) => e.slug === n.slug)?.fee_label) && <section className="card row between"><p>The organisers&apos; <b>final sports list for 2027</b> is ready: {sports2027.length} events with their dates, venues, fees and prizes.</p><ActionButton run={loadSports2027} confirm={{ title: "Load the final sports list?", body: "It replaces the dates, venues, team sizes, fees, prizes and descriptions of the 2027 sports events and adds the missing ones. Pictures and registration stay as they are.", yes: "Load the list" }}>Load the final sports list</ActionButton></section>}
    {edit && section === "radio" && <RadioDesk />}
    <div className={section === "radio" ? "rows radio-list" : "rows"}><RecordTable table={r.table} columns={r.columns.map((c) => c.label)} editions={r.fields.some((f) => f.name === "edition_id") ? options.edition.map((e) => e.label) : []}
      rows={rows.map((row) => ({ id: String(row.id), href: `${base}/${String(row.id)}`, edition: editionName(row.edition_id), status: String(row.status), cells: r.columns.map((c) => cell(row, c.field)) }))} /></div></>;
}
