import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { SiteLink } from "@/components/shared/SiteContext";
import { Person } from "@/components/shared/Attire";
import { Paragraphs, UniversityLogo } from "@/components/shared/bits";
export const metadata: Metadata = { title: "About VITopia", description: "What VITopia is and where it happens." };
export default async function Page() {
  const site = await getSite();
  const kit = themeKit(site.theme);
  const { homepage: h, general: g } = site;
  return <><kit.PageHead site={site} title="About VITopia" rasa="shanta" /><div className="page about">
    <section className="sheet"><h2>{h.aboutTitle}</h2><Paragraphs text={h.aboutBody} /><p>Prime events are the headline competitions. Non-prime events are the informal ones around them.</p><div className="actions"><SiteLink className="btn" href="/events">See the events</SiteLink></div></section>
    <div className="about-people" aria-hidden><Person name="kanchipuram" /><Person name="pancha" /><Person name="halfsaree" /></div>
    <section className="sheet"><UniversityLogo site={site} /><h2>VIT-AP University</h2><p>VIT-AP University was established in 2017 in Amaravati, near Vijayawada in Andhra Pradesh. Its students run VITopia with faculty coordinators from across the schools.</p><p><a href={g.universityUrl} target="_blank" rel="noopener">Visit the university website</a></p></section>
    {site.faqs.length > 0 && <section className="sheet qa" id="questions"><h2>Questions, answered</h2>{site.faqs.map((f) => <details key={f.id}><summary>{f.question}</summary><div><Paragraphs text={f.answer} /></div></details>)}<div className="actions"><SiteLink className="btn btn-quiet" href="/contact">Ask us something else</SiteLink></div></section>}
    <section className="year-block"><h2>Previous editions</h2><kit.Editions site={site} editions={site.editions.filter((e) => e.id !== site.current?.id)} /></section>
    {site.faqs.length > 0 && <section className="sheet qa"><h2>Questions, answered</h2>{site.faqs.map((f) => <details key={f.id}><summary>{f.question}</summary><div><Paragraphs text={f.answer} /></div></details>)}<div className="actions"><SiteLink className="btn" href="/contact">Contact the team</SiteLink></div></section>}
  </div></>;
}
