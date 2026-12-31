import { FALLBACK, file } from "@/lib/files";
import { headers } from "next/headers";
import { PEOPLE, stills } from "./people";
import { createElement, type CSSProperties, type ReactNode } from "react";
import { MerchShelf, MerchTeaser } from "@/components/shared/Merch";
import { SiteLink } from "@/components/shared/SiteContext";
import { mediaOf, type Site } from "@/lib/content/site";
import { themeTokens } from "@/lib/theme/config";
import { LIGHT_MODE, MODE_BOOT } from "@/lib/theme/mode";
import { CampusWalk } from "../maya/CampusWalk";
import { Foot } from "../maya/Foot";
import { AboutScene } from "./AboutScene";
import { Boot, Ours } from "./Boot";
import { PhotoWheel } from "./PhotoWheel";
import { homeData } from "./data";
import M from "./markup.json";
import { levelName, OPEN_LEVELS, SponsorOrbit } from "./SponsorOrbit";
import { PAGES, applyData } from "./server/pages.mjs";
import { hasClass, keepWhole, split } from "./split";
import { Haptics } from "@/themes/maya/Haptics";
import { Press } from "@/themes/maya/Press";
import { LettersRoll } from "@/themes/maya/LettersRoll";


export { isVxHome } from "./when";
const OURS: Record<string, string> = { "/stage": "/culturals", "/vasudaikam": "/culturals", "/campus": "/campus-map", "/passes": "/registration", "/travel": "/transportation" };
// The home page kept in vendor/vitopia-home (built by scripts/build-home.mjs). It runs at /vx-home in a frame over the site
// (Stage.tsx), so the song and the menus stay put from page to page.

/** Says at once that this is the home page, so its painting has the right height before the script arrives. Tells the site around the frame when the opening is on screen (data-vx-opening) and when its 3D sky may start (data-vx-ready: once the film has begun, so that its loading is not seen). It runs as the page arrives. */
const OPENING = `{const r=document.documentElement;r.dataset.view||="home";if(parent!==window)r.classList.add("framed");let d;
document.addEventListener("click",e=>{const b=e.target.closest?.(".skipb");if(b&&!b.onclick){window.__vxSkip=true;b.textContent="Opening\u2026"}});
try{d=parent!==window&&parent.document.documentElement.dataset}catch{}
if(d){const bare=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{delete d.vxCover}));if(r.classList.contains("intro-on"))bare();else delete d.vxCover;let was=false,stage=0,t;const sky=()=>{d.vxReady=""};const s=()=>{const on=r.classList.contains("intro-on");if(on&&!r.classList.contains("intro-out"))d.vxOpening="";else delete d.vxOpening;if(on&&r.classList.contains("intro-out"))d.vxEnter="";else delete d.vxEnter;
if(!on&&!was)d.vxReady="";was||=on;if(on&&r.classList.contains("intro-out")){if(stage<2){stage=2;clearTimeout(t);t=setTimeout(sky,2800)}}else if(on&&!stage&&document.getElementById("intro")?.dataset.beat==="film"){stage=1;t=setTimeout(sky,1500)}if(!on)o.disconnect()},o=new MutationObserver(s);
o.observe(r,{attributes:true,subtree:true,attributeFilter:["class","data-beat"]});s()}}`;

const scriptCode = async () => (await headers()).get("x-nonce") ?? undefined;
/** Puts this answer's script code on the scripts inside a piece of ready-made markup (src/lib/csp.ts). */
const coded = (html: string, nonce: string | undefined) => (nonce ? html.replace(/<script(?=[\s>])/g, `<script nonce="${nonce}"`) : html);

