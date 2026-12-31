import Link from "@/components/shared/Link";
import type { ReactNode } from "react";
import { clearLog } from "@/app/admin/actions";
import { ActionButton } from "@/components/admin/Chrome";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { headers } from "next/headers";
import { clientIp } from "@/lib/auth/rate-limit";
import { asUser } from "@/lib/database/client";
import { securityEvent } from "@/lib/security-log";
import { formatIst } from "@/lib/time";
import { ROLE_LABELS, type Role } from "@/lib/auth/permissions";
import type { Outcome } from "@/lib/auth/sign-in-log";
import { EMPTY, SQL } from "@/lib/database/query";
export const metadata = { title: "Activity log" };
const VERB: Record<string, string> = { setup_code: "gave a setup code to", clear: "cleared", insert: "added", update: "changed", delete: "deleted", activate: "switched the theme to", restore: "went back to the theme", customise: "published settings for", reset: "reset", restore_config: "restored settings for", approved: "approved", declined: "declined", open: "opened", close: "closed", merge: "merged", set_sports: "gave out sports:", id_checked: "checked the ID of", id_rejected: "did not accept the ID of", entry_confirmed: "confirmed", entry_rejected: "rejected", entry_returned: "sent back", entry_cancelled: "cancelled", ticket_reissued: "replaced the ticket of", ticket_used: "scanned the ticket of", ticket_undone: "undid the check-in of", set_current: "made current", set_access: "changed access:", reset_second_step: "reset the authenticator app of", first_password: "gave a first password to", password: "changed" };
const PER = 50, UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const Clear = ({ which, what }: { which: "changes" | "sign-ins"; what: string }) => <ActionButton className="danger" run={clearLog.bind(null, which)} confirm={{ title: `Clear every ${what}?`, body: "The whole list is emptied, not only this page of it, and cannot be brought back here. The permanent record keeps its own copy, without the names of voters and players.", yes: "Clear log" }}>Clear log</ActionButton>;
const OUTCOME: Record<Outcome, [string, string]> = { in: ["Signed in", "published"], no_access: ["Right password, but no role", "draft"], wrong: ["Wrong details", "refused"], blocked: ["Stopped after too many tries", "refused"], refused: ["Not let in", "refused"] };
/** The copy nobody can clear (app.audit_trail). A line that was changed or removed by hand in the database shows here. */
async function Permanent({ userId }: { userId: string }) {
  const [t] = await asUser(userId, (sql) => sql<{ entries: string; broken: string | null; last_hash: string | null }>(SQL`select entries::text, broken::text, last_hash from app.audit_check()`));
  if (!t) return null;
  if (t.broken) securityEvent("permanent_record_broken", { detail: `line ${t.broken}` });
  return <p className={`note ${t.broken ? "bad" : ""}`} data-testid="permanent-record">{t.broken ? <>The permanent record does not fit together at entry {t.broken}. Someone changed it directly in the database. See INCIDENT_RESPONSE_PLAN.md.</> : <>Permanent record: {Number(t.entries).toLocaleString("en-IN")} entries, complete. {t.last_hash && <>Its seal is <code>{t.last_hash.slice(0, 12)}</code>.</>}</>}</p>;
}
async function SignIns({ userId, page, failed, tabs }: { userId: string; page: number; failed: boolean; tabs: ReactNode }) {
  const rows = await asUser(userId, (sql) => sql<{ id: string; at: string; door: string; how: string; outcome: Outcome; who: string; name: string | null; role: Role | null }>(SQL`select s.id::text, s.at, s.door, s.how, s.outcome, s.who, p.display_name as name, r.slug as role from public.sign_ins s left join public.profiles p on p.id = s.user_id left join public.roles r on r.id = p.role_id ${failed ? SQL`where s.outcome <> 'in'` : EMPTY} order by s.at desc, s.id desc limit $1 offset $2`, [PER + 1, (page - 1) * PER]));
  const seen = process.env.SHOW_ADDRESS === "1" ? `${clientIp(await headers())} (list of ${(await headers()).get("x-forwarded-for")?.split(",").length ?? 0})` : null; // only while a new host is being set up: AMPLIFY.md
  const to = (p: number) => `?show=sign-ins${failed ? "&only=failed" : ""}&page=${p}`;
  return <><Head title="Activity log"><p>Everyone who signed in to the dashboard or the sports staff pages, and everyone who tried. Passwords are never recorded. Entries are kept for 180 days.</p></Head>{tabs}<Permanent userId={userId} />{seen && <p className="note" data-testid="own-address">Your internet address, as this website sees it: <code>{seen}</code></p>}
    <div className="row"><Link className="b" href={failed ? "?show=sign-ins" : "?show=sign-ins&only=failed"}>{failed ? "Show every sign-in" : "Show only failed tries"}</Link>{(rows.length > 0 || failed) && <Clear which="sign-ins" what="sign-in" />}</div>
    {rows.length ? <div className="scroll signins" tabIndex={0} role="region" aria-label="Sign-ins"><table><thead><tr><th scope="col">Person</th><th scope="col">Result</th><th scope="col">Where</th><th scope="col">When (IST)</th></tr></thead><tbody>{rows.slice(0, PER).map((r) => <tr key={r.id}><td><b>{r.who || "Not an email address or a known username"}</b>{r.name ? <><br /><span className="quiet">{r.name}, {r.role ? ROLE_LABELS[r.role] : "no role"}</span></> : r.who && <><br /><span className="quiet">Nobody with an account here</span></>}</td><td><span className={`badge ${OUTCOME[r.outcome][1]}`}>{r.outcome === "no_access" && r.how === "google" ? "No role" : OUTCOME[r.outcome][0]}</span></td><td>{r.door === "dashboard" ? "Dashboard" : "Sports staff pages"}, {r.how === "google" ? "with Google" : "with a password"}</td><td><time dateTime={new Date(r.at).toISOString()}>{formatIst(new Date(r.at).toISOString(), "dateTime")}</time></td></tr>)}</tbody></table></div> : <p className="empty">{failed ? "No failed tries." : "Nobody has signed in since this log was switched on."}</p>}
    <div className="row">{page > 1 && <Link className="b" href={to(page - 1)}>Newer</Link>}{rows.length > PER && <Link className="b" href={to(page + 1)}>Older</Link>}</div></>;
}
export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string; show?: string; only?: string; by?: string }> }) {
  const user = await pageUser("activity"); if (!user) return <Denied />;
  const q = await searchParams, page = Math.max(1, Math.min(10_000, Math.trunc(Number(q.page)) || 1)), boss = user.role === "super_admin";
  const tabs = boss && <nav className="seg" aria-label="Which log"><Link href="/vitapadmins/activity" aria-current={q.show !== "sign-ins" || undefined}>Changes</Link><Link href="/vitapadmins/activity?show=sign-ins" aria-current={q.show === "sign-ins" || undefined}>Sign-ins</Link></nav>;
  if (boss && q.show === "sign-ins") return <SignIns userId={user.id} page={page} failed={q.only === "failed"} tabs={tabs} />;
  const by = boss && UUID.test(q.by ?? "") ? q.by! : null, to = (p: number) => `?${by ? `by=${by}&` : ""}page=${p}`;
  const [rows, people] = await asUser(user.id, async (sql) => [await sql<{ id: string; actor_email: string; action: string; entity: string; summary: string; created_at: string }>(SQL`select * from public.activity_logs where $3::uuid is null or actor_id = $3 or (entity = 'approvals' and entity_id in (select id from public.approvals where asked_by = $3)) order by created_at desc limit $1 offset $2`, [PER + 1, (page - 1) * PER, by]),
    boss ? await sql<{ id: string; name: string; email: string }>(SQL`select p.id, p.display_name as name, p.email from public.profiles p where p.role_id is not null and (exists (select 1 from public.activity_logs a where a.actor_id = p.id) or exists (select 1 from public.activity_logs a join public.approvals r on r.id = a.entity_id where a.entity = 'approvals' and r.asked_by = p.id)) order by p.email`) : []] as const);
  return <><Head title="Activity log"><p>{user.role === "viewer" ? "Changes made through this dashboard, except those that name a voter or a player." : "Every change made through this dashboard."} {boss ? "Nobody can edit an entry. Only a Super Admin can clear the list." : "Nobody can edit these entries."}</p></Head>{tabs}{boss && <Permanent userId={user.id} />}
    {boss && (rows.length > 0 || by) && <div className="row"><form className="row log-by" action="/vitapadmins/activity"><label htmlFor="by">Changes by</label><select id="by" name="by" key={by} defaultValue={by ?? ""}><option value="">Everyone</option>{people.map((p) => <option key={p.id} value={p.id}>{p.id === user.id ? "You" : p.name || p.email} ({p.email})</option>)}</select><button className="b">Show</button></form><Clear which="changes" what="change" /></div>}
    {rows.length ? <ul className="lines card">{rows.slice(0, PER).map((r) => <li key={r.id}><span><b>{r.actor_email}</b> {VERB[r.action] ?? r.action} {r.summary} <span className="quiet">in {r.entity.replaceAll("_", " ")}</span></span><time dateTime={r.created_at}>{formatIst(r.created_at, "dateTime")}</time></li>)}</ul> : <p className="empty">{by ? "Nothing here by this person." : "Nothing has been changed yet."}</p>}
    <div className="row">{page > 1 && <Link className="b" href={to(page - 1)}>Newer</Link>}{rows.length > PER && <Link className="b" href={to(page + 1)}>Older</Link>}</div></>;
}
