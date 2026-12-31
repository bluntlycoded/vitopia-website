import "server-only";
import { asUser, type Sql } from "@/lib/database/client";
import { SQL } from "@/lib/database/query";
import { can, ROLE_LABELS, seesLive, type Role } from "@/lib/auth/permissions";
import { siteStateNow } from "@/lib/content/site";
import { formatIst } from "@/lib/time";
import { capital, KIND, type Kind } from "@/lib/vote/kinds";
import { turnsSchema, type Turns } from "@/lib/vote/turns";

/**
 * The live tracker (/vitapadmins/live, and the phone app that opens on it). Each part is there only for the roles that may open its page on the
 * dashboard, and for a viewer (seesLive), and every number is asked for in that person's own name, so the database refuses what is not theirs as well. Totals only: nothing in here says who voted, entered or visited.
 */
export interface LiveVote { kind: Kind; name: string; round: string; open: boolean; when: string; turn: string | null; /** Null when a Super Admin has not shared the results with this role. */ counts: { voters: number; students: number; staff: number; last: string | null; /** One against one: the tracker shows votes (top), the voters who kept a design to the end, and not points. */ duel: boolean; rows: { id: string; number: number; title: string; url: string | null; points: number; top: number }[] } | null }
export interface Live {
  at: string; role: string; site: { open: boolean } | null; votes: LiveVote[];
  visits: { today: number; yesterday: number; week: { day: string; label: string; n: number }[]; pages: { k: string; n: number }[] } | null;
  clicks: { today: number; week: number } | null;
  entries: { open: boolean; confirmed: number | null; waiting: number | null; total: number; rows: { k: string; n: number }[] } | null;
  requests: { waiting: number; own: boolean } | null;
  radio: { live: number; last: string | null; title: string | null } | null;
  server: { lines: number; most: number; signIns: number; refused: number } | null;
}

const iso = (d: string | Date | null) => (d ? new Date(d).toISOString() : null), at = (d: string | null, now: number) => { const x = iso(d)!; return Math.abs(Date.parse(x) - now) < 12 * 3_600_000 && formatIst(x, "day") === formatIst(new Date(now).toISOString(), "day") ? formatIst(x, "time") : `${formatIst(x, "dayMonth")}, ${formatIst(x, "time")}`; };
const names = (batches: (number | null)[]) => batches.map((b) => (b === null ? "other batches" : `batch ${b}`)).join(" and ");
/** Whose turn it is to vote, and whose is next. Null when every student may vote at any time. */
export function turnLine(turns: Turns | null, now: number): string | null {
  if (!turns?.on || !turns.turns.length) return null;
  const on = turns.turns.filter((t) => Date.parse(t.opens) <= now && (!t.closes || Date.parse(t.closes) > now)), later = turns.turns.filter((t) => Date.parse(t.opens) > now).sort((a, b) => Date.parse(a.opens) - Date.parse(b.opens));
  if (on.length) return `${capital(names(on.map((t) => t.batch)))} voting now${on[0]!.closes ? `, until ${at(on[0]!.closes, now)}` : ""}`;
  return later.length ? `Next: ${names(later.filter((t) => t.opens === later[0]!.opens).map((t) => t.batch))}, from ${at(later[0]!.opens, now)}` : "Every batch has had its time";
}
interface Poll { id: string; kind: Kind; title: string; is_open: boolean; opens_at: string | null; closes_at: string | null; duel: boolean; sees: boolean }
function whenLine(p: Poll, now: number): { open: boolean; when: string } {
  if (!p.is_open) return { open: false, when: "Voting is closed" };
  if (p.closes_at && Date.parse(iso(p.closes_at)!) <= now) return { open: false, when: `Voting closed ${at(p.closes_at, now)}` };
  if (p.opens_at && Date.parse(iso(p.opens_at)!) > now) return { open: false, when: `Voting opens ${at(p.opens_at, now)}` };
  return { open: true, when: p.closes_at ? `Voting is open until ${at(p.closes_at, now)}` : "Voting is open" };
}
async function votes(sql: Sql, now: number): Promise<LiveVote[]> {
  // a role that may not read the rounds gets none of them, and the numbers are behind the "Who can see the results" setting of each vote
  const polls = await sql<Poll>(SQL`select id, kind, title, is_open, opens_at, closes_at, duel, app.can_see_shirt_counts(id) as sees from public.shirt_polls where is_current order by kind desc`);
  if (!polls.length) return [];
  const turns = turnsSchema.safeParse((await sql<{ value: unknown }>(SQL`select value from public.site_settings where key = 'vote_turns'`))[0]?.value).data ?? null, out: LiveVote[] = [];
  for (const p of polls) {
    const w = whenLine(p, now), one = { kind: p.kind, name: capital(KIND[p.kind].many), round: p.title, ...w, turn: w.open ? turnLine(turns, now) : null };
    if (!p.sees) { out.push({ ...one, counts: null }); continue; }
    const t = (await sql<{ voters: number; staff: number; last_vote: string | null }>(SQL`select voters, staff, last_vote from app.shirt_turnout($1)`, [p.id]))[0]!;
    const rows = await sql<{ id: string; number: number; title: string; url: string | null; points: number; top: number }>(SQL`select t.design_id as id, t.number, d.title, m.url, t.points, t.firsts as top from app.shirt_tally($1) t left join public.shirt_designs d on d.id = t.design_id left join public.media m on m.id = d.front_id order by case when $2 then t.firsts else t.points end desc, t.points desc, t.firsts desc, t.number`, [p.id, p.duel]);
    out.push({ ...one, counts: { voters: t.voters, staff: t.staff, students: t.voters - t.staff, last: iso(t.last_vote), duel: p.duel, rows } });
  }
  return out;
}
const TODAY = SQL`(now() at time zone 'Asia/Kolkata')::date`, sum = (r: { n: number }[]) => r.reduce((a, b) => a + b.n, 0);