/** That page's own markup, built from the dashboard's data, each top-level element straight inside <main> as its styles expect. */
/** The logo that flies in with the opening is asked for early, but only by a page that will show the opening: once per visit, and never for people who ask for less movement. */
const FLAG = `document.documentElement.dataset.view="home";if(parent!==window)document.documentElement.classList.add("framed");try{if(!sessionStorage.getItem("vx:intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){var l=document.createElement("link");l.rel="preload";l.as="fetch";l.type="image/avif";l.crossOrigin="anonymous";l.href="${file("/art/flaglogo-2027.avif")}";document.head.append(l)}}catch{}`;
export async function VxHome({ site }: { site: Site }) {
  const nonce = await scriptCode();
  const { homepage: h, current } = site, data = homeData(site);
  // its templates read the values set here; building the page is synchronous, so no other request comes between
  applyData(data);
  // that site's page names which this website calls differently (the same list as OURS in its main.js)
  let parts = split(keepWhole(PAGES.home()).replace(/href="(\/[a-z-]*)([?#][^"]*)?"/g, (all, p: string, rest = "") => (OURS[p] ? `href="${OURS[p]}${rest}"` : all)));
  if (!h.showCountdown) parts = parts.map((p) => p.props.id === "hero" ? { ...p, html: p.html.replace(/<p class="skysay"[^>]*>[^<]*<\/p>/, "") } : p);
  if (!h.showSports && !h.showCulturals) parts = parts.filter((p) => !hasClass(p, "zones"));

  const merch = site.merch.filter((m) => m.edition_id === current?.id);
  const theme = { className: "site vx-ours", "data-theme": "maya", style: themeTokens("maya", site.config) as CSSProperties };
  const ours: Record<string, ReactNode> = {
    merch: <Ours key="merch" {...theme}>
      {h.showMerch && <section className="my-line my-merch"><h2>Merchandise</h2>{merch.length ? <><MerchShelf site={site} items={merch.slice(0, 4)} /><SiteLink className="btn btn-quiet" href="/merchandise">All merchandise</SiteLink></> : <MerchTeaser edition={current?.name} link />}</section>}
    </Ours>,
    walk: <Ours key="walk" {...theme} className={`${theme.className} cw-only`}><CampusWalk /></Ours>,
    cta: h.sponsorsShown ? <SponsorBelt key="belt" site={site} nonce={nonce} /> : null,
  };
  return <>
    {FALLBACK && <script nonce={nonce} dangerouslySetInnerHTML={{ __html: FALLBACK }} suppressHydrationWarning />}
    {MODE_BOOT && <script nonce={nonce} dangerouslySetInnerHTML={{ __html: MODE_BOOT }} suppressHydrationWarning />}
    <link rel="stylesheet" href={M.css} precedence="vx" />
    <link rel="modulepreload" href={M.js} />
    <link rel="modulepreload" href={M.intro} />
    <script nonce={nonce} dangerouslySetInnerHTML={{ __html: FLAG }} suppressHydrationWarning />
    <link rel="preload" as="image" type="image/avif" href={file(stills("/art/night-wide.avif"))} media="(min-aspect-ratio: 23/20)" />
    <link rel="preload" as="image" type="image/avif" href={file(stills("/art/night-tall.avif"))} media="(max-aspect-ratio: 23/20)" />
    <style nonce={nonce} suppressHydrationWarning>{CSS + CSS_NO_SVH}</style>
    <div className="vx-chrome" dangerouslySetInnerHTML={{ __html: coded(stills(M.before), nonce) }} suppressHydrationWarning />
    <script nonce={nonce} dangerouslySetInnerHTML={{ __html: OPENING }} suppressHydrationWarning />
    <main id="page" role="region" aria-label="VITopia home page" tabIndex={-1} data-ssr="" data-people={PEOPLE} suppressHydrationWarning>
      {parts.flatMap((s, i) => {
        if (hasClass(s, "guest")) return [ours.merch];   // the merchandise stands in the place of their guest teaser
        const el = createElement(s.tag, { key: i, ...s.props, suppressHydrationWarning: true, dangerouslySetInnerHTML: { __html: s.html } });
        if (s.props.id === "about") return [el, <PhotoWheel key="wheel" nonce={nonce} />, ours.cta, ours.walk];   // last year's photographs right below "About VITopia", then the sponsors; then, on phones, the way into the 3D campus
        return [el];
      })}
    </main>
    <Ours id="foot" {...theme}><Haptics /><Press /><LettersRoll /><AboutScene /><Foot site={site} /></Ours>
    <div className="vx-chrome" dangerouslySetInnerHTML={{ __html: keepWhole(M.after.replace('<footer id="foot"></footer>', "")) }} suppressHydrationWarning />
    <script type="application/json" id="vx-data" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
    <Boot src={M.js} />
  </>;
}

/**
 * Sponsors from the dashboard, circling the VITopia logo (SponsorOrbit.tsx), with a Pause of their own. Before any are confirmed, the open seats.
 * Plain links: inside the frame, the home page's script sends them to the site around it.
 */
