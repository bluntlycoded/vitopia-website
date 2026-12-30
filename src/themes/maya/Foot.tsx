import { Copyright, UniversityLogo, VitopiaLogo } from "@/components/shared/bits";
import { SiteLink } from "@/components/shared/SiteContext";
import type { Site } from "@/lib/content/site";
import { menus } from "@/lib/navigation";
import { Socials } from "../rangverse";
import { Fold } from "./Fold";
import { HomeLink } from "./HomeLink";
import { SOCIAL_ICONS } from "./SocialIcons";

/** Sound bars standing around a ring, like a song seen from above; data-spin lets scroll turn it. */
const BARS = Array.from({ length: 72 }, (_, i) => 12 + Math.round(20 * Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.26))));
export const BeatRing = ({ className = "", spin = 60 }: { className?: string; spin?: number }) => <svg viewBox="-200 -200 400 400" className={`my-ring ${className}`} aria-hidden focusable="false" data-spin={spin}>
  <circle r="112" /><circle r="146" /><circle r="196" strokeDasharray="1.5 7" strokeWidth="3" />{BARS.map((h, i) => <path key={i} d={`M0 -${152}V-${152 + h}`} strokeWidth="4" strokeLinecap="round" transform={`rotate(${i * 5})`} />)}</svg>;

/** The foot of every page, the home page included (src/themes/vx/Home.tsx). */
export const Foot = ({ site }: { site: Site }) => <footer className="my-foot"><BeatRing spin={30} /><div className="my-foot-in"><div className="my-foot-brand"><HomeLink label="VITopia home" className="foot-home"><VitopiaLogo /></HomeLink><UniversityLogo site={site} /><p>Amaravati, Andhra Pradesh, India</p></div>{menus(site.hiddenPages).more.map((g) => <Fold key={g.title} title={g.title}>{g.items.map((n) => <SiteLink key={n.href} href={n.href}>{n.label}</SiteLink>)}</Fold>)}<Socials site={site} icons={SOCIAL_ICONS} /><Copyright site={site} /></div></footer>;
