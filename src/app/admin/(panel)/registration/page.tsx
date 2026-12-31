import Link from "@/components/shared/Link";
import { Pending } from "@/components/admin/Approvals";
import { RecordForm } from "@/components/admin/RecordForm";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { currentEdition, toForm } from "@/lib/admin/data";
import { REGISTRATION_FIELDS } from "@/lib/admin/resources";
import { emptyValues } from "@/lib/admin/schema";
import { can } from "@/lib/auth/permissions";
import { asUser, type Row } from "@/lib/database/client";
import { SQL } from "@/lib/database/query";
export const metadata = { title: "Registration" };
export default async function Page() {
  const user = await pageUser("registration"); if (!user) return <Denied />;
  const ed = await currentEdition(user.id);
  const [global] = await asUser(user.id, (sql) => sql<Row>(SQL`select * from public.registration_settings where event_id is null`));
  const events = await asUser(user.id, (sql) => sql<{ id: string; title: string; status: string | null; url: string | null; clicks: number }>(SQL`select e.id, e.title, r.status, r.url, (select count(*)::int from public.registration_clicks c where c.event_id = e.id) as clicks from public.events e left join public.registration_settings r on r.event_id = e.id where e.edition_id = $1 order by e.sort, e.title`, [ed?.id ?? null]));
  const label = (s: string | null) => REGISTRATION_FIELDS[0]!.options!.find((o) => o.value === s)?.label ?? "Not set, shows as coming soon";
  return <><Head title="Registration"><p>People register and pay on the VIT-AP Events Portal. This site only sends them there.</p></Head>
    <Pending user={user} targets={["registration_settings:all"]} />
    <section className="card"><h2>Whole festival</h2><p>This is the master switch. While it is not open, no event is open.</p><RecordForm target={{ kind: "registration", eventId: null }} values={global ? toForm(REGISTRATION_FIELDS, global) : emptyValues(REGISTRATION_FIELDS)} view="/registration" /></section>
    <section className="card"><h2>{ed?.name} events</h2>{events.length ? <div className="scroll" tabIndex={0} role="region" aria-label="Event registration"><table><thead><tr><th scope="col">Event</th><th scope="col">Status</th><th scope="col">Portal link</th><th scope="col">Outbound clicks</th></tr></thead><tbody>{events.map((e) => <tr key={e.id}><td><Link href={`/vitapadmins/registration/${e.id}`}>{e.title}</Link></td><td>{label(e.status)}</td><td>{e.url || "Uses the festival link"}</td><td>{e.clicks}</td></tr>)}</tbody></table></div> : can(user.role, "events") ? <p>Add events to {ed?.name} first. Each one then gets its own status and link here. <Link href="/vitapadmins/events/new">Add an event</Link></p> : <p>No events yet.</p>}</section></>;
}