/* eslint-disable @next/next/no-html-link-for-pages, @next/next/no-img-element */
function SponsorBelt({ site, nonce }: { site: Site; nonce?: string }) {
  const list = site.sponsors, many = list.length > 0;
  const own = many
    ? list.map((s) => { const m = mediaOf(site, s.logo_id); return { key: s.id, href: s.url || "/sponsors", away: !!s.url, level: levelName(s.tier), face: m ? <img src={m.url} alt={s.name} loading="lazy" /> : <b>{s.name}</b> }; })
    : OPEN_LEVELS.map((level) => ({ key: level, href: "/sponsors", away: false, level, face: <b>Your brand here</b> }));
  return <section className="vx-belt" aria-labelledby="vxbelt">
    <div className="rule"><h2 id="vxbelt">Sponsors &amp; partners</h2></div>
    <label className="vx-belt-stop"><input type="checkbox" /><span>Pause</span></label>
    <SponsorOrbit seats={own} nonce={nonce} />
    <p className="vx-belt-note">{many ? <a href="/sponsors">All sponsors</a> : <>{site.current?.name ?? "VITopia"} partners will be announced here. <a href="/sponsors">Become a partner</a></>}</p>
  </section>;
}
/* eslint-enable @next/next/no-html-link-for-pages, @next/next/no-img-element */

