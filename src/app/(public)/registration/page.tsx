import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { SiteLink } from "@/components/shared/SiteContext";
import { RegisterLink } from "@/components/shared/bits";
import { registrationFor } from "@/lib/content/site";
import { ruleBook } from "@/lib/rule-book";
export const metadata: Metadata = { title: "Registration", description: "How to register for VITopia 2027 on the official VIT-AP Events Portal." };
export default async function Page() {
  const site = await getSite(), rules = ruleBook(site.general.rulebookUrl);
  const kit = themeKit(site.theme);
  const reg = registrationFor(site);
  return <><kit.PageHead site={site} title="Registration" rasa="veera" lead="Everything happens on the official VIT-AP Events Portal." /><div className="page">
    <section className="sheet reg-box" data-state={reg.state}><h2>{reg.state === "open" ? "Registration is open" : reg.label}</h2>{reg.detail && <p>{reg.detail}</p>}<div className="actions"><RegisterLink site={site} reg={reg} /></div></section>
    <section className="sheet"><h2>How it works</h2><ol className="steps"><li><b>Find your event.</b> Search the programme and open the event page.</li><li><b>Press its register button.</b> It opens the matching page on events.vitap.ac.in.</li><li><b>Finish on the portal.</b> Sign in, fill in your details and pay there.</li></ol><p>This website never takes payments and never asks for your university login.</p><div className="actions"><SiteLink className="btn btn-quiet" href="/events">Browse events</SiteLink>{rules.startsWith("/") ? <SiteLink className="btn btn-quiet" href={rules}>Sports Rule Book</SiteLink> : <a className="btn btn-quiet" href={rules} target="_blank" rel="noopener noreferrer">Sports Rule Book</a>}</div></section>
  </div></>;
}
