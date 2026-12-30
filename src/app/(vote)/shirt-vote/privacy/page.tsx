import type { Metadata } from "next";
import { backend, env } from "@/lib/env";
import { voteUrl } from "@/lib/vote/address";
import "../vote.css";
export const metadata: Metadata = { title: { absolute: "Privacy: the VITopia merchandise vote" }, description: "What the T-shirt and hoodie vote keeps about you, and why.", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic"; // like the voting page: its scripts carry a code that works once
/** The voting pages' own policy, apart from the website's. It describes what the code really does: change it together with shirt_voters, shirt_ballots, shirt_fights and lib/vote. */
export default function Page() {
  return <main className="vt du"><div className="du-page du-policy">
    <header>{/* eslint-disable @next/next/no-img-element -- tiny, already WebP */}<span className="vt-plate"><img src="/vote/logo-vitopia.webp" alt="VITopia" width={90} height={36} /><img src="/vote/logo-vitap.webp" alt="VIT-AP University" width={90} height={28} /></span>{/* eslint-enable @next/next/no-img-element */}<a href={voteUrl() ?? "/"}>Back to the vote</a></header>
    <article><h1>Privacy for the merchandise vote</h1><p>This policy covers the T-shirt and hoodie vote only. The festival website has its own.</p>
      <h2>What we receive when you sign in</h2><p>You sign in with your campus Google account. Google tells us your email address and the number it uses for your account. The year in a student address tells us when your batch votes. We never see your password, and we cannot read your mail, files or contacts.</p>
      <h2>Why we use it</h2><p>To check that you belong to VIT-AP, and to make sure each person votes once for a T-shirt and once for a hoodie. We do not use it for advertisements, and we do not sell it.</p>
      <h2>What we keep</h2><p>Your email address, that account number and the time you voted, for as long as the result may need checking. Your choices, with who won each fight, are stored apart from your email address. A private link joins the two, so that one vote can be deleted if there is a problem with it.</p>
      <h2>Who can see it</h2><p>The team’s dashboard shows the totals and who has voted. It does not show what each person picked. You see your own choices when you sign in. Someone who works directly in the database could find them.</p><p>If your vote is deleted, we record that, and you can vote again while voting is open.</p>
      <h2>In your browser</h2><p>One cookie keeps you signed in for up to two hours, and signing out removes it. Fights you have not finished stay in your own browser, so you can go on after a reload.</p>
      <h2>The designs</h2><p>Only people who have signed in see them. The name and registration number of the student who sent a design in are seen by the festival team alone.</p>
      <h2>Companies that help us</h2><p>Google confirms who you are. Cloudflare checks that a person, not a program, is voting. {backend() === "aws" ? "Amazon Web Services runs these pages and holds the database." : "Vercel runs these pages and Supabase holds the database."} They and we handle technical details such as your internet address to do this and to stop misuse.</p>
      <h2>Questions and requests</h2><p>To ask what we hold about your vote, or to have it corrected or deleted, <a href={`${env.siteUrl()}/contact`}>write to the festival team</a>. This page was last changed on 28 December 2026.</p></article>
  </div></main>;
}
