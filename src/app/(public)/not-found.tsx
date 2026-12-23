import { SiteLink } from "@/components/shared/SiteContext";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
export const metadata = { title: "Page not found", alternates: { canonical: null } };
export default async function NotFound() {
  const site = await getSite();
  const { PageHead, Notice } = themeKit(site.theme);
  return <><PageHead site={site} title="This page left early" /><div className="page"><Notice title="Nothing is playing here" body="The link may be old, or the event may have moved to a different edition." action={<div className="actions"><SiteLink className="btn" href="/events">Browse events</SiteLink><SiteLink className="btn btn-quiet" href="/">Go to the homepage</SiteLink></div>} /></div></>;
}
