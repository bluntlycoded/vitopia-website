"use client";
import { useState } from "react";
import { answerInvite, enterSport, invitePlayer, joinTeam, leaveTeam, removeDetails, removePlayer, submitTeam, withdrawEntry } from "@/app/(portal)/portal/actions";
import type { MyEntry, OpenSport } from "@/lib/sports/data";
import { Act, ActForm } from "./forms";

const people = (s: OpenSport) => (s.max === 1 ? "solo" : s.min === s.max ? `${s.min} players` : `${s.min} to ${s.max} players`);
const Payment = ({ now }: { now?: string }) => <label className="sf-field">Payment reference<input name="payment" maxLength={80} defaultValue={now} /><small>From events.vitap.ac.in, if this sport has a fee. This website takes no payments</small></label>;

export function EnterSport({ sports }: { sports: OpenSport[] }) {
  const [id, setId] = useState(""), s = sports.find((x) => x.id === id), solo = s?.max === 1;
  if (!sports.length) return <p>No more sports are open to you right now.</p>;
  return <ActForm key={sports.map((x) => x.id).join()} run={enterSport} label={!s || solo ? "Enter this sport" : "Create the team"}>
    <label className="sf-field">Sport<select name="event" required value={id} onChange={(e) => setId(e.target.value)}><option value="">Choose</option>{sports.map((x) => <option key={x.id} value={x.id}>{x.title}, {people(x)}</option>)}</select>{s && (s.fee || s.dates) && <small>{[s.fee && `Fee ${s.fee}`, s.dates].filter(Boolean).join(", ")}</small>}</label>
    {s && !solo && <label className="sf-field">Team name<input name="name" required minLength={3} maxLength={40} /><small>You become the captain. Players from your campus can then join</small></label>}
    {solo && <Payment />}
  </ActForm>;
}
export const JoinTeam = () => <ActForm run={joinTeam} label="Join the team" quiet clear><label className="sf-field">Team code<input name="code" required maxLength={12} autoCapitalize="characters" autoComplete="off" spellCheck={false} /><small>Your captain has it. The team must be from your campus</small></label></ActForm>;
export const DeleteDetails = () => <Act small run={removeDetails} ask={{ title: "Delete your details?", body: "Your name, contact details and past entries are removed for good.", yes: "Delete" }}>Delete my details</Act>;

export function Invitation({ e }: { e: MyEntry }) { return <li className="sf-invite"><p><b>{e.name}</b> invited you to play {e.sport}.</p><div className="actions"><Act run={() => answerInvite(e.id, true)}>Join the team</Act><Act small run={() => answerInvite(e.id, false)}>Decline</Act></div></li>; }

/** What the people in a forming team can do. */
export function TeamTools({ e }: { e: MyEntry }) {
  const joined = e.players.filter((p) => p.state === "joined").length, min = e.min ?? 1, max = e.max ?? 1;
  if (!e.captain) return <Act small run={() => leaveTeam(e.id)} ask={{ title: `Leave ${e.name}?`, body: "You can join again with the team code while there is room.", yes: "Leave" }}>Leave this team</Act>;
  return <>
    <div className="sf-code"><span>Team code</span><b>{e.code}</b><small>Share it with players from your campus</small></div>
    {joined < max && <ActForm run={(f) => invitePlayer(e.id, f)} label="Invite" quiet clear><label className="sf-field">Or invite a registered player by email<input name="email" type="email" required autoComplete="off" /></label></ActForm>}
    {joined >= min ? <ActForm run={(f) => submitTeam(e.id, f)} label="Send to the coordinator"><Payment now={e.payment_ref} /><p>Your team is locked after this. Later changes go through the coordinator.</p></ActForm> : <p>{`You need ${min - joined} more ${min - joined === 1 ? "player" : "players"} before you can send the team.`}</p>}
  </>;
}
export const RemovePlayer = ({ e, p }: { e: MyEntry; p: MyEntry["players"][number] }) => <Act small run={() => removePlayer(e.id, p.id)} ask={{ title: `Remove ${p.name}?`, body: `They will no longer be in ${e.name}.`, yes: "Remove" }}>Remove</Act>;
export const Withdraw = ({ e }: { e: MyEntry }) => <Act small run={() => withdrawEntry(e.id)} ask={{ title: "Withdraw this entry?", body: e.name ? "The whole team is withdrawn and its players are free to join another." : "You can enter again while the sport is open.", yes: "Withdraw" }}>Withdraw</Act>;
