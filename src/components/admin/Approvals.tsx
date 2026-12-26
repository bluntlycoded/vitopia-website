import { Pic } from "@/components/shared/Pic";
import { approveRequest, withdrawRequest } from "@/app/admin/actions";
import { about, type Request } from "@/lib/admin/approvals";
import { ROLE_LABELS, asksFirst, type Role } from "@/lib/auth/permissions";
import type { AppUser } from "@/lib/auth/session";
import { formatIst } from "@/lib/time";
import { ActionButton } from "./Chrome";
import { Decline } from "./Decline";

const when = (t: string) => formatIst(new Date(t).toISOString(), "dateTime");
export function RequestCard({ r, boss, as: H = "h2" }: { r: Request; boss: boolean; as?: "h2" | "h3" }) {
  return <li className="card request"><H>{r.title}</H><p className="quiet">{boss && `${r.asker}, ${ROLE_LABELS[r.asker_role as Role] ?? r.asker_role}, `}{when(r.asked_at)}</p>
    {r.changes.length > 0 && <dl>{r.changes.map((c, i) => <div key={i}><dt>{c.label}</dt><dd>{c.from !== undefined && <><span className="sr-only">Now: </span><del>{c.from}</del><span className="sr-only">Would become: </span></>}<ins>{c.to}</ins>{c.image && <Pic src={c.image} alt="" width={160} height={110} sizes="160px" />}</dd></div>)}</dl>}
    <div className="row">{boss ? <><ActionButton className="main" run={approveRequest.bind(null, r.id)}>Approve</ActionButton><Decline id={r.id} title={r.title} /></> : <ActionButton run={withdrawRequest.bind(null, r.id)}>Take back</ActionButton>}</div></li>;
}
const DONE = { approved: "Approved", declined: "Declined", withdrawn: "Taken back", waiting: "Waiting" };
export const Settled = ({ r, boss }: { r: Request; boss: boolean }) => <li><span><b>{r.title}</b>{boss && <span className="quiet"> asked by {r.asker}</span>}{r.note && <><br />Reason: {r.note}</>}</span><span><span className={`badge ${r.status === "approved" ? "published" : r.status === "declined" ? "draft" : ""}`}>{DONE[r.status]}</span> <span className="quiet">{r.status !== "withdrawn" && r.settler && `by ${r.settler}, `}{when(r.settled_at ?? r.asked_at)}</span></span></li>;

/** On the page of the thing itself: what is waiting there, and what was declined in the last week. */
export async function Pending({ user, targets }: { user: AppUser; targets: string[] }) {
  if (user.role === "viewer") return null;
  const rows = await about(user.id, targets), mine = asksFirst(user.role), waiting = rows.filter((r) => r.status === "waiting"), no = mine ? rows.filter((r) => r.status === "declined") : [];
  return <>{waiting.length > 0 && <section className="pending" aria-label="Waiting for approval"><h2>{mine ? "Waiting for a Super Admin" : "Waiting for your approval"}</h2><ul>{waiting.map((r) => <RequestCard key={r.id} r={r} boss={!mine} as="h3" />)}</ul></section>}{no.map((r) => <p key={r.id} className="note bad">Declined: {r.title}.{r.note && ` Reason: ${r.note}`}</p>)}</>;
}
