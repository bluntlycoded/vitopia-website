import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { Partnership } from "@/components/shared/Partnership";
import { SPONSOR_CONTACT } from "@/lib/partnership";

export const metadata: Metadata = { title: "Sponsors", description: "Partner with VITopia 2027, the sports and cultural festival of VIT-AP University, Amaravati." };
export default async function Page() {
  const site = await getSite();
  const kit = themeKit(site.theme);
  return <><kit.PageHead site={site} title="Sponsors" rasa="shringara" /><div className="page">
    {!site.homepage.sponsorsShown ? <kit.Notice title="Will be announced soon" body={<>The sponsors of {(site.current?.name ?? "VITOPIA").replace(/vitopia/i, "VITOPIA")} will be listed here.</>} /> : site.sponsors.length ? <kit.Sponsors site={site} sponsors={site.sponsors} /> : <kit.Notice title="Partners will be announced here" body={<>Want to be one of them? Write to <a href={`mailto:${SPONSOR_CONTACT.email}`}>{SPONSOR_CONTACT.email}</a>.</>} />}
  </div>
  <Partnership /></>;
}
