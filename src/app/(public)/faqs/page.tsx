import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { SiteLink } from "@/components/shared/SiteContext";
import { FestivalDays } from "@/components/shared/FestivalDays";
import { Paragraphs } from "@/components/shared/bits";
import { groupBy } from "@/components/shared/People";
export const metadata: Metadata = { title: "FAQs", description: "Answers to common questions about VITopia 2027 at VIT-AP University, Amaravati." };
export default async function Page() {
  const site = await getSite();
  const kit = themeKit(site.theme);
  return <><kit.PageHead site={site} title="FAQs" /><div className="page">
    {groupBy(site.faqs, (f) => f.topic).map(([topic, list]) => <section key={topic} className="sheet qa"><h2>{topic}</h2>{list.map((f) => <details key={f.id}><summary>{f.question}</summary><div><Paragraphs text={f.answer} />{/next edition/i.test(f.question) && <FestivalDays site={site} />}</div></details>)}</section>)}
    <div className="actions"><SiteLink className="btn" href="/contact">Contact the team</SiteLink></div>
  </div></>;
}
