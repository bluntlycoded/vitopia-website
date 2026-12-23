import { renderSVG } from "uqr";
import type { EntryStatus, IdStatus, MyEntry } from "@/lib/sports/data";
import { formatIst } from "@/lib/time";
import { RemovePlayer, TeamTools, Withdraw } from "./entries";
export const ID_LABEL: Record<IdStatus, string> = { not_checked: "ID not checked", checked: "ID checked", rejected: "ID does not match" };
const STATUS: Record<EntryStatus, string> = { forming: "Team not sent yet", submitted: "With the coordinator", confirmed: "Confirmed", rejected: "Not accepted", cancelled: "Cancelled", withdrawn: "Withdrawn" };

function Ticket({ t, e }: { t: NonNullable<MyEntry["ticket"]>; e: MyEntry }) {
  return <div className="sf-ticket" data-used={t.status === "used"}><div className="sf-qr" role="img" aria-label={`QR ticket for ${e.sport}`} dangerouslySetInnerHTML={{ __html: renderSVG(`VITOPIA:${t.code}`, { ecc: "M", border: 3 }) }} />
    <div><h4>Your ticket</h4><p>{t.status === "used" && t.used_at ? `Used on ${formatIst(t.used_at, "dateTime")}` : "Show this at the venue. It works once and is only for you, so do not share it."}</p><p>If the camera cannot read it, give this code:<br /><b className="sf-mono">{t.code}</b></p></div></div>;
}
export function Entry({ e }: { e: MyEntry }) {
  const forming = e.status === "forming";
  return <li className="sf-entry" data-status={e.status}>
    <header><div><h3>{e.name || e.sport}</h3><p>{e.name ? `${e.sport}, ${e.campus}` : e.campus}</p></div><span className="sf-badge" data-status={e.status}>{STATUS[e.status]}</span></header>
    {e.note && <p className="sf-note"><b>From the coordinator:</b> {e.note}</p>}
    {e.ticket && <Ticket t={e.ticket} e={e} />}
    {e.name && <ul className="sf-players" aria-label="Players">{e.players.map((p) => <li key={p.id}><span>{p.name}{p.captain && " (captain)"}</span><small>{p.state === "invited" ? "Invited" : ID_LABEL[p.id_status]}</small>{forming && e.captain && !p.captain && <RemovePlayer e={e} p={p} />}</li>)}</ul>}
    {forming && <TeamTools e={e} />}
    {e.status === "submitted" && <p>{e.players.some((p) => p.id_status !== "checked") ? "The coordinator checks each player’s college ID, then confirms. Your QR ticket appears here after that." : "Your QR ticket appears here once the coordinator confirms."}</p>}
    {e.captain && (forming || e.status === "submitted") && <Withdraw e={e} />}
  </li>;
}
