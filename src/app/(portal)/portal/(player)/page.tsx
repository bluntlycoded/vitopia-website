import { at } from "@/lib/portal";
import Link from "@/components/shared/Link";
import { sportsRegistration, squad } from "@/lib/sports/data";
export default async function Page() {
  const { open, sports } = await sportsRegistration();
  return <div className="page"><header className="pt-title"><h1>Sports registration</h1><p>{open ? "Open to every university. Register yourself, team up with your campus, and get your QR ticket." : "Registration is not open right now. If you have already registered, you can still sign in to see your entries and tickets."}</p>{!open && <p><Link className="btn" href={at("/me")}>Sign in</Link></p>}</header>
    {open && <><div className="sf-doors">{(["men", "women"] as const).map((side) => { const list = sports.filter((s) => s.division === side); return <section className="sheet" key={side}><h2>{side === "men" ? "Men’s sports" : "Women’s sports"}</h2>
      {list.length ? <><ul className="sf-sports">{list.map((s) => <li key={s.id}><b>{s.title}</b><span>{squad(s.min, s.max)}</span></li>)}</ul><Link className="btn" href={at(`/me?side=${side}`)}>{side === "men" ? "Register for men’s sports" : "Register for women’s sports"}</Link></> : <p>No sports are open here yet.</p>}</section>; })}</div>
    <section className="sheet"><h2>How it works</h2><ol className="steps"><li><b>Register yourself.</b> Every player does this once, with their own email address.</li><li><b>Enter a sport.</b> For a team sport, one player names the team and becomes captain.</li><li><b>Team up with your campus.</b> The others join with the team code or accept an invitation.</li><li><b>Get confirmed.</b> The coordinator checks each player’s ID, then everyone gets their own QR ticket.</li></ol><p>This portal never takes payments and never asks for your university login.</p></section></>}
  </div>;
}
