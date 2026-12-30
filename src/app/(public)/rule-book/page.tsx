import type { Metadata } from "next";
import { SiteLink } from "@/components/shared/SiteContext";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
export const metadata: Metadata = { title: "Sports Rule Book", description: "The VITopia Sports Rule Book will be uploaded soon." };
/** Every link to the rule book comes here until the new one is out (src/lib/rule-book.ts). */
export default async function Page() {
  const site = await getSite(), kit = themeKit(site.theme);
  return <><kit.PageHead site={site} title="Sports Rule Book" rasa="veera" /><div className="page">
    <kit.Notice title="Sports Rule Book Will be Uploaded soon!!!" body="Please check this page again later." action={<div className="actions"><SiteLink className="btn" href="/sports">See all sports</SiteLink><SiteLink className="btn btn-quiet" href="/contact">Ask a question</SiteLink></div>} />
  </div></>;
}
