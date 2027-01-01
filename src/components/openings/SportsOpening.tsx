import type { CSSProperties } from "react";
import { file } from "@/lib/files";
import { Opening, Tally } from "./Opening";

/** From the organisers' poster of the Sports Fiesta. */
const NUMBERS: [string, string][] = [["19", "sports"], ["91", "competitions"], ["9", "days"], ["₹15 lakh+", "worth rewards"]];
/** The ring of photographs, all from the sports of VITopia 2026: the file in public/art/site26, what it shows, and how far down the picture its middle is. */
const RING: [string, string, number][] = [
  ["football-men", "Football", 50], ["volleyball-men", "Volleyball", 40], ["running-women", "Running", 40], ["cricket-men", "Cricket", 60], ["basketball-men", "Basketball", 50], ["shot-put-women", "Shot Put", 45], ["badminton-singles-men", "Badminton", 45], ["kho-kho-men", "Kho-Kho", 50],
  ["throwball-women", "Throwball", 45], ["long-jump-women", "Long Jump", 45], ["kabaddi-men", "Kabaddi", 55], ["table-tennis-singles-men", "Table Tennis", 45], ["volleyball-women", "Volleyball", 45], ["running-men", "Running", 45], ["badminton-doubles-women", "Badminton", 45], ["shot-put-men", "Shot Put", 45],
];

/** A night match in front of Central Block, with last year's games on a ring of screens round the pitch. */
export function SportsOpening({ dates }: { dates: string | null }) {
  return <Opening page="sports" title="Sports" ratio={[1298, 540]} dates={dates} foot={<Tally of={NUMBERS} />} lines={<><path d="M0 26H1440M610 26 420 400M830 26 1020 400" /><ellipse cx="720" cy="200" rx="250" ry="66" /></>}>
    <ul className="op-ring" aria-label="Photographs from the sports of VITopia 2026">{RING.map(([f, name, y], i) => <li key={f} style={{ "--i": i } as CSSProperties}><figure><img src={file(`/art/site26/${f}.webp`)} alt="" width={600} height={900} fetchPriority="low" decoding="async" draggable={false} style={{ objectPosition: `50% ${y}%` }} suppressHydrationWarning /><figcaption>{name}</figcaption></figure></li>)}</ul>
    <p className="op-when">On the ground at VITOPIA 2026</p>
  </Opening>;
}
