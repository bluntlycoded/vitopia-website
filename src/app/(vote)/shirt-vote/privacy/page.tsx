import { file } from "@/lib/files";
import type { Metadata } from "next";
import { backend, env } from "@/lib/env";
import { InShort, Kept, Names } from "@/components/shared/Policy";
import { voteUrl } from "@/lib/vote/address";
import "../vote.css";
export const metadata: Metadata = { title: { absolute: "Privacy: the VITopia merchandise vote" }, description: "What the T-shirt and hoodie vote keeps about you, and why.", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic"; // like the voting page: its scripts carry a code that works once
/** The voting pages' own policy, apart from the website's. It describes what the code really does: change it together with shirt_voters, shirt_ballots, shirt_fights and lib/vote. */
export default function Page() {
  return <main className="vt du"><div className="du-page du-policy">
    <header>{/* eslint-disable @next/next/no-img-element -- tiny, already WebP */}<span className="vt-plate"><img src={file("/vote/logo-vitopia.webp")} alt="VITopia" width={90} height={36} /><img src={file("/vote/logo-vitap.webp")} alt="VIT-AP University" width={90} height={28} /></span>{/* eslint-enable @next/next/no-img-element */}<a href={voteUrl() ?? "/"}>Back to the vote</a></header>
    <article><h1>Privacy for the merchandise vote</h1><p>This policy covers the T-shirt and hoodie vote only. The festival website has its own.</p>
      <h2>In short</h2><InShort points={[
        { icon: "tick", title: "One vote each", text: "We use your email address to check that you belong to VIT-AP, when your batch votes, and that you vote once for a T-shirt and once for a hoodie." },
        { icon: "shut", title: "Your password stays yours", text: "Google signs you in. We never see your password, mail, files or contacts." },
        { icon: "eye", title: "Your picks are not shown", text: "The team’s dashboard shows who has voted, not what they picked." },
        { icon: "noAds", title: "No advertisements", text: "We never sell your information." }]} />
      <h2>What we keep about you</h2><Kept items={[
        { icon: "person", what: "Your email address", more: "With the number Google uses for your account.", why: "To check that you belong to VIT-AP and vote once for a T-shirt and once for a hoodie. The year in a student address tells us when your batch votes.", who: "The festival team, in the list of who has voted.", long: "As long as the result may need checking." },
        { icon: "clock", what: "The time you voted", why: "To check the result.", who: "The festival team.", long: "As long as the result may need checking." },
        { icon: "shirt", what: "Your choices", more: "Which design won each fight. They are stored apart from your email address, and a private link joins the two.", why: "To count the points. The link is there so that one vote can be deleted if there is a problem with it.", who: "You, when you sign in. The dashboard does not show them, but someone who works directly in the database could find them.", long: "As long as the result may need checking." }]} />
      <h2>What stays in your browser</h2><Kept items={[
        { icon: "cookie", what: "One cookie", more: "A small note in your browser.", why: "To keep you signed in.", who: "Only the voting pages read it.", long: "Up to 2 hours. Signing out removes it." },
        { icon: "list", what: "Fights you have not finished", why: "So you can go on after a reload.", who: "Only you.", long: "Until you close the tab." }]} />
      <h2>Good to know</h2><Names rows={[
        ["If your vote is deleted", "We record that it was deleted. You can vote again while voting is open."],
        ["Who sees the designs", "Only people who have signed in."],
        ["Who made each design", "Only the festival team sees the student’s name and registration number."]]} />
      <h2>Companies that help us</h2><p>To do their part and to stop misuse, they and we handle technical details such as your internet address.</p><Names rows={[
        ["Google", "Confirms who you are."], ["Cloudflare", "Checks that a person is voting, not a program."],
        ...(backend() === "aws" && env.ownServer() ? [["Hostinger", "Runs these pages."], ["Amazon Web Services", "Holds the database."]] as [string, string][] : backend() === "aws" ? [["Amazon Web Services", "Runs these pages and holds the database."] as [string, string]] : [["Vercel", "Runs these pages."], ["Supabase", "Holds the database."]] as [string, string][])]} />
      <h2>Questions and requests</h2><Names rows={[
        ["What you can ask", "What we hold about your vote, and to have it corrected or deleted."],
        ["Who to write to", <a key="to" href={`${env.siteUrl()}/contact`}>The festival team</a>],
        ["Last changed", "30 December 2026"]]} /></article>
  </div></main>;
}
