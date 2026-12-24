import { at } from "@/lib/portal";
import type { Metadata } from "next";
import { Entry, ID_LABEL } from "@/components/sports/Entry";
import { DeleteDetails, EnterSport, Invitation, JoinTeam } from "@/components/sports/entries";
import { DetailsForm, LeaveButton, SignIn } from "@/components/sports/forms";
import { GoogleLink, refused } from "@/components/shared/GoogleLink";
import { googleReady } from "@/lib/auth/google";
import { getUser } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { mySports, sportsRegistration } from "@/lib/sports/data";
import { formatIst } from "@/lib/time";
export const metadata: Metadata = { title: "My registration" };
const DigiLockerButton = () => <a className="btn" href={at("/api/digilocker/start")}>Verify with DigiLocker</a>;
const PLAYER_REFUSED: Record<string, string> = { google: "Google sign-in did not finish. Try again, or get a code by email.", domain: "That Google account cannot be used here. Get a code by email instead.", unknown: "This email address is not approved for registration. Ask the organisers to add it." };
const DIGILOCKER: Record<string, string> = { done: "DigiLocker has confirmed your details.", mismatch: "DigiLocker’s details do not match yours, or that DigiLocker account is already used. Correct your details, or ask a coordinator.", failed: "DigiLocker did not confirm your details. Try again, or show your ID to a coordinator." };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams, side = q.side === "men" || q.side === "women" ? q.side : undefined;
  const reg = await sportsRegistration(), user = await getUser();
  const why = refused(q.error, PLAYER_REFUSED);
  if (!user) return <div className="page"><header className="pt-title"><h1>My registration</h1></header><section className="sheet"><h2>Sign in</h2><p>Players from any university can register. There is no password to remember.</p>{why && <p className="sf-note" role="alert">{why}</p>}{googleReady("player") && <><GoogleLink className="btn btn-quiet sf-google" href={at("/google")}>Continue with Google</GoogleLink><p>Use Gmail, or the Google account from your university. We only receive your email address.</p><h3>Or get a code by email</h3></>}<SignIn /></section></div>;
  const { member, entries } = await mySports(user.id);
  const invites = entries.filter((e) => e.state === "invited"), mine = entries.filter((e) => e.state === "joined");
  const busy = new Set(mine.filter((e) => ["forming", "submitted", "confirmed"].includes(e.status)).map((e) => e.event_id));
  const said = typeof q.digilocker === "string" ? DIGILOCKER[q.digilocker] : undefined;
  return <div className="page"><header className="pt-title"><h1>{member ? member.full_name : "My registration"}</h1>{member && <p>{member.campus}, {member.side === "men" ? "men’s" : "women’s"} events</p>}</header>
    <p className="sf-who">Signed in as {user.email} <LeaveButton /></p>
    {said && <p className="sf-note" role="status">{said}</p>}
    {!member ? <section className="sheet"><h2>Your details</h2>{reg.open ? <DetailsForm member={null} campuses={reg.campuses} side={side} /> : <p>Sports registration is not open right now.</p>}</section> : <>
      {member.id_status !== "checked" && <section className="sheet" data-id={member.id_status}><h2>{ID_LABEL[member.id_status]}</h2>
        {member.id_status === "rejected" ? <p>The coordinator said: {member.id_note} Correct your details below, and they will check again.</p> : <p>Show your college ID card to the coordinator of your sport. They check it before confirming your entry.</p>}
        {member.digilocker_at ? <p>DigiLocker confirmed your name and date of birth on {formatIst(member.digilocker_at, "date")}.</p> : env.digilocker() ? <><p>Confirm your name, date of birth and gender with DigiLocker first. We do not ask for any document or your Aadhaar number.</p><DigiLockerButton /></> : <p>DigiLocker verification is not available yet.</p>}</section>}
      {invites.length > 0 && <section className="sheet"><h2>Invitations</h2><ul className="sf-list">{invites.map((e) => <Invitation key={e.id} e={e} />)}</ul></section>}
      {mine.length > 0 && <section className="sheet"><h2>My entries</h2><ul className="sf-list">{mine.map((e) => <Entry key={e.id} e={e} />)}</ul></section>}
      {reg.open ? <div className="sf-doors"><section className="sheet"><h2>Enter a sport</h2><EnterSport sports={reg.sports.filter((s) => s.division === member.side && !busy.has(s.id))} /></section><section className="sheet"><h2>Join a team</h2><JoinTeam /></section></div> : <section className="sheet"><h2>New entries are closed</h2><p>Your entries and tickets stay here. Speak to your coordinator if something is wrong.</p></section>}
      <details className="sheet sf-details"><summary>{member.id_status === "checked" ? "My details, ID checked" : "My details"}</summary><DetailsForm key={member.id_status + member.full_name} member={member} campuses={reg.campuses} /><DeleteDetails /></details>
    </>}
  </div>;
}
