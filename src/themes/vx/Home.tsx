import { headers } from "next/headers";
import { createElement, type CSSProperties, type ReactNode } from "react";
import { MerchShelf, MerchTeaser } from "@/components/shared/Merch";
import { SiteLink } from "@/components/shared/SiteContext";
import { mediaOf, type Site } from "@/lib/content/site";
import { themeTokens } from "@/lib/theme/config";
import { LIGHT_MODE, MODE_BOOT } from "@/lib/theme/mode";
import { CampusWalk } from "../maya/CampusWalk";
import { Foot } from "../maya/Foot";
import { Boot, Ours } from "./Boot";
import { homeData } from "./data";
import M from "./markup.json";
import { PAGES, applyData } from "./server/pages.mjs";
import { hasClass, keepWhole, split } from "./split";
import { Haptics } from "@/themes/maya/Haptics";
import { Press } from "@/themes/maya/Press";
import { LettersRoll } from "@/themes/maya/LettersRoll";


export { isVxHome } from "./when";
const OURS: Record<string, string> = { "/stage": "/culturals", "/vasudaikam": "/culturals", "/campus": "/campus-map", "/passes": "/registration", "/travel": "/transportation" };
// The home page kept in vendor/vitopia-home (built by scripts/build-home.mjs). It runs at /vx-home in a frame over the site
// (Stage.tsx), so the song and the menus stay put from page to page.

/** Says at once that this is the home page, so its painting has the right height before the script arrives. Tells the site around the frame when the opening is on screen (data-vx-opening) and when its 3D sky may start (data-vx-ready: once the welcome has faded in, so that its loading is not seen). It runs as the page arrives. */
const OPENING = `{const r=document.documentElement;r.dataset.view||="home";if(parent!==window)r.classList.add("framed");let d;
document.addEventListener("click",e=>{const b=e.target.closest?.(".skipb");if(b&&!b.onclick){window.__vxSkip=true;b.textContent="Opening\u2026"}});
try{d=parent!==window&&parent.document.documentElement.dataset}catch{}
if(d){const bare=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{delete d.vxCover}));if(r.classList.contains("intro-on"))bare();else delete d.vxCover;let was=false,stage=0,t;const sky=()=>{d.vxReady=""};const s=()=>{const on=r.classList.contains("intro-on");if(on&&!r.classList.contains("intro-out"))d.vxOpening="";else delete d.vxOpening;if(on&&r.classList.contains("intro-out"))d.vxEnter="";else delete d.vxEnter;
if(!on&&!was)d.vxReady="";was||=on;if(on&&r.classList.contains("intro-out")){if(stage<2){stage=2;clearTimeout(t);t=setTimeout(sky,2800)}}else if(on&&!stage&&document.getElementById("intro")?.dataset.beat==="welcome"){stage=1;t=setTimeout(sky,1500)}if(!on)o.disconnect()},o=new MutationObserver(s);
o.observe(r,{attributes:true,subtree:true,attributeFilter:["class","data-beat"]});s()}}`;

const scriptCode = async () => (await headers()).get("x-nonce") ?? undefined;
/** Puts this answer's script code on the scripts inside a piece of ready-made markup (src/lib/csp.ts). */
const coded = (html: string, nonce: string | undefined) => (nonce ? html.replace(/<script(?=[\s>])/g, `<script nonce="${nonce}"`) : html);
/** The days on the welcome screen come from the dashboard's dates, like everywhere else. */
const withDates = (html: string, d: Record<string, unknown>) => { const days = d.DAYLIST as [string, string][] | undefined; return days && d.MONTH ? html.replace(/<p class="wdate">[\s\S]*?<\/p>/, `<p class="wdate"><strong>${d.MONTH}</strong><span>${days.map(([n, w]) => `<b>${n}<i>${w}</i></b>`).join("")}</span></p>`) : html; };

