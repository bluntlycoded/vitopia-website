import { headers } from "next/headers";
import Image from "next/image";
import { Person, type PersonName } from "./Attire";
import { SkipIntro } from "./SkipIntro";

const CAST: PersonName[] = ["pancha", "pochampally", "drummer", "dancer", "halfsaree", "kasavu"];
/**
 * Opening titles: the university presents, the people arrive, VITopia lands last.
 * CSS runs the whole timeline, so it ends by itself even if JavaScript never loads.
 * It shows once per session, any key or click skips it, and reduced motion removes it.
 */
export async function Intro() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <>
      <script nonce={nonce} dangerouslySetInnerHTML={{ __html: "try{if(sessionStorage.getItem('vitopia:intro')||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('intro-seen');sessionStorage.setItem('vitopia:intro','1')}catch(e){}" }} suppressHydrationWarning />
      <div className="intro" data-testid="intro">
        <div className="intro-stage" aria-hidden>
          <div className="intro-rays" />
          <div className="intro-uni"><Image src="/brand/vitap-university.webp" alt="" width={1000} height={267} sizes="(max-width: 768px) 78vw, 560px" preload /><span>presents</span></div>
          <div className="intro-cast">{CAST.map((n, i) => <Person key={n} name={n} style={{ animationDelay: `${1.55 + i * 0.09}s` }} />)}</div>
          <Image className="intro-logo" src="/brand/vitopia-logo-2027.webp" alt="" width={970} height={382} sizes="(max-width: 768px) 92vw, 900px" preload />
        </div>
        <SkipIntro />
      </div>
    </>
  );
}
