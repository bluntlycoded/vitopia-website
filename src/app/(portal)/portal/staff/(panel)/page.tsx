import { at } from "@/lib/portal";
import Link from "@/components/shared/Link";
import { ENTRY_STATUS, EntryBadge } from "@/components/admin/entry";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { asUser } from "@/lib/database/client";
import { formatIst } from "@/lib/time";
import { SQL } from "@/lib/database/query";
export const metadata = { title: "Entries" };
const PAGE = 100;
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await pageUser("entries"); if (!user) return <Denied />;
  const q = await searchParams, sport = typeof q.sport === "string" && /^[0-9a-f-]{36}$/.test(q.sport) ? q.sport : null, status = typeof q.status === "string" && q.status in ENTRY_STATUS ? q.status : null;
  const search = typeof q.q === "string" ? q.q.trim().slice(0, 60) : "", page = Math.max(1, Math.min(1000, Number(q.page) || 1));
  // Row-level security limits every row here to the sports this person looks after.
  const { sports, rows } = await asUser(user.id, async (sql) => ({
    sports: await sql<{ id: string; title: string; waiting: number; confirmed: number; tickets: number; used: number }>(SQL`select e.id, e.title,
      (select count(*)::int from public.sport_entries x where x.event_id = e.id and x.status = 'submitted') as waiting, (select count(*)::int from public.sport_entries x where x.event_id = e.id and x.status = 'confirmed') as confirmed,
      (select count(*)::int from public.sport_tickets t join public.sport_entries x on x.id = t.entry_id where x.event_id = e.id and t.status <> 'cancelled') as tickets, (select count(*)::int from public.sport_tickets t join public.sport_entries x on x.id = t.entry_id where x.event_id = e.id and t.status = 'used') as used
      from public.events e where e.edition_id = (select current_edition_id from public.site_state) and exists (select 1 from public.sport_settings s where s.event_id = e.id) and app.coordinates(e.id) order by e.sort, e.title`),
    rows: await sql<{ id: string; name: string; sport: string; campus: string | null; captain: string | null; status: string; submitted_at: string | null; players: number; checked: number }>(SQL`select x.id, x.name, e.title as sport, c.name as campus, m.full_name as captain, x.status, x.submitted_at,
      (select count(*)::int from public.sport_entry_members p where p.entry_id = x.id) as players, (select count(*)::int from public.sport_entry_members p join public.sport_members pm on pm.user_id = p.member_id where p.entry_id = x.id and pm.id_status = 'checked') as checked
      from public.sport_entries x join public.events e on e.id = x.event_id left join public.campuses c on c.id = x.campus_id left join public.sport_members m on m.user_id = x.captain_id
      where ($1::uuid is null or x.event_id = $1) and ($2::text is null or x.status = $2) and ($3 = '' or position(lower($3) in lower(x.name || ' ' || coalesce(m.full_name, '') || ' ' || coalesce(c.name, ''))) > 0)
      order by (x.status = 'submitted') desc, x.submitted_at desc nulls last limit $4 offset $5`, [sport, status, search, PAGE + 1, (page - 1) * PAGE]) }));
  const link = (o: Record<string, string | number | null>) => at("/staff") + `?${new URLSearchParams(Object.entries({ sport, status, q: search, ...o }).filter(([, v]) => v).map(([k, v]) => [k, String(v)]))}`;
  return <><Head title="Entries" action={<Link className="b main" href={at("/staff/scan")}>Scan tickets</Link>}><p>{user.role === "coordinator" ? "Only the sports a Super Admin gave you appear here." : "Every sport this year."}</p></Head>
    {!sports.length ? <p className="empty">{user.role === "coordinator" ? "You have no sports yet. Ask a Super Admin to give you one." : "No sport is set up for registration yet. Start with Portal set-up in the admin dashboard."}</p> : <>
      <div className="scroll" tabIndex={0} role="region" aria-label="Sports"><table><thead><tr><th scope="col">Sport</th><th scope="col">To check</th><th scope="col">Confirmed</th><th scope="col">Checked in</th></tr></thead><tbody>{sports.map((s) => <tr key={s.id}><td><Link href={link({ sport: s.id, page: null })} aria-current={sport === s.id || undefined}>{s.title}</Link></td><td>{s.waiting}</td><td>{s.confirmed}</td><td>{s.used} of {s.tickets}</td></tr>)}</tbody></table></div>
      <form className="tools" action={at("/staff")}><label>Search<input name="q" type="search" defaultValue={search} placeholder="Team, captain or campus" /></label><label>Sport<select name="sport" defaultValue={sport ?? ""}><option value="">All my sports</option>{sports.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select></label><label>Status<select name="status" defaultValue={status ?? ""}><option value="">Any</option>{Object.entries(ENTRY_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label><button className="b">Show</button></form>
      {rows.length ? <div className="scroll" tabIndex={0} role="region" aria-label="Entries"><table><thead><tr><th scope="col">Entry</th><th scope="col">Sport</th><th scope="col">Campus</th><th scope="col">IDs checked</th><th scope="col">Status</th><th scope="col">Sent</th></tr></thead><tbody>{rows.slice(0, PAGE).map((r) => <tr key={r.id}><td><Link href={at(`/staff/entries/${r.id}`)}>{r.name || r.captain || "Player removed"}</Link>{r.name && r.captain && <><br /><span className="quiet">Captain {r.captain}</span></>}</td><td>{r.sport}</td><td>{r.campus}</td><td>{["submitted", "confirmed"].includes(r.status) ? `${r.checked} of ${r.players}` : ""}</td><td><EntryBadge status={r.status} /></td><td>{r.submitted_at && formatIst(r.submitted_at, "dateTime")}</td></tr>)}</tbody></table></div> : <p className="empty">No entries match.</p>}
      {(page > 1 || rows.length > PAGE) && <div className="row">{page > 1 && <Link className="b" href={link({ page: page - 1 })}>Newer</Link>}{rows.length > PAGE && <Link className="b" href={link({ page: page + 1 })}>Older</Link>}</div>}</>}</>;
}
