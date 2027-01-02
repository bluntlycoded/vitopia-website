import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { CONVENOR_MAIL } from "@/components/shared/People";
import { backend, env } from "@/lib/env";
import { FILES_HOST } from "@/lib/files";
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
    {portalUrl() && <section className="sheet"><h2>The sports registration desk</h2><p>The sports coordinators have a desk at a separate address, for players who are sent there. This website does not link to it.</p><Kept items={[
        { icon: "person", what: "Who the player is", more: "Full name, date of birth, gender, phone number, university, college ID number, and the email address they sign in with. We never ask for an Aadhaar number or a copy of an ID.", why: "To check who is playing, place them in the right events and contact them about their matches.", who: "The coordinators of their sports and the administrators. Teammates see only the name and whether the ID is checked.", long: "Until they are deleted. A player who has left their entries can delete them there." },
        { icon: "phone", what: "A parent or guardian, for players under 18", more: "Their name and phone number, and that they agreed.", why: "A player under 18 needs their agreement, and the coordinators can reach them.", who: "The coordinators of the player’s sports and the administrators.", long: "As long as the player’s own details." },
        { icon: "trophy", what: "Entries and tickets", more: "The sport, the team, the payment reference if there is one, and when a ticket was used.", why: "To confirm the entry and let the right players in.", who: "The team, the coordinators of that sport and the administrators. In the team, only the captain sees the payment reference.", long: "Until they are deleted." }]} /></section>}
    <section className="sheet"><h2>The festival team’s accounts</h2><p>This part is only about the people who run this website.</p><Kept items={[
      { icon: "person", what: "Name, email address and role", more: "With Google sign-in, we receive only the email address.", why: "To let the right people in, to the right pages.", who: "The festival team.", long: "Until the account is deleted." },
      { icon: "clock", what: "Each try to sign in", more: "The email address, the time and whether it worked. Never the password.", why: "To notice someone trying to break in.", who: "The main administrators.", long: "180 days in the list. A protected copy that nobody can change stays for at least a year." },
      { icon: "tick", what: "The changes they make", why: "To see who changed what, and to put mistakes right.", who: "The main administrators.", long: "Until a main administrator clears the list. A protected copy that nobody can change stays for at least a year." },
      { icon: "cookie", what: "One cookie", more: "A small note in the browser.", why: "To keep them signed in.", who: "Only this website reads it.", long: `Up to 8 hours with Google${backend() === "aws" ? ", or 7 days with a password" : ""}. Signing out removes it.` }]} /></section>
    <section className="sheet"><h2>Companies that help us</h2><p>To do their part, they handle technical details such as your internet address.</p><Names rows={[
      ...(backend() === "aws" && env.ownServer() ? [["Hostinger", "Runs this website."], ["Amazon Web Services", "Holds its database."]] as [string, string][] : backend() === "aws" ? [["Amazon Web Services", "Runs this website and holds its database."] as [string, string]] : [["Vercel", "Runs this website."], ["Supabase", "Holds its database."]] as [string, string][]),
      ...(FILES_HOST ? [["Cloudflare", "Sends most of the pictures on this website."] as [string, string]] : []),
      ["Google", "Confirms who a person is, when they choose to sign in with it."], ["YouTube", "Shows the festival’s films, and pictures from them on some sports pages."]]} /></section>
    <section className="sheet"><h2>Questions and requests</h2><Names rows={[
      ["What you can ask", "What we hold about you, and to have it corrected or deleted."],
      ["Who to write to", <>The convenor of the festival, <a href={`mailto:${CONVENOR_MAIL}`}>{CONVENOR_MAIL}</a></>],
      ["Last changed", "2 January 2027"]]} /></section>
    <div className="actions"><SiteLink className="btn" href="/contact">Contact the team</SiteLink></div>
  </div></>;
}
