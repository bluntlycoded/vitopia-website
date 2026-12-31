import Link from "@/components/shared/Link";
import { DailyBars } from "@/components/admin/Bars";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { asUser } from "@/lib/database/client";
import { formatIst } from "@/lib/time";
import { SQL } from "@/lib/database/query";
export const metadata = { title: "Analytics" };
const Rank = ({ title, rows, unit }: { title: string; rows: { k: string; n: number }[]; unit: string }) => <section className="card"><h2>{title}</h2>{rows.length ? <table className="rank"><thead><tr><th scope="col">{title}</th><th scope="col">{unit}</th></tr></thead><tbody>{rows.map((r) => <tr key={r.k}><td><span style={{ width: `${(r.n / rows[0]!.n) * 100}%` }} aria-hidden />{r.k}</td><td>{r.n.toLocaleString("en-IN")}</td></tr>)}</tbody></table> : <p>No data in this period.</p>}</section>;
export default async function Page({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const user = await pageUser("analytics"); if (!user) return <Denied />;
  const asked = Number((await searchParams).days), days = [7, 28, 90].includes(asked) ? asked : 28;
  const series = SQL`generate_series((now() at time zone 'Asia/Kolkata')::date - ($1::int - 1), (now() at time zone 'Asia/Kolkata')::date, interval '1 day') g(d)`;
  const since = SQL`c.created_at >= (((now() at time zone 'Asia/Kolkata')::date - ($1::int - 1))::timestamp at time zone 'Asia/Kolkata')`;
  const d = await asUser(user.id, async (sql) => ({
    views: await sql<{ day: string; n: number }>(SQL`select to_char(g.d, 'YYYY-MM-DD') as day, coalesce((select sum(views) from public.page_views where day = g.d::date), 0)::int as n from ${series} order by 1`, [days]),
    clicks: await sql<{ day: string; n: number }>(SQL`select to_char(g.d, 'YYYY-MM-DD') as day, (select count(*) from public.registration_clicks c where (c.created_at at time zone 'Asia/Kolkata')::date = g.d::date)::int as n from ${series} order by 1`, [days]),
    pages: await sql<{ k: string; n: number }>(SQL`select path as k, sum(views)::int as n from public.page_views where day > (now() at time zone 'Asia/Kolkata')::date - $1::int group by 1 order by 2 desc limit 12`, [days]),
    events: await sql<{ k: string; n: number }>(SQL`select coalesce(e.title, 'General registration link') as k, count(*)::int as n from public.registration_clicks c left join public.events e on e.id = c.event_id where ${since} group by 1 order by 2 desc limit 12`, [days]),
    devices: await sql<{ k: string; n: number }>(SQL`select device as k, count(*)::int as n from public.registration_clicks c where ${since} group by 1 order by 2 desc`, [days]),
    themes: await sql<{ k: string; n: number }>(SQL`select theme_slug as k, sum(views)::int as n from public.page_views where day > (now() at time zone 'Asia/Kolkata')::date - $1::int group by 1 order by 2 desc`, [days]) }));
  const tag = (r: { day: string; n: number }[]) => r.map((x) => ({ ...x, label: formatIst(x.day + "T06:30:00Z", "day") }));
  const total = (r: { n: number }[]) => r.reduce((a, b) => a + b.n, 0).toLocaleString("en-IN");
  return <><Head title="Analytics" action={[7, 28, 90].map((n) => <Link key={n} className={`b ${n === days ? "main" : ""}`} aria-current={n === days ? "true" : undefined} href={`?days=${n}`}>{n} days</Link>)}><p>Counted on this site without cookies. No personal details are stored.</p></Head>
    <section className="card"><h2>Page views: {total(d.views)}</h2><DailyBars data={tag(d.views)} unit="Page views" /></section>
    <section className="card"><h2>Clicks to the Events Portal: {total(d.clicks)}</h2><p>A click means someone left for the portal. It does not mean they registered. The portal has the real registration numbers.</p><DailyBars data={tag(d.clicks)} unit="Outbound clicks" /></section>
    <div className="cols"><Rank title="Pages" unit="Views" rows={d.pages} /><Rank title="Portal clicks by event" unit="Clicks" rows={d.events} /><Rank title="Portal clicks by device" unit="Clicks" rows={d.devices} /><Rank title="Views by theme" unit="Views" rows={d.themes} /></div></>;
}