// the wrappers take no part in the layout; the loops are lightly see-through; our sections keep our own look;
// their song card and side rail give way to the site's own, which stay on every page
const CSS = `.vx-chrome{display:contents}
html{scrollbar-width:none}html::-webkit-scrollbar{display:none}
html,body{background:transparent!important}
.glance,.legacy,.host,.shows,.zones,.about,.touch{background:transparent!important}
/* the sky is dimmed across the whole page so the text reads, and still shows faintly; nothing in it is boxed */
body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(120% 90% at 50% 50%,rgb(8 10 28 / .72),rgb(8 10 28 / .55))}
main#page :is(p,li,dd,span,small,address,h2,h3,b,strong){text-shadow:0 1px rgb(0 0 0 / .65)}
/* gold lettering is a see-through letter over a gold picture: a shadow would be painted on top of it and dull it */
main#page :is(.y27 b,.gend h2,.vx-ours .my-line>h2,.vx-ours .my-doors>h2,.vx-ours .my-about h2){text-shadow:none}
${LIGHT_MODE ? "" : ".nav .theme,"}.mode{display:none!important}
.glance .halo{display:none!important}
/* wide screens: the hero runs the full width under the side menu, a soft shade keeps the menu readable, and the
   sections below sit centred between it and the matching social menu on the right, so no words run under either */
@media (min-width:1180px){main#page>:not(.hero):not(.vx-ours):not(.marquee):not(.vx-belt){padding-inline:220px}main#page>.wrap{max-width:1760px}
main#page>.vx-belt{margin-inline:220px}main#page>.marquee{margin-inline:220px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 70px,calc(100% - 70px),transparent);mask-image:linear-gradient(90deg,transparent,#000 70px,calc(100% - 70px),transparent)}.vx-ours .my-merch{padding-inline:calc(var(--pad) + 220px)}/* the map sits against the side menu, above the song card, so the player beside it is in full view */
.hero.home::after{content:"";position:absolute;inset:0;z-index:3;pointer-events:none;background:linear-gradient(90deg,rgb(14 10 36 / .78),rgb(14 10 36 / .35) 180px,transparent 300px),linear-gradient(270deg,rgb(14 10 36 / .78),rgb(14 10 36 / .35) 180px,transparent 300px)}html.light .hero.home::after{display:none}
/* narrower columns: words evenly spaced instead of stretched to both edges, and the four numbers two by two */
main#page .agrid p{text-align:start;hyphens:manual}main#page .about .agrid{align-items:center}main#page .legacy p{text-align:justify;hyphens:auto}}
@media (min-width:1180px) and (max-width:1365px){main#page .post{grid-template-columns:minmax(0,1fr)}}
/* the hero fills the screen it is on: their painting was sized by width only, so laptops got a 540px strip */
@media (min-width:861px) and (min-aspect-ratio:1.15){:root{--hero:100svh}}
@media (min-width:861px) and (max-width:1179px) and (min-aspect-ratio:1.15){:root{--hero:calc(100svh - 96px)}}
/* upright tablets: the first screen ends above the bar at the bottom */
@media (min-width:761px) and (max-aspect-ratio:1.15){:root{--hero:calc(100svh - 96px)}html[data-view=home]{--cut:30vw;--hero:calc(100svh - 96px)}html[data-view=home] .scene{height:calc(var(--hero) + var(--cut));clip-path:inset(0 0 var(--cut))}html[data-view=home] .scene::after{bottom:var(--cut)}}
/* the hero painting melts into the sky below it instead of ending on a hard edge */
.hero.home{-webkit-mask-image:linear-gradient(#000 96%,transparent);mask-image:linear-gradient(#000 96%,transparent)}
#song,.siderail,.socials,.mcta{display:none!important}
.intro .skipb{color:#fff8ea}
.marquee.loop{background:rgb(23 40 61 / .38);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.marquee.loop span{opacity:.78}
@media (max-width:1179px){.totop{right:12px!important;bottom:calc(max(.75rem,env(safe-area-inset-bottom)) + 66px)!important}}
/* phones: the map and the countdown end above the song card, which used to lie over "Open in 3D" */
@media (max-width:760px) and (orientation:portrait){:root,html.nb{--dock:calc(132px + env(safe-area-inset-bottom))}html[data-view=home]{--cut:42vw;--hero:max(330px,calc(100svh - var(--sy) - 56px - env(safe-area-inset-bottom)))}html[data-view=home] .scene{height:calc(var(--hero) + var(--cut));clip-path:inset(0 0 var(--cut))}html[data-view=home] .scene::after{bottom:var(--cut)}}
/* phones: the open menu ends above the song card and the bottom bar, so its last line can be read and pressed */
@media (max-width:1179px){.nav nav{max-height:calc(100svh - 90px - 138px)!important;overflow-y:auto!important;padding-block:6px!important;justify-content:flex-start!important}.nav nav>*{flex:none!important}.nav nav>*{min-height:44px!important;padding-block:0!important;display:flex!important;align-items:center}}
/* phones: plain left-set text (justified lines leave holes between the words), a fuller countdown card, buttons big enough for a thumb */
@media (max-width:760px){main#page .legacy .btns{justify-content:flex-start}}
/* the site's three fonts: this page has two of them as files of its own, so its site parts use those and not a second copy; the big title of each section is in the third */
.vx-ours{--font-lilita:'Lilita One';--font-roboto:'Roboto Condensed Variable'}main#page h2:not(.hero *,.glance *){font-family:var(--font-yatra),'Lilita One',sans-serif;font-weight:400}
.vx-ours{position:relative;min-height:0;background:transparent;color:var(--ink);font-family:var(--font-body),system-ui,sans-serif}
.vx-ours .my-merch{padding:4rem var(--pad)}
main .vx-ours :is(p,li>p,dd){text-align:inherit;hyphens:manual}
.vx-ours .btn{text-transform:none;text-shadow:none;letter-spacing:normal;white-space:normal}
.vx-belt{overflow:hidden}
.vx-belt .rule{margin:0 auto;max-width:1320px;padding-inline:var(--gap)}
/* phones: the heading in the middle with a line on each side, as on wide screens */@media (max-width:760px){main#page .vx-belt .rule{grid-template-columns:1fr auto 1fr;gap:12px}main#page .vx-belt .rule::before{display:block}main#page .vx-belt .rule h2{text-align:center;font-size:1.5rem}}@media (max-width:374px){main#page .vx-belt .rule{gap:8px}main#page .vx-belt .rule h2{font-size:1.2rem}}
.vx-belt-stop{position:relative;display:none;width:max-content;margin:10px auto 0;color:var(--dim);cursor:pointer}.vx-belt-stop input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer}.vx-belt-stop span{display:block;padding:6px 14px;text-decoration:underline;text-underline-offset:4px}.vx-belt-stop input:focus-visible+span{outline:3px solid var(--cream);border-radius:8px}.vx-belt-stop input:checked+span{color:var(--cream);font-weight:700}
@media (prefers-reduced-motion:no-preference){.vx-belt-stop{display:block}}
/* wide screens: the days are the headline, in the title's lettering; the other numbers stand in a row under them */
@media (min-width:761px),(orientation:landscape){main#page .about .agrid{grid-template-columns:minmax(0,.82fr) minmax(0,1.18fr);gap:clamp(28px,4vw,72px);align-items:center}main#page .about .tally{display:flex;flex-wrap:wrap;gap:clamp(20px,2.4vw,34px) clamp(14px,2vw,30px)}main#page .about .tally li{flex:1 1 0;min-width:0;border:0;padding:0}main#page .about .tally li:first-child{flex:1 0 100%}
main#page .about .tally a{display:grid;grid-template-columns:minmax(0,1fr);justify-items:start;align-content:start;gap:6px;padding:0}main#page .about .tally b{grid-row:auto;font-size:clamp(3rem,4.5vw,5rem);text-align:left}main#page .about .tally span{font-size:clamp(1.15rem,1.55vw,1.6rem)}main#page .about .tally li:not(:first-child) i{font-size:1rem}
main#page .about .tally li:first-child a{position:relative;grid-template-columns:auto minmax(0,1fr);column-gap:clamp(14px,1.8vw,28px);row-gap:0;align-items:center;padding:clamp(12px,1.4vw,22px) 0 clamp(16px,1.8vw,28px)}main#page .about .tally li:first-child a::before{content:"";position:absolute;z-index:-1;inset:-18% 4% -8% -10%;background:radial-gradient(closest-side at 34% 50%,rgb(255 150 40 / .42),rgb(236 62 120 / .2) 58%,transparent)}
main#page .about .tally li:first-child b{grid-row:1 / span 2;font:400 clamp(10rem,17vw,19rem)/.74 var(--font-yatra),'Lilita One',sans-serif;padding-bottom:.06em}main#page .about .tally li:first-child span{align-self:end;font:400 clamp(4rem,7.4vw,8.4rem)/.82 var(--font-yatra),'Lilita One',sans-serif;text-transform:uppercase}main#page .about .tally li:first-child i{align-self:start;margin-top:.45em;font:400 clamp(1.35rem,2.2vw,2.4rem)/1.1 'Lilita One',sans-serif;color:#ffc65c}}
.vx-belt-note{max-width:1320px;margin:18px auto 0;padding-inline:var(--gap);text-align:center!important;color:var(--dim)}
.vx-belt-note a{color:var(--cream);text-decoration:underline;text-underline-offset:4px}
.vx-nb{white-space:nowrap}
/* text begins at the left on every screen: only between 761 and 1179 wide was it still stretched to both edges, with words cut by hyphens */
@media (min-width:761px) and (max-width:1179px){main p,footer p,main li>p,main dd{text-align:start;-webkit-hyphens:manual;hyphens:manual}}
/* the VITopia story's texts are set to both edges, words whole */
main#page .legacy :is(header p:not(.pick),.edsay p:not(.edgo)){text-align:justify;hyphens:manual;-webkit-hyphens:manual}
/* the footer is the site's own, the same as on every other page */
#foot{min-height:0}#foot p{text-align:start;hyphens:manual}#foot .my-foot{margin:0}@media (min-width:1180px){#foot .my-foot{padding-inline:200px 170px}}
/* small phones: the names on the painting and the line under the logo in letters large enough to read; the arrow goes where there is no room for both */
/* a phone on its side: the map and the countdown side by side, as on tablets */
/* the countdown and the words above it share one middle */

/* with the light and dark switch in it, the bar needs a little room on the narrowest screens that show every name */
@media (min-width:1381px) and (max-width:1460px){.nav nav{gap:17px;padding:0 40px}}
/* by day the names stand on the bar itself, in line with the logos */
@media (min-width:1381px){html.light .nav nav{box-shadow:none;align-self:center}}
/* monitors wider than 1920: the text grows with the screen there, so the columns, the bar at the top and its logos grow by the same measure */
@media (min-width:1921px){.wrap,.vx-belt .rule,.vx-belt-note{max-width:82.5rem}main#page>.wrap{max-width:calc(82.5rem + 440px)}.lineups .eds{max-width:61.25rem}.nav{width:min(107.5rem,calc(100% - 2 * var(--gap)));height:4.7rem}.nav nav{height:3.75rem;gap:2.25rem;padding:0 3.25rem}.nav .pline{top:4.15rem;left:calc(50% - 12.5rem);right:calc(50% - 12.5rem)}.nav .brand{width:9.9rem;height:4.1rem}.nav .brand img{width:9.1rem}.nav .uni img{width:9.9rem}.nav .reg{flex:none}.nav .play{width:2.9rem;height:2.9rem}}
/* phones: the same sections, packed for a thumb. What stood in a tall pile is a row to swipe, with the next one showing at the edge */
@media (max-width:760px) and (orientation:portrait){
main#page>section:not(.hero){padding-block:30px!important}
main#page .rule{margin-bottom:18px}
/* every section's title in the middle with a line on each side; its text set to both edges, the last line in the middle too, and its buttons under it */
main#page>:not(.vx-belt) .rule{grid-template-columns:minmax(20px,1fr) auto minmax(20px,1fr);gap:12px}main#page .rule::before{display:block}main#page .rule h2{font-size:1.75rem;text-align:center;text-wrap:balance}
main#page :is(.about,.cw) p:not(:has(>.btn)){text-align:justify;text-align-last:center;text-wrap:wrap;hyphens:manual;-webkit-hyphens:manual}main#page .cw h2{text-align:center;text-wrap:balance}main#page :is(.about p:has(>.btn),div.pmore){justify-content:center;text-align:center}main#page details.pmore>summary{margin-inline:auto}
main#page :is(.zgrid,.nights){display:flex;gap:12px;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;scrollbar-width:none;margin-inline:calc(var(--gap) * -1);padding:6px var(--gap);scroll-padding-inline:var(--gap)}
main#page :is(.zgrid,.nights)::-webkit-scrollbar{display:none}
main#page :is(.zgrid,.nights)>*{flex:none;scroll-snap-align:start;transform:none}
main#page .zgrid>*{width:78%}main#page .nights>*{width:62%}
.zbig .zt{padding:12px 16px 0}.zbig .zd{padding:6px 16px 0;font-size:1rem;line-height:1.4}.zbig .zn{margin:12px 16px 0;padding:10px 0 12px}
main#page>.about{padding-inline:clamp(24px,7.4vw,34px)}main#page .about .agrid{gap:16px}
/* About VITopia, a poster in two fonts: the title and the numbers in the title's font, all that is read in the text's (AboutScene.tsx) */
/* one sentence is enough here: the rest of the text is on wide screens */main#page .about :is(.agrid p+p,.ascene~.agrid p){display:none}main#page .about .agrid .btns{margin:0;gap:10px}main#page .about .agrid .btn{padding-inline:clamp(12px,3.9vw,18px);margin:0}main#page .about .agrid .btn:not(.ghost){padding-right:42px}
main#page .about .astage>p{text-align:left;text-align-last:left}main#page .about .astage>p{margin:0 0 clamp(16px,3.4svh,30px);font-size:1.2rem;line-height:1.35;font-weight:500;color:#fff8ea}
/* a line above each number and one under the last, in the turquoise of the lines beside the titles */main#page .about .tally{--air:clamp(8px,1.9svh,16px);display:grid;gap:var(--air)}main#page .about .tally li{border:0;border-top:2px solid #4ac9bc;padding-top:calc(var(--air) + 2px)}main#page .about .tally li:last-child{border-bottom:2px solid #4ac9bc;padding-bottom:var(--air)}main#page .about .tally a{display:block;padding:0;font-size:var(--fit,2rem);line-height:.86}
main#page .about .tally :is(b,span){font:400 1em/.8 var(--font-yatra),'Lilita One',sans-serif;text-transform:uppercase;white-space:nowrap}main#page .about .tally b{color:#ffb43c;margin-right:.28em}
main#page .about .tally i{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:6px;font:500 1.05rem/1.35 'Roboto Condensed Variable',sans-serif;color:#d5dbe8}main#page .about .tally i::after{content:"";flex:none;width:9px;height:9px;margin-right:4px;border:solid #ffb43c;border-width:2px 2px 0 0;rotate:45deg}
.about .ascene{margin-bottom:30px}
/* the way back to the top steps aside while About VITopia is behind it, so it covers none of its buttons */:root:has(.about[data-under]) .totop:not(:focus-visible){opacity:0;pointer-events:none}
main#page .legacy .story>header{gap:10px}main#page .legacy .emblem{max-width:230px}main#page .legacy h2{font-size:2.1rem}main#page .legacy header p{margin:8px 0 0}main#page .eds{margin-top:18px}
/* the story stands in the middle; its texts keep both edges, with the last line in the middle too. The days of a year share the width, so none runs off the screen */
main#page .legacy .emblem{margin-inline:auto;width:100%}main#page .legacy :is(header,h2,h3,.pick,.nights,.discs button){text-align:center}main#page .legacy :is(header p:not(.pick),.edsay p:not(.edgo)){text-align-last:center}main#page .legacy .pick{margin-inline:auto}main#page .legacy .edgo{justify-content:center}
main#page .legacy .discs button{padding:36px 0 14px;justify-items:center}main#page .legacy .discs button::before{left:calc(50% - 12.5px)}main#page .legacy .discs::before{left:12.5%;right:12.5%;background:#ffc24d}
main#page .legacy .nights{display:grid;grid-template-columns:repeat(auto-fit,minmax(86px,1fr));gap:16px 12px;overflow:visible;margin-inline:0;padding:0}main#page .legacy .nights>*{width:auto;min-width:0}main#page .legacy .nights .top b{font-size:clamp(1rem,4.6vw,1.25rem);overflow-wrap:anywhere}
.vx-ours .my-merch{padding-block:30px}
html{overscroll-behavior-x:none}
/* back to the top: the desktop's circle, level with the song button on the other side */
/* level with the song pill, which stands higher on narrow phones (maya/dock.css) */.totop{bottom:calc(52px + 1rem + env(safe-area-inset-bottom))!important}@media (max-width:374px){.totop{bottom:calc(52px + 1.95rem + env(safe-area-inset-bottom))!important}}
/* the bar at the top is flush with the edges there (maya/phone.css), and the progress line is its lower edge */
.framed .nav{top:0;width:100%;border-radius:0}.framed .nav .pline{left:0;right:0;top:100%;height:3px;border-radius:0}
/* the painting begins under the bar */
:root{--sy:69px}
}`;
// browsers that do not know svh (Android before 2022) would lose every height set with it: the same rules again, in vh, for them only
const CSS_NO_SVH = `@supports not (height:1svh){${CSS.replaceAll("svh", "vh")}}`;

