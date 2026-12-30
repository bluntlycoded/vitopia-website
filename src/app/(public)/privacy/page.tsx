import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { CONVENOR_MAIL } from "@/components/shared/People";
import { backend } from "@/lib/env";
import { portalUrl } from "@/lib/portal";
import { themeKit } from "@/themes/registry";
import { InShort, Kept, Names } from "@/components/shared/Policy";
import { SiteLink } from "@/components/shared/SiteContext";
export const metadata: Metadata = { title: "Privacy", description: "What the VITopia website keeps about you, and why." };
/** Describes what the code really does. Change it together with the code: page_views, registration_clicks, and the cookies in lib/auth. The vote has a policy of its own: app/(vote)/shirt-vote/privacy. */
export default async function Page() {
  const site = await getSite(), kit = themeKit(site.theme);
  return <><kit.PageHead site={site} title="Privacy" /><div className="page policy">
    <section className="sheet"><h2>In short</h2><InShort points={[
      { icon: "eye", title: "Look around freely", text: "You need no account, and we do not ask who you are." },
      { icon: "noAds", title: "No advertisements", text: "We never sell your information." },
      { icon: "card", title: "No payments here", text: "We never ask for card details or your university password." },
      { icon: "mail", title: "Ask us any time", text: "Write to us to see, correct or delete what we hold about you." }]} /></section>
    <section className="sheet"><h2>Looking around the website</h2><Kept items={[
      { icon: "count", what: "How often each page is opened", more: "A daily number for each page. It carries no names.", why: "To know which pages people use.", who: "The festival team.", long: "We keep the totals. They cannot be traced to you." },
      { icon: "phone", what: "How often a registration link is used", more: "The event, the page and the time, and whether it was a phone or a computer. No names.", why: "To know which events people want to join.", who: "The festival team.", long: "We keep the totals. They cannot be traced to you." },
      { icon: "list", what: "Your itinerary and display choices", more: "For example the events you saved, or the song being on or off.", why: "So they are still there when you come back.", who: "Only you. They stay in your own browser.", long: "Until you clear your browser’s data." }]} /></section>
    <section className="sheet"><h2>Registering for events</h2><Names rows={[
      ["Where it happens", <>On the university’s own Events Portal, <a href="https://events.vitap.ac.in" target="_blank" rel="noopener noreferrer">events.vitap.ac.in</a>. You sign in and pay there, not here.</>],
      ["Who looks after it", "The Events Portal looks after the details you enter there. They do not come to this website."]]} />
      {portalUrl() && <><h3>The sports registration desk</h3><p>The sports coordinators have a desk at a separate address, for players who are sent there. This website does not link to it.</p><Kept items={[
        { icon: "trophy", what: "The details a player enters", more: "And the email address they sign in with, using Google or a code sent by email.", why: "So the coordinators can check them and issue tickets.", who: "The sports coordinators and the main administrators.", long: "Until they are deleted. A player who has left their entries can delete them there." }]} /></>}</section>
    <section className="sheet"><h2>The festival team’s accounts</h2><p>This part is only about the people who run this website.</p><Kept items={[
      { icon: "person", what: "Name, email address and role", more: "With Google sign-in, we receive only the email address.", why: "To let the right people in, to the right pages.", who: "The festival team.", long: "Until the account is deleted." },
      { icon: "clock", what: "Each try to sign in", more: "The email address, the time and whether it worked. Never the password.", why: "To notice someone trying to break in.", who: "The main administrators.", long: "Up to 180 days." },
      { icon: "tick", what: "The changes they make", why: "To see who changed what, and to put mistakes right.", who: "The main administrators.", long: "Until a main administrator clears them." },
      { icon: "cookie", what: "One cookie", more: "A small note in the browser.", why: "To keep them signed in.", who: "Only this website reads it.", long: `Up to 8 hours with Google${backend() === "aws" ? ", or 7 days with a password" : ""}. Signing out removes it.` }]} /></section>
    <section className="sheet"><h2>Companies that help us</h2><p>To do their part, they handle technical details such as your internet address.</p><Names rows={[
      ...(backend() === "aws" ? [["Amazon Web Services", "Runs this website and holds its database."] as [string, string]] : [["Vercel", "Runs this website."], ["Supabase", "Holds its database."]] as [string, string][]),
      ["Google", "Confirms who a person is, when they choose to sign in with it."], ["YouTube", "Plays the videos and the song on this website."]]} /></section>
    <section className="sheet"><h2>Questions and requests</h2><Names rows={[
      ["What you can ask", "What we hold about you, and to have it corrected or deleted."],
      ["Who to write to", <>The convenor of the festival, <a href={`mailto:${CONVENOR_MAIL}`}>{CONVENOR_MAIL}</a></>],
      ["Last changed", "30 December 2026"]]} /></section>
    <div className="actions"><SiteLink className="btn" href="/contact">Contact the team</SiteLink></div>
  </div></>;
}
