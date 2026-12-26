import { Countdown } from "@/components/shared/Countdown";
import { Figure, type FigureName } from "@/components/shared/Figures";
import { SiteLink } from "@/components/shared/SiteContext";
import { Photo, editionDates, tentativeDates } from "@/components/shared/bits";
import { mediaOf, type Site } from "@/lib/content/site";
import type { Artist } from "@/types/content";
import { GuestGuess } from "./GuestGuess";

const figure = (role: string): FigureName => /comed/i.test(role) ? "comic" : /band/i.test(role) ? "guitarist" : /dan|perform/i.test(role) ? "dancer" : "singer";
/** Under the walk to the light: a guess of one's own, everyone who stood there before, and the clock. All of it is from the dashboard. */
export function GuestMore({ site, open }: { site: Site; open: boolean }) {
  const { current } = site, dates = editionDates(site) ?? tentativeDates(current) ?? "";
  const years = site.homepage.showEditions ? site.editions.filter((e) => current && e.year < current.year).sort((a, b) => b.year - a.year).map((e) => ({ e, acts: site.artists.filter((a) => a.edition_id === e.id && a.is_revealed) })).filter((y) => y.acts.length) : [];
  const card = (a: Artist) => { const img = mediaOf(site, a.image_id); return <li key={a.id}><span className="gp-pic">{img ? <Photo media={img} sizes="260px" /> : <Figure name={figure(a.role)} />}</span><b>{a.name}</b><span>{a.role}</span></li>; };
  return <div className="page gx">
    {open && <GuestGuess edition={current?.name ?? "VITopia"} dates={dates} />}
    {years.length > 0 && <section className="gp" aria-labelledby="gp-title"><header><h2 id="gp-title">They stood here before</h2><p>The guests who took the VITopia stage in past years.</p></header>
      {years.map(({ e, acts }) => { const top = acts.filter((a) => a.is_headliner), rest = acts.filter((a) => !a.is_headliner); return <article key={e.id}><h3><SiteLink href={`/editions/${e.slug}`}>{e.year}</SiteLink></h3><div><ul>{(top.length ? top : rest).map(card)}</ul>{top.length > 0 && rest.length > 0 && <p>With {rest.map((a) => a.name).join(", ")}</p>}</div></article>; })}
      <SiteLink className="btn btn-quiet" href="/artists">All artists by year</SiteLink></section>}
    {current?.starts_at && site.homepage.showCountdown && (current.dates_confirmed || current.dates_tentative) && <section className="gc my-when" aria-labelledby="gc-title"><h2 id="gc-title">{current.name} opens in</h2><Countdown to={current.starts_at} label={current.name} /><p>{dates}, VIT-AP campus, Amaravati</p><div className="actions"><SiteLink className="btn" href="/registration">Register</SiteLink><SiteLink className="btn btn-quiet" href="/pro-shows">Pro shows</SiteLink></div></section>}
  </div>;
}