/** That page's own markup, built from the dashboard's data, each top-level element straight inside <main> as its styles expect. */
export async function VxHome({ site }: { site: Site }) {
  const nonce = await scriptCode();
  const { homepage: h, current } = site, data = homeData(site);
  // its templates read the values set here; building the page is synchronous, so no other request comes between
  applyData(data);
  // that site's page names which this website calls differently (the same list as OURS in its main.js)
  let parts = split(keepWhole(PAGES.home()).replace(/href="(\/[a-z-]*)([?#][^"]*)?"/g, (all, p: string, rest = "") => (OURS[p] ? `href="${OURS[p]}${rest}"` : all)));
  if (!h.showCountdown) parts = parts.filter((p) => !hasClass(p, "count")).map((p) => p.props.id === "hero" ? { ...p, html: p.html.replace(/<aside class="hud launch">[\s\S]*?<\/aside>/, '<aside class="hud launch bare"></aside>') } : p);
  // phones: the way to register stands on the first screen, with or without the countdown
  parts = parts.map((p) => p.props.id === "hero" ? { ...p, html: p.html.replace(/(<aside class="hud launch[^>]*>(?:<p>[\s\S]*?<\/b>)?)/, '$1<a class="btn hreg" href="/registration">Register</a>') } : p);
  if (!h.showSports && !h.showCulturals) parts = parts.filter((p) => !hasClass(p, "zones"));

  const merch = site.merch.filter((m) => m.edition_id === current?.id);
  const theme = { className: "site vx-ours", "data-theme": "maya", style: themeTokens("maya", site.config) as CSSProperties };
  const ours: Record<string, ReactNode> = {
    merch: <Ours key="merch" {...theme}>
      {h.showMerch && <section className="my-line my-merch"><h2>Merchandise</h2>{merch.length ? <><MerchShelf site={site} items={merch.slice(0, 4)} /><SiteLink className="btn btn-quiet" href="/merchandise">All merchandise</SiteLink></> : <MerchTeaser edition={current?.name} link />}</section>}
    </Ours>,
    walk: <Ours key="walk" {...theme} className={`${theme.className} cw-only`}><CampusWalk /></Ours>,
    cta: h.showSponsors ? <SponsorBelt key="belt" site={site} /> : null,
  };
  return <>
    {MODE_BOOT && <script nonce={nonce} dangerouslySetInnerHTML={{ __html: MODE_BOOT }} suppressHydrationWarning />}
    <link rel="stylesheet" href={M.css} precedence="vx" />
    <link rel="modulepreload" href={M.js} />
    <link rel="modulepreload" href={M.intro} />
    <link rel="preload" as="fetch" type="image/avif" crossOrigin="anonymous" href="/art/flaglogo-2027.avif" />
    <link rel="preload" as="image" type="image/avif" href="/art/poster.avif" imageSrcSet="/art/poster_1k.avif 1000w, /art/poster.avif 1720w" imageSizes="100vw" />
    <style>{CSS + CSS_NO_SVH}</style>
    <div className="vx-chrome" dangerouslySetInnerHTML={{ __html: coded(withDates(M.before, data), nonce) }} suppressHydrationWarning />
    <script nonce={nonce} dangerouslySetInnerHTML={{ __html: OPENING }} suppressHydrationWarning />
    <main id="page" tabIndex={-1} data-ssr="" suppressHydrationWarning>
      {parts.flatMap((s, i) => {
        if (hasClass(s, "guest")) return [ours.merch];   // the merchandise stands in the place of their guest teaser
        const el = createElement(s.tag, { key: i, ...s.props, suppressHydrationWarning: true, dangerouslySetInnerHTML: { __html: s.html } });
        if (s.props.id === "about") return [el, ours.cta, ours.walk];   // the sponsors right below "About VITopia"; then, on phones, the way into the 3D campus
        return [el];
      })}
    </main>
    <Ours id="foot" {...theme}><Haptics /><Press /><LettersRoll /><Foot site={site} /></Ours>
    <div className="vx-chrome" dangerouslySetInnerHTML={{ __html: keepWhole(M.after.replace('<footer id="foot"></footer>', "")) }} suppressHydrationWarning />
    <script type="application/json" id="vx-data" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
    <Boot src={M.js} />
  </>;
}

/**
 * Sponsors from the dashboard: paper lanterns on a string of lights that travels from right to left without an end. It waits while someone points at it or tabs through it, and has its own Pause;
 * for people who ask for less motion the lanterns hang side by side. Before any are confirmed, the open seat. Plain links: inside the frame, the home page's script sends them to the site around it.
 */
/* eslint-disable @next/next/no-html-link-for-pages, @next/next/no-img-element */
function SponsorBelt({ site }: { site: Site }) {
  const list = site.sponsors, many = list.length > 0;
  const own = many
    ? list.map((s) => { const m = mediaOf(site, s.logo_id); return { key: s.id, href: s.url || "/sponsors", away: !!s.url, face: m ? <img src={m.url} alt={s.name} loading="lazy" /> : <b>{s.name}</b> }; })
    : Array.from({ length: 6 }, (_, i) => ({ key: String(i), href: "/sponsors", away: false, face: <b>Your brand here</b> }));
  // the string is drawn twice over, each half an even number of lanterns and wider than any screen; only the first of each sponsor is read out
  const half = Math.ceil(Math.max(12, own.length) / own.length) * own.length, len = half % 2 ? half + own.length : half;
  const items = Array.from({ length: len % 2 ? len * 2 : len }, (_, i) => i), lamp = (i: number, copy: boolean) => { const s = own[i % own.length]!; return <li key={`${copy}${i}`} aria-hidden={copy || undefined}><a href={s.href} tabIndex={copy ? -1 : undefined} {...(s.away ? { target: "_blank", rel: "noopener sponsored" } : {})}>{s.face}</a></li>; };
  return <section className="vx-belt" aria-labelledby="vxbelt">
    <div className="rule"><h2 id="vxbelt">Sponsors &amp; partners</h2></div>
    <label className="vx-belt-stop"><input type="checkbox" /><span>Pause</span></label>
    <div className="vx-belt-run"><ul style={{ "--t": `${items.length * 4.5}s` } as CSSProperties}>{items.map((i) => lamp(i, i >= own.length))}{items.map((i) => lamp(i + items.length, true))}</ul></div>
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
main#page :is(p,li,dd,span,small,address,h2,h3,b,strong){text-shadow:0 1px 3px rgb(0 0 0 / .65)}
/* gold lettering is a see-through letter over a gold picture: a shadow would be painted on top of it and dull it */
main#page :is(.y27 b,.gend h2,.vx-ours .my-line>h2,.vx-ours .my-doors>h2,.vx-ours .my-about h2){text-shadow:none}
${LIGHT_MODE ? "" : ".nav .theme,"}.mode{display:none!important}
.glance .halo{display:none!important}
/* wide screens: the hero runs the full width under the side menu, a soft shade keeps the menu readable, and the
   sections below sit centred between it and the matching social menu on the right, so no words run under either */
@media (min-width:1180px){main#page>:not(.hero):not(.vx-ours):not(.marquee):not(.vx-belt){padding-inline:220px}main#page>.wrap{max-width:1760px}
main#page>.vx-belt{margin-inline:220px}main#page>.marquee{margin-inline:220px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 70px,calc(100% - 70px),transparent);mask-image:linear-gradient(90deg,transparent,#000 70px,calc(100% - 70px),transparent)}.vx-ours .my-merch{padding-inline:calc(var(--pad) + 220px)}/* the map sits against the side menu, above the song card, so the player beside it is in full view */
.hero.home .hud.map{left:200px;bottom:84px;width:clamp(148px,calc(50vw - 555px),270px);padding:10px}.hero.home .map h2{font-size:clamp(.74rem,1vw,1rem);margin-bottom:8px;text-align:center}.hero.home .map .go3d{margin-top:9px;min-height:42px;gap:8px;font-size:clamp(.86rem,1vw,1.05rem);letter-spacing:.03em}.hero.home .map .go3d svg{width:20px;height:20px}
.hero.home .hud{z-index:4}.hero.home::after{content:"";position:absolute;inset:0;z-index:3;pointer-events:none;background:linear-gradient(90deg,rgb(14 10 36 / .78),rgb(14 10 36 / .35) 180px,transparent 300px),linear-gradient(270deg,rgb(14 10 36 / .78),rgb(14 10 36 / .35) 180px,transparent 300px)}
/* narrower columns: words evenly spaced instead of stretched to both edges, and the four numbers two by two */
main#page .agrid p{text-align:start;hyphens:manual}main#page .about .agrid{align-items:center}main#page .legacy p{text-align:justify;hyphens:auto}}
@media (min-width:1180px) and (max-width:1365px){main#page .post{grid-template-columns:minmax(0,1fr)}}
@media (min-width:1180px) and (max-height:680px){.hero.home .hud.launch{right:200px}}
/* the hero fills the screen it is on: their painting was sized by width only, so laptops got a 540px strip */
@media (min-width:861px) and (min-aspect-ratio:1.15){:root{--hero:100svh}}
@media (min-width:861px) and (max-width:1179px) and (min-aspect-ratio:1.15){:root{--hero:calc(100svh - 96px)}}
/* small tablets upright: the painting leaves room for the two cards above the song and the bottom bar */
@media (min-width:761px) and (max-width:860px) and (max-aspect-ratio:1.15){:root{--hero:clamp(400px,calc(100svh - 440px),760px)}}
/* tablets upright: the map and the countdown side by side under the painting, instead of one card the width of the screen */
@media (min-width:761px) and (max-aspect-ratio:1.15){.hero.home{display:grid;grid-template-columns:1fr 1fr;align-items:start;gap:16px;padding:var(--hero) 20px 28px}.hero.home .hud{margin:0;width:auto}.hero.home .mapbox img{height:180px;object-fit:cover}.hero.home .map>p{display:none}.hero.home .launch{margin:0;height:100%;align-content:center}}
/* the hero painting melts into the sky below it instead of ending on a hard edge */
.hero.home{-webkit-mask-image:linear-gradient(#000 96%,transparent);mask-image:linear-gradient(#000 96%,transparent)}
#song,.siderail,.socials,.mcta{display:none!important}
.intro .skipb{color:#fff8ea}
.marquee.loop{background:rgb(23 40 61 / .38);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.marquee.loop span{opacity:.78}
@media (max-width:1179px){.totop{right:12px!important;bottom:calc(max(.75rem,env(safe-area-inset-bottom)) + 70px)!important}}
/* phones: the map and the countdown end above the song card, which used to lie over "Open in 3D" */
@media (max-width:760px) and (orientation:portrait){:root,html.nb{--dock:calc(132px + env(safe-area-inset-bottom))}html[data-view=home]{--hero:min(77.5vw,46svh,max(190px,100svh - 350px))}}
/* phones: the open menu ends above the song card and the bottom bar, so its last line can be read and pressed */
@media (max-width:1179px){.nav nav{max-height:calc(100svh - 90px - 138px)!important;overflow-y:auto!important;padding-block:6px!important;justify-content:flex-start!important}.nav nav>*{flex:none!important}.nav nav>*{min-height:44px!important;padding-block:0!important;display:flex!important;align-items:center}}
/* phones: plain left-set text (justified lines leave holes between the words), a fuller countdown card, buttons big enough for a thumb */
@media (max-width:760px){main#page .legacy .btns{justify-content:flex-start}}
@media (max-width:760px) and (orientation:portrait){.lite .hero.home .who{min-height:34px;box-sizing:border-box}.hero.home .launch{gap:12px}.hero.home .launch b{font-size:clamp(1rem,5.6vw,1.5rem)}}
.hero.home :is(.hreg,.launch.bare){display:none}
/* the site's three fonts: this page has two of them as files of its own, so its site parts use those and not a second copy; the big title of each section is in the third */
.vx-ours{--font-lilita:'Lilita One';--font-roboto:'Roboto Condensed Variable'}main#page h2:not(.hero *,.glance *){font-family:var(--font-yatra),'Lilita One',sans-serif;font-weight:400}
.vx-ours{position:relative;min-height:0;background:transparent;color:var(--ink);font-family:var(--font-body),system-ui,sans-serif}
.vx-ours .my-merch{padding:4rem var(--pad)}
main .vx-ours :is(p,li>p,dd){text-align:inherit;hyphens:manual}
.vx-ours .btn{text-transform:none;text-shadow:none;letter-spacing:normal;white-space:normal}
.vx-zoom .hero.home>*,.vx-zoom .nav,.vx-zoom .socials,.vx-zoom .pline{opacity:0!important;transition:opacity .45s!important;pointer-events:none}
.vx-belt{overflow:hidden}
.vx-belt .rule{margin:0 auto;max-width:1320px;padding-inline:var(--gap)}
.vx-belt{position:relative}.vx-belt-run{overflow:hidden;margin-top:clamp(10px,1.4vw,20px);-webkit-mask-image:linear-gradient(90deg,#0000,#000 9% 91%,#0000);mask-image:linear-gradient(90deg,#0000,#000 9% 91%,#0000)}
.vx-belt-run ul{display:flex;width:max-content;margin:0;padding:0;list-style:none}.vx-belt-run li{position:relative;flex:none;width:236px;height:218px}
/* the string: each lantern has its own sag of it, with a lamp where it is tied and two on the way */
.vx-belt-run li::before{content:"";position:absolute;inset:0;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 236 60'%3E%3Cpath d='M0 9Q118 71 236 9' fill='none' stroke='%23c99a4a' stroke-width='2.5'/%3E%3Ccircle cx='0' cy='11' r='6' fill='%23ffc24d'/%3E%3Ccircle cx='236' cy='11' r='6' fill='%23ffc24d'/%3E%3Ccircle cx='46' cy='32' r='5' fill='%2346d3c6'/%3E%3Ccircle cx='190' cy='32' r='5' fill='%23f0689f'/%3E%3C/svg%3E") top/236px 60px no-repeat}
.vx-belt-run li a{position:absolute;left:24px;top:56px;width:188px;height:112px;display:grid;place-items:center;padding:10px 24px;box-sizing:border-box;text-align:center;text-decoration:none;color:#3a2508;background:radial-gradient(ellipse at 50% 45%,#fff9e8,#ffe6ae 70%,#f3c46a);border-radius:50%/42%;transform-origin:50% -18px}
.vx-belt-run li:nth-child(even) a{top:82px}.vx-belt-run li a::before{content:"";position:absolute;left:50%;top:-20px;width:46px;height:24px;margin-left:-23px;background:linear-gradient(#c99a4a,#c99a4a) 50% 0/2.5px 14px no-repeat,linear-gradient(#b8432a,#b8432a) 0 100%/100% 10px no-repeat;border-radius:0 0 5px 5px}.vx-belt-run li:nth-child(even) a::before{top:-46px;height:50px;background-size:2.5px 40px,100% 10px}
.vx-belt-run li a::after{content:"";position:absolute;left:50%;bottom:-20px;width:34px;height:22px;margin-left:-17px;background:linear-gradient(#b8432a,#b8432a) 0 0/100% 7px no-repeat,repeating-linear-gradient(90deg,#dca341 0 3px,#0000 3px 6px) 50% 7px/22px 15px no-repeat;border-radius:4px}
.vx-belt-run li img{max-height:64px;max-width:100%;object-fit:contain}.vx-belt-run li b{text-shadow:none;font:400 1.15rem/1.1 "Lilita One",sans-serif;letter-spacing:.02em}.vx-belt-run li a:focus-visible{outline:3px solid var(--cream);outline-offset:3px}
.vx-belt-stop{position:relative;display:none;width:max-content;margin:10px auto 0;color:var(--dim);cursor:pointer}.vx-belt-stop input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer}.vx-belt-stop span{display:block;padding:6px 14px;text-decoration:underline;text-underline-offset:4px}.vx-belt-stop input:focus-visible+span{outline:3px solid var(--cream);border-radius:8px}.vx-belt-stop input:checked+span{color:var(--cream);font-weight:700}
@media (prefers-reduced-motion:no-preference){.vx-belt-stop{display:block}.vx-belt-run ul{animation:vx-string var(--t,60s) linear infinite}html:not(.flat) .vx-belt-run li a{animation:vx-sway 3.4s ease-in-out infinite alternate}html:not(.flat) .vx-belt-run li:nth-child(even) a{animation-delay:-2s}@keyframes vx-string{to{transform:translateX(-50%)}}@keyframes vx-sway{from{transform:rotate(-2.4deg)}to{transform:rotate(2.4deg)}}
.vx-belt:has(.vx-belt-stop input:checked,.vx-belt-run a:focus-visible) :is(ul,li a){animation-play-state:paused!important}@media (hover:hover){.vx-belt-run:hover :is(ul,li a){animation-play-state:paused!important}}}
@media (prefers-reduced-motion:reduce){.vx-belt-run{-webkit-mask-image:none;mask-image:none}.vx-belt-run ul{width:auto;flex-wrap:wrap;justify-content:center}.vx-belt-run li[aria-hidden]{display:none}}
.vx-belt-note{max-width:1320px;margin:18px auto 0;padding-inline:var(--gap);text-align:center!important;color:var(--dim)}
.vx-belt-note a{color:var(--cream);text-decoration:underline;text-underline-offset:4px}
/* without movement the strip is one row that can be swiped; its cards used to be squeezed on top of each other */
.vx-nb{white-space:nowrap}
/* text begins at the left on every screen: only between 761 and 1179 wide was it still stretched to both edges, with words cut by hyphens */
@media (min-width:761px) and (max-width:1179px){main p,footer p,main li>p,main dd{text-align:start;-webkit-hyphens:manual;hyphens:manual}}
/* the VITopia story's texts are set to both edges, words whole */
main#page .legacy :is(header p:not(.pick),.edsay p:not(.edgo)){text-align:justify;hyphens:manual;-webkit-hyphens:manual}
/* the footer is the site's own, the same as on every other page */
#foot{min-height:0}#foot p{text-align:start;hyphens:manual}#foot .my-foot{margin:0}@media (min-width:1180px){#foot .my-foot{padding-inline:200px 170px}}
/* small phones: the names on the painting and the line under the logo in letters large enough to read; the arrow goes where there is no room for both */
@media (max-width:760px) and (orientation:portrait){.lite .hero.home .who{font-size:.75rem}}
@media (max-width:389px) and (orientation:portrait){.lite .hero.home .who{padding:7px 9px;font-size:.77rem}.hero.home .who b{display:none}}
@media (max-width:340px) and (orientation:portrait){.lite .hero.home .who{padding:7px;font-size:.75rem;letter-spacing:0}}
@media (max-width:300px) and (orientation:portrait){.lite .hero.home .who{padding:7px 5px;font-size:.73rem}}
/* a phone on its side: the map and the countdown side by side, as on tablets */
@media (max-width:860px) and (max-height:480px) and (orientation:landscape){.hero.home{display:grid;grid-template-columns:1fr 1fr;align-items:stretch;gap:14px;padding:calc(var(--hero) + 14px) 16px 20px}.hero.home .hud{margin:0;width:auto}.hero.home .mapbox img{height:110px;object-fit:cover}.hero.home .launch{align-content:center}}
/* the countdown and the words above it share one middle */
@media (max-width:1179px){.hero.home .launch p{text-align:center}}@media (max-width:300px){.hero.home .launch p{font-size:.72rem;white-space:nowrap}}
/* with the light and dark switch in it, the bar needs a little room on the narrowest screens that show every name */
@media (min-width:1381px) and (max-width:1460px){.nav nav{gap:17px;padding:0 40px}}
/* by day the names stand on the bar itself, in line with the logos */
@media (min-width:1381px){html.light .nav nav{box-shadow:none;align-self:center}}
/* monitors wider than 1920: the text grows with the screen there, so the columns, the bar at the top and its logos grow by the same measure */
@media (min-width:1921px){.wrap,.vx-belt .rule,.vx-belt-note{max-width:82.5rem}main#page>.wrap{max-width:calc(82.5rem + 440px)}.lineups .eds{max-width:61.25rem}.nav{width:min(107.5rem,calc(100% - 2 * var(--gap)));height:4.7rem}.nav nav{height:3.75rem;gap:2.25rem;padding:0 3.25rem}.nav .pline{top:4.15rem;left:calc(50% - 12.5rem);right:calc(50% - 12.5rem)}.nav .brand{width:9.9rem;height:4.1rem}.nav .brand img{width:9.1rem}.nav .uni img{width:9.9rem}.nav .reg{flex:none}.nav .play{width:2.9rem;height:2.9rem}.hero.home .hud.map{width:17rem}}
/* phones: the same sections, packed for a thumb. What stood in a tall pile is a row to swipe, with the next one showing at the edge */
@media (max-width:760px) and (orientation:portrait){
main#page>section:not(.hero){padding-block:30px!important}
main#page .rule{margin-bottom:18px}main#page .rule h2{font-size:1.75rem}
main#page :is(.zgrid,.nights){display:flex;gap:12px;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;scrollbar-width:none;margin-inline:calc(var(--gap) * -1);padding:6px var(--gap);scroll-padding-inline:var(--gap)}
main#page :is(.zgrid,.nights)::-webkit-scrollbar{display:none}
main#page :is(.zgrid,.nights)>*{flex:none;scroll-snap-align:start;transform:none}
main#page .zgrid>*{width:78%}main#page .nights>*{width:62%}
.zbig .zt{padding:12px 16px 0}.zbig .zd{padding:6px 16px 0;font-size:1rem;line-height:1.4}.zbig .zn{margin:12px 16px 0;padding:10px 0 12px}
main#page .about .agrid{gap:16px}main#page .tally a{padding:9px 0}
main#page .legacy .story>header{gap:10px}main#page .legacy .emblem{max-width:230px}main#page .legacy h2{font-size:2.1rem}main#page .legacy header p{margin:8px 0 0}main#page .eds{margin-top:18px}
/* the story stands in the middle; its texts keep both edges, with the last line in the middle too. The days of a year share the width, so none runs off the screen */
main#page .legacy .emblem{margin-inline:auto;width:100%}main#page .legacy :is(header,h2,h3,.pick,.nights,.discs button){text-align:center}main#page .legacy :is(header p:not(.pick),.edsay p:not(.edgo)){text-align-last:center}main#page .legacy .pick{margin-inline:auto}main#page .legacy .edgo{justify-content:center}
main#page .legacy .discs button{padding:36px 0 14px;justify-items:center}main#page .legacy .discs button::before{left:calc(50% - 12.5px)}main#page .legacy .discs::before{left:12.5%;right:12.5%;background:#ffc24d}
main#page .legacy .nights{display:grid;grid-template-columns:repeat(auto-fit,minmax(86px,1fr));gap:16px 12px;overflow:visible;margin-inline:0;padding:0}main#page .legacy .nights>*{width:auto;min-width:0}main#page .legacy .nights .top b{font-size:clamp(1rem,4.6vw,1.25rem);overflow-wrap:anywhere}
.vx-ours .my-merch{padding-block:30px}
.vx-belt-run li{width:172px;height:176px}.vx-belt-run li::before{background-size:172px 44px}.vx-belt-run li a{left:14px;top:46px;width:144px;height:88px;padding:8px 16px}.vx-belt-run li:nth-child(even) a{top:62px}.vx-belt-run li:nth-child(even) a::before{top:-34px;height:38px;background-size:2.5px 28px,100% 10px}.vx-belt-run li b{font-size:1rem}.vx-belt-run li img{max-height:48px}
/* under the painting: the countdown is a strip with its button beside it, and the map takes the full width below */
.hero.home{grid-template:112px minmax(0,1fr)/minmax(0,1fr)!important}.hero.home .hud{max-height:none!important}
/* the launch card: its days on one line, then Register and Enter festival side by side */
.hero.home .launch{order:-1;display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));align-content:center;align-items:center;gap:8px!important;padding:8px 12px!important}.hero.home .launch.bare{grid-template-columns:minmax(0,1fr)}.hero.home .launch p{white-space:nowrap;font-size:.86rem!important;text-align:left!important;margin:0}.hero.home .launch b{font-size:clamp(1.05rem,5.6vw,1.6rem)!important;text-align:right}.hero.home .launch .btn{display:inline-flex;min-width:0;margin:0!important;min-height:46px;padding-inline:14px}.hero.home .map .go3d{min-height:46px}
.hero.home:has(.launch.bare){grid-template-rows:64px minmax(0,1fr)!important}
@media (max-width:360px){.hero.home .launch .btn{padding-inline:8px;font-size:.8rem!important}}@media (max-height:700px){.hero.home .mapbox{display:none!important}.hero.home{grid-template-rows:112px 62px!important}.hero.home:has(.launch.bare){grid-template-rows:64px 62px!important}}
.hero.home .who{min-height:44px!important;box-sizing:border-box}
/* the painting ends with room for the song and the bottom bar: the next heading begins right under that room, not a whole section further down */
main#page>#about{margin-top:-74px}html{overscroll-behavior-x:none}
/* back to the top: a tab on the edge, like the song's on the other side, so it no longer lies over the numbers */
.totop{right:0!important;width:30px!important;height:52px!important;border-radius:0!important;background:none!important;box-shadow:none!important}.totop b,.totop circle,.totop .ring{display:none}.totop::before{content:"";position:absolute;inset:4px 0 4px auto;width:15px;border-radius:9px 0 0 9px;background:#16212f;box-shadow:0 0 0 1px #adc3e157}html.light .totop::before{background:#fff}.totop svg{position:absolute;left:auto;right:-7.5px;top:50%;width:30px;height:30px;translate:0 -50%}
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
    <link rel="stylesheet" href={M.css} precedence="vx" />
    <style>{`#nav,.nav,footer,#foot,.marquee,#song,.siderail,.socials,.radio,.totop,.mode,#intro,.intro,.skip,.note.camp,.note.cfact{display:none!important}
html,body{background:#0b1622!important}main#page{padding:0!important;margin:0!important}.campus{height:100svh!important;min-height:0!important}
/* no top bar in this frame: the words start at its top. The line about each place stands under the map, on the page itself (CampusPlace.tsx) */.ctext{top:22px!important}
/* small phones, and phones held sideways: smaller words, so they stay clear of the buttons and the picture */@media (max-height:430px){.ctext{top:14px!important;left:18px;right:14px}.ctext :is(h1,p){width:fit-content}.ctext h1{font-size:1.5rem}.ctext p{margin-top:4px;font-size:.9rem;line-height:1.35;max-width:none}}`}</style>
    <div className="vx-chrome" dangerouslySetInnerHTML={{ __html: coded(M.before, nonce) }} suppressHydrationWarning />
    <main id="page" tabIndex={-1} aria-label="The campus in 3D" suppressHydrationWarning />
    <div className="vx-chrome" dangerouslySetInnerHTML={{ __html: keepWhole(M.after) }} suppressHydrationWarning />
    <script type="application/json" id="vx-data" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
    <Boot src={M.js} home="/campus-map" />
  </>;
}
