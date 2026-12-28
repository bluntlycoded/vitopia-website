import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { SiteLink } from "@/components/shared/SiteContext";
export const metadata: Metadata = { title: "Privacy", description: "What the VITopia website keeps about you, and why." };
/** Describes what the code really does. Change it together with the code: shirt_voters and shirt_ballots, page_views, registration_clicks, and the cookies in lib/vote and lib/auth. */
export default async function Page() {
  const site = await getSite(), kit = themeKit(site.theme);
  return <><kit.PageHead site={site} title="Privacy" /><div className="page">
    <section className="sheet"><h2>Looking around the website</h2>
      <p>You do not need an account to read this website. We count how often each page is opened each day, and how often a registration link is used and whether that was on a phone or a computer. These counts carry no names.</p>
      <p>Your itinerary and your display choices stay in your own browser. We do not show advertisements, and we do not sell your information.</p></section>
    <section className="sheet"><h2>Voting for the T-shirt and the hoodie</h2>
      <p>You sign in to vote with your campus Google account. Google tells us your email address and the number it uses for your account. We never see your password, and we cannot read your mail, files or contacts.</p>
      <p>We use this for two things only: to check that you belong to VIT-AP, and to make sure each person votes once in each vote. We keep your email address, that account number and the time you voted for as long as the result may need checking.</p>
      <p>Your choices, including who won each fight in a one-against-one round, are stored apart from your email address, with a private link between the two, so that one vote can be deleted if there is a problem with it. The team’s dashboard shows the totals and who has voted. It does not show what each person picked. Only you see your own choices, when you sign in, although someone who works directly in the database could find them. If your vote is deleted, we record that, and you can vote again while voting is open.</p>
      <p>One cookie keeps you signed in for up to two hours, and signing out removes it.</p>
      <p>Voters see the designs alone, or with a number. The name and registration number of the student who sent it in are seen by the festival team alone. Only people who have signed in see the designs.</p></section>
    <section className="sheet"><h2>The festival team’s accounts</h2><p>People who run this website have an account with their name, email address and role. They sign in with a password or with their campus Google account, from which we receive only the email address. One cookie keeps them signed in, for up to eight hours with Google. The changes they make are recorded.</p><p>We also record each try to sign in to the team’s pages: the email address, the time, and whether it worked. We never record a password. These records are deleted after 180 days.</p></section>
    <section className="sheet"><h2>Players who register for sports</h2><p>Players sign in with Google or with a code sent by email. From Google we receive only the email address. We keep the details a player enters, so that the coordinators can check them and issue tickets, and a player who has left their entries can delete them on the registration page.</p></section>
    <section className="sheet"><h2>Companies that help us</h2><p>Google confirms who you are when you sign in with it. Vercel runs the website and Supabase holds its database. When voting is open, Cloudflare checks that a person, not a program, is voting. They handle technical details such as your internet address to do this. Festival registration happens on the university’s own Events Portal.</p></section>
    <section className="sheet"><h2>Questions and requests</h2><p>To ask what we hold about you, or to have it corrected or deleted, write to the festival team. This page was last changed on 25 December 2026.</p></section>
    <div className="actions"><SiteLink className="btn" href="/contact">Contact the team</SiteLink></div>
  </div></>;
}
