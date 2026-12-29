import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { backend } from "@/lib/env";
import { themeKit } from "@/themes/registry";
import { SiteLink } from "@/components/shared/SiteContext";
export const metadata: Metadata = { title: "Privacy", description: "What the VITopia website keeps about you, and why." };
/** Describes what the code really does. Change it together with the code: page_views, registration_clicks, and the cookies in lib/auth. The vote has a policy of its own: app/(vote)/shirt-vote/privacy. */
export default async function Page() {
  const site = await getSite(), kit = themeKit(site.theme);
  return <><kit.PageHead site={site} title="Privacy" /><div className="page">
    <section className="sheet"><h2>Looking around the website</h2>
      <p>You do not need an account to read this website. We count how often each page is opened each day, and how often a registration link is used and whether that was on a phone or a computer. These counts carry no names.</p>
      <p>Your itinerary and your display choices stay in your own browser. We do not show advertisements, and we do not sell your information.</p></section>
    <section className="sheet"><h2>The festival team’s accounts</h2><p>People who run this website have an account with their name, email address and role. They sign in with a password or with their campus Google account, from which we receive only the email address. One cookie keeps them signed in, for up to eight hours with Google. The changes they make are recorded.</p><p>We also record each try to sign in to the team’s pages: the email address, the time, and whether it worked. We never record a password. These records are deleted after 180 days.</p></section>
    <section className="sheet"><h2>Players who register for sports</h2><p>Players sign in with Google or with a code sent by email. From Google we receive only the email address. We keep the details a player enters, so that the coordinators can check them and issue tickets, and a player who has left their entries can delete them on the registration page.</p></section>
    <section className="sheet"><h2>Companies that help us</h2><p>Google confirms who you are when you sign in with it. {backend() === "aws" ? "Amazon Web Services runs the website and holds its database." : "Vercel runs the website and Supabase holds its database."} They handle technical details such as your internet address to do this. Festival registration happens on the university’s own Events Portal.</p></section>
    <section className="sheet"><h2>Questions and requests</h2><p>To ask what we hold about you, or to have it corrected or deleted, write to the festival team. This page was last changed on 28 December 2026.</p></section>
    <div className="actions"><SiteLink className="btn" href="/contact">Contact the team</SiteLink></div>
  </div></>;
}