export async function liveFor(user: { id: string; role: Role }): Promise<Live> {
  const now = Date.now(), { id, role } = user, boss = role === "super_admin", sees = (a: Parameters<typeof seesLive>[1]) => seesLive(role, a);
  const [state, all] = await Promise.all([sees("overview") ? siteStateNow() : null, asUser(id, async (sql) => {
    const week = sees("analytics") ? await sql<{ day: string; n: number }>(SQL`select to_char(g.d, 'YYYY-MM-DD') as day, coalesce((select sum(views) from public.page_views where day = g.d::date), 0)::int as n from generate_series(${TODAY} - 6, ${TODAY}, interval '1 day') g(d) order by 1`) : null;
    const entries = can(role, "entries") ? await sql<{ k: string; confirmed: number; waiting: number }>(SQL`select e.title as k, count(*) filter (where s.status = 'confirmed')::int as confirmed, count(*) filter (where s.status = 'submitted')::int as waiting from public.sport_entries s join public.events e on e.id = s.event_id where s.status in ('submitted','confirmed') group by 1`) : null;
    const totals = !entries && sees("registration") ? await sql<{ k: string; n: number }>(SQL`select e.title as k, x.n from app.sports_numbers() x join public.events e on e.id = x.id order by x.n desc, 1`) : null;
    const radio = sees("radio") ? (await sql<{ live: number; last: string | null; title: string | null }>(SQL`select count(*)::int as live, max(published_at) as last, (select title from public.radio_updates where status = 'published' order by published_at desc limit 1) as title from public.radio_updates where status = 'published'`))[0]! : null;
    return {
      votes: await votes(sql, now), radio: radio && { ...radio, last: iso(radio.last) },
      visits: week && { today: week.at(-1)!.n, yesterday: week.at(-2)!.n, week: week.map((d) => ({ ...d, label: formatIst(`${d.day}T06:30:00Z`, "day") })), pages: await sql<{ k: string; n: number }>(SQL`select path as k, sum(views)::int as n from public.page_views where day = ${TODAY} group by 1 order by 2 desc, 1 limit 5`) },
      clicks: week && (await sql<{ today: number; week: number }>(SQL`select count(*) filter (where (created_at at time zone 'Asia/Kolkata')::date = ${TODAY})::int as today, count(*)::int as week from public.registration_clicks where created_at > now() - interval '7 days'`))[0]!,
      entries: entries || totals ? { open: (await sql<{ is_open: boolean }>(SQL`select is_open from public.sports_registration`))[0]?.is_open ?? false,
        ...(entries ? { confirmed: entries.reduce((a, e) => a + e.confirmed, 0), waiting: entries.reduce((a, e) => a + e.waiting, 0), total: entries.reduce((a, e) => a + e.confirmed + e.waiting, 0), rows: entries.map((e) => ({ k: e.k, n: e.confirmed + e.waiting })).sort((a, b) => b.n - a.n) } : { confirmed: null, waiting: null, total: sum(totals!), rows: totals! }) } : null,
      requests: sees("approvals") ? { waiting: (await sql<{ n: number }>(SQL`select count(*)::int as n from public.approvals where status = 'waiting'`))[0]!.n, own: !boss } : null,
      server: boss ? { ...(await sql<{ lines: number; most: number }>(SQL`select coalesce(sum(numbackends), 0)::int as lines, current_setting('max_connections')::int as most from pg_catalog.pg_stat_database`))[0]!, ...(await sql<{ signIns: number; refused: number }>(SQL`select count(*) filter (where outcome = 'in')::int as "signIns", count(*) filter (where outcome <> 'in')::int as refused from public.sign_ins where at > now() - interval '24 hours'`))[0]! } : null };
  })]);
  return { at: new Date(now).toISOString(), role: ROLE_LABELS[role], site: state && { open: !state.closed }, ...all };
}
