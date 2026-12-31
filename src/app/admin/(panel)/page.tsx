import { Check, Circle } from "lucide-react";
import Link from "@/components/shared/Link";
import { redirect } from "next/navigation";
import { closeWebsite } from "@/app/admin/actions";
import { ActionButton } from "@/components/admin/Chrome";
import { Head } from "@/components/admin/server";
import { currentEdition } from "@/lib/admin/data";
import { can, canView, type Area } from "@/lib/auth/permissions";
import { waitingCount } from "@/lib/admin/approvals";
import { requireStaff } from "@/lib/auth/session";
import { asUser } from "@/lib/database/client";
import { siteStateNow } from "@/lib/content/site";
import { THEMES } from "@/lib/theme/definitions";
import { formatRange } from "@/lib/time";
import { column, join, SQL, table } from "@/lib/database/query";
export default async function Overview() {
  const user = await requireStaff();
  if (!canView(user.role, "overview")) redirect("/vitapadmins/radio"); // a radio coordinator has that page and their requests
  const waiting = user.role === "super_admin" ? await waitingCount(user.id) : 0;
  const state = await siteStateNow(), ed = await currentEdition(user.id);
  const n = (await asUser(user.id, (sql) => sql<Record<string, number>>(SQL`select ${join(["events", "artists", "schedules", "teams", "contacts", "sponsors", "merchandise"].map((t) => SQL`(select count(*)::int from ${table(t)} where edition_id = $1 and status = 'published') as ${column(t)}, (select count(*)::int from ${table(t)} where edition_id = $1 and status = 'draft') as ${column(`${t}_draft`)}`))},
    (select count(*)::int from public.artists where edition_id = $1 and status = 'published' and not is_revealed and coalesce(reveal_at > now(), true)) as hidden,
    (select coalesce(sum(views),0)::int from public.page_views where day > (now() at time zone 'Asia/Kolkata')::date - 7) as views, (select count(*)::int from public.registration_clicks where created_at > now() - interval '7 days') as clicks`, [ed?.id ?? null])))[0]!;
  const [reg] = await asUser(user.id, (sql) => sql<{ status: string; url: string }>(SQL`select status, url from public.registration_settings where event_id is null`));
  const line = (t: string, one: string) => (n[t] || n[`${t}_draft`] ? `${n[t]} published, ${n[`${t}_draft`]} in draft` : `No ${one} yet`);
  const steps: { area: Area; done: boolean; title: string; note: string; href: string }[] = ed ? [
    { area: "editions", done: ed.dates_confirmed, title: "Confirm the dates", note: ed.dates_confirmed && ed.starts_at ? formatRange(ed.starts_at, ed.ends_at) : ed.dates_tentative && ed.starts_at ? `Shown as tentative: ${formatRange(ed.starts_at, ed.ends_at)}` : "The site says they are to be announced", href: `/vitapadmins/editions/${ed.id}` },
    { area: "events", done: n.events! > 0, title: "Add the events", note: line("events", "events"), href: "/vitapadmins/events" },
    { area: "artists", done: n.artists! > 0, title: "Add the artists", note: line("artists", "artists") + (n.hidden ? `, ${n.hidden} still secret` : ""), href: "/vitapadmins/artists" },
    { area: "schedule", done: n.schedules! > 0, title: "Publish the schedule", note: line("schedules", "schedule"), href: "/vitapadmins/schedule" },
    { area: "registration", done: !!reg?.url && reg.status !== "coming_soon", title: "Set up registration", note: reg?.url ? `Status: ${reg.status.replace("_", " ")}` : "No Events Portal link yet", href: "/vitapadmins/registration" },
    { area: "team", done: n.teams! > 0, title: "Name the organising team", note: line("teams", "team members"), href: "/vitapadmins/team" },
    { area: "contacts", done: n.contacts! > 0, title: "Update the contacts", note: line("contacts", "contacts"), href: "/vitapadmins/contacts" },
    { area: "sponsors", done: n.sponsors! > 0, title: "Add the sponsors", note: line("sponsors", "sponsors"), href: "/vitapadmins/sponsors" },
    { area: "merchandise", done: n.merchandise! > 0, title: "Release the merchandise", note: line("merchandise", "items"), href: "/vitapadmins/merchandise" } ] : [];
  return <><Head title={`Hello, ${user.name.split(" ")[0]}`}>{user.role === "viewer" && <p>You can look at every page here, but not change anything.</p>}</Head>
    {waiting > 0 && <p className="note">{waiting === 1 ? "1 change is" : `${waiting} changes are`} waiting for your approval. <Link href="/vitapadmins/approvals">Go through {waiting === 1 ? "it" : "them"}</Link></p>}
    {user.role === "super_admin" ? <section className="card row between"><p>{state.closed ? <>The website is <b>under maintenance</b>. Visitors see only “{ed?.name ?? "VITopia"} is coming soon”.</> : <>The website is <b>open to visitors</b>.</>}</p>
      <ActionButton className={state.closed ? "main" : ""} run={closeWebsite.bind(null, !state.closed)} confirm={state.closed ? { title: "Open the website again?", body: "Visitors see the whole website again.", yes: "Open the website" } : { title: "Put the website under maintenance?", body: "Every page is replaced by the coming soon screen for all visitors, until you open the website again here. This dashboard, the merch voting page and the sports portal stay as they are.", yes: "Start maintenance" }}>{state.closed ? "Open the website" : "Start maintenance"}</ActionButton></section>
      : state.closed && <p className="note">The website is under maintenance. Visitors see the coming soon screen.</p>}
    <dl className="stats"><div><dt>Live theme</dt><dd>{THEMES[state.theme].name}</dd></div><div><dt>Page views, last 7 days</dt><dd>{n.views!.toLocaleString("en-IN")}</dd></div><div><dt>Clicks to the Events Portal, last 7 days</dt><dd>{n.clicks!.toLocaleString("en-IN")}</dd></div></dl>
    {ed && <section className="card"><h2>Getting {ed.name} ready</h2>{can(user.role, "overview") && <p>Nothing about {ed.year} is filled in for you. Save what is not confirmed as a draft, and publish it when it is.</p>}<ul className="checklist">{steps.map((s) => <li key={s.title} data-done={s.done}>{s.done ? <Check size={20} aria-label="Done" /> : <Circle size={20} aria-label="To do" />}<div><b>{s.title}</b><span>{s.note}</span></div>{canView(user.role, s.area) ? <Link className="b" href={s.href}>Open</Link> : <span className="quiet">Not part of your role</span>}</li>)}</ul></section>}</>;
}