/** Their 3D campus page, in a frame on our Campus map page. Their script builds it in the browser; only its chrome is hidden. */
export async function VxCampus({ site }: { site: Site }) {
  const nonce = await scriptCode();
  const data = homeData(site);
  return <>
    {FALLBACK && <script nonce={nonce} dangerouslySetInnerHTML={{ __html: FALLBACK }} suppressHydrationWarning />}
    <link rel="stylesheet" href={M.css} precedence="vx" />
    <style nonce={nonce} suppressHydrationWarning>{`#nav,.nav,footer,#foot,.marquee,#song,.siderail,.socials,.radio,.totop,.mode,#intro,.intro,.skip,.note.camp,.note.cfact{display:none!important}
html,body{background:#0b1622!important}#page{padding:0!important;margin:0!important}#page>section.campus{padding:0!important}html,body{overflow:hidden!important}.campus{height:100svh!important;min-height:0!important}
/* the places stand in rows of whole names: none is cut off at the edge */.stops{align-items:flex-end;justify-content:center;width:calc(100% - 24px);max-width:none}.stops>.cside{flex:none}.stops>div:first-child{flex:0 1 auto;flex-wrap:wrap;justify-content:center;overflow:visible;padding-right:6px!important;-webkit-mask:none!important;mask:none!important}
@media (min-width:641px) and (max-width:1580px){.stops>div:first-child button{padding:0 11px;font-size:.92rem}}
@media (max-width:640px){.stops{align-items:stretch}.stops>div:first-child{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.stops>div:first-child button{min-width:0;padding:0 4px;font-size:.8rem;line-height:1.1;white-space:normal}}
/* no top bar in this frame: the words start at its top. The line about each place stands under the map, on the page itself (CampusPlace.tsx) */.ctext{top:22px!important}
/* small phones, and phones held sideways: smaller words, so they stay clear of the buttons and the picture */@media (max-height:430px){.ctext{top:14px!important;left:18px;right:14px}.ctext :is(h2,p){width:fit-content}.ctext h2{font-size:1.5rem}.ctext p{margin-top:4px;font-size:.9rem;line-height:1.35;max-width:none}}`}</style>
    <div className="vx-chrome" dangerouslySetInnerHTML={{ __html: coded(stills(M.before), nonce) }} suppressHydrationWarning />
    <section id="page" tabIndex={-1} aria-label="The campus in 3D" suppressHydrationWarning />
    <div className="vx-chrome" dangerouslySetInnerHTML={{ __html: keepWhole(M.after) }} suppressHydrationWarning />
    <script type="application/json" id="vx-data" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
    <Haptics />
    <Boot src={M.js} home="/campus-map" />
  </>;
}
