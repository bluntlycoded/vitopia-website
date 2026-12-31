import { at } from "@/lib/portal";
import Link from "@/components/shared/Link";
import { notFound } from "next/navigation";
import { reissueTicket } from "@/app/admin/actions";
import { ActionButton } from "@/components/admin/Chrome";
import { Pending } from "@/components/admin/Approvals";
import { EntryBadge } from "@/components/admin/entry";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { Decide, IdCheck } from "@/components/admin/Sports";
import { ID_LABEL } from "@/components/sports/Entry";
import { asUser } from "@/lib/database/client";
import type { IdStatus } from "@/lib/sports/data";
import { formatIst } from "@/lib/time";
import { SQL } from "@/lib/database/query";
export const metadata = { title: "Entry" };
const GENDER: Record<string, string> = { male: "Man", female: "Woman", other: "Transgender or other" };
interface P { id: string; full_name: string; phone: string; date_of_birth: string; gender: string; college_number: string; id_status: IdStatus; id_note: string; digilocker_at: string | null; guardian_name: string; guardian_phone: string; captain: boolean; ticket: string | null; ticket_status: string | null; used_at: string | null }
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await pageUser("entries"); if (!user) return <Denied />;
  const { id } = await params; if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { entry, players } = await asUser(user.id, async (sql) => ({
    entry: (await sql<{ name: string; status: string; note: string; payment_ref: string; submitted_at: string | null; sport: string; fee: string; campus: string }>(SQL`select x.name, x.status, x.note, x.payment_ref, x.submitted_at, e.title as sport, e.fee_label as fee, c.name as campus from public.sport_entries x join public.events e on e.id = x.event_id left join public.campuses c on c.id = x.campus_id where x.id = $1`, [id]))[0],
    players: await sql<P>(SQL`select m.user_id as id, m.full_name, m.phone, to_char(m.date_of_birth, 'DD Mon YYYY') as date_of_birth, m.gender, m.college_number, m.id_status, m.id_note, m.digilocker_at, m.guardian_name, m.guardian_phone, m.user_id = x.captain_id as captain, t.id as ticket, t.status as ticket_status, t.used_at
      from public.sport_entry_members p join public.sport_entries x on x.id = p.entry_id join public.sport_members m on m.user_id = p.member_id left join public.sport_tickets t on t.entry_id = p.entry_id and t.member_id = p.member_id and t.status <> 'cancelled' where p.entry_id = $1 order by captain desc, m.full_name`, [id]) }));
  if (!entry) notFound();
  const live = ["submitted", "confirmed"].includes(entry.status), ready = players.length > 0 && players.every((p) => p.id_status === "checked"), left = players.filter((p) => p.id_status !== "checked").length;
  return <><p className="crumbs"><Link href={at("/staff")}>Entries</Link></p>
    <Head title={entry.name || players[0]?.full_name || "Entry"} action={<Decide id={id} status={entry.status} team={!!entry.name} ready={ready} />}><p>{entry.sport}, {entry.campus} <EntryBadge status={entry.status} /></p></Head>
    <Pending user={user} targets={[`sport_entries:${id}`, ...players.flatMap((p) => [`sport_members:${p.id}`, `sport_tickets:${p.ticket}`])]} />
    <section className="card"><dl className="defs"><div><dt>Sent</dt><dd>{entry.submitted_at ? formatIst(entry.submitted_at, "dateTime") : "Not sent"}</dd></div><div><dt>Fee</dt><dd>{entry.fee || "None listed"}</dd></div><div><dt>Payment reference</dt><dd>{entry.payment_ref || "None given"}. Check it on events.vitap.ac.in</dd></div>{entry.note && <div><dt>Reason given</dt><dd>{entry.note}</dd></div>}</dl>{entry.status === "submitted" && left > 0 && <p className="note">Check {left} more {left === 1 ? "ID" : "IDs"} before you can confirm this entry.</p>}</section>
    {players.length ? <ul className="players">{players.map((p) => <li className="card" key={p.id}><div className="row between"><h2>{p.full_name}{p.captain && entry.name && ", captain"}</h2><span className={`badge ${p.id_status === "checked" ? "published" : "draft"}`}>{ID_LABEL[p.id_status]}</span></div>
      <dl className="defs"><div><dt>College ID number</dt><dd>{p.college_number}</dd></div><div><dt>Date of birth</dt><dd>{p.date_of_birth}</dd></div><div><dt>Gender</dt><dd>{GENDER[p.gender]}</dd></div><div><dt>Phone</dt><dd><a href={`tel:${p.phone}`}>{p.phone}</a></dd></div><div><dt>DigiLocker</dt><dd>{p.digilocker_at ? "Confirmed name, date of birth and gender" : "Not verified"}</dd></div>{p.guardian_name && <div><dt>Under 18, guardian</dt><dd>{p.guardian_name}, <a href={`tel:${p.guardian_phone}`}>{p.guardian_phone}</a></dd></div>}{p.id_note && <div><dt>What did not match</dt><dd>{p.id_note}</dd></div>}{p.ticket && <div><dt>Ticket</dt><dd>{p.ticket_status === "used" && p.used_at ? `Used ${formatIst(p.used_at, "dateTime")}` : "Ready, not used"}</dd></div>}</dl>
      {live && <div className="row"><IdCheck member={{ id: p.id, name: p.full_name }} status={p.id_status} />{p.ticket && p.ticket_status === "valid" && <ActionButton run={reissueTicket.bind(null, p.ticket)} confirm={{ title: `New ticket for ${p.full_name}?`, body: "Use this if their ticket was shared or lost. The old QR code stops working at once.", yes: "Make a new ticket" }}>Replace ticket</ActionButton>}</div>}</li>)}</ul> : <p className="empty">Player details are only shown while an entry is being checked or is confirmed.</p>}</>;
}
