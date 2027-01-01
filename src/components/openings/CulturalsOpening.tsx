import type { CSSProperties } from "react";
import { file } from "@/lib/files";
import { Opening, Tally } from "./Opening";

/** The blades of the fan, all from the culturals of VITopia 2026: the file in public/art/site26, what it shows, and where in the picture the performer stands. */
const BLADES: [string, string, string][] = [
  ["classical-dance", "Classical dance", "36% 50%"], ["western-dance", "Solo dance", "54% 50%"], ["v-glam-girls-traditional", "Fashion", "48% 40%"], ["bands-western", "Band", "72% 40%"], ["stand-up", "Stand-up comedy", "60% 40%"], ["classical-group", "Group dance", "56% 60%"], ["v-glam-boys-western", "Fashion", "46% 40%"], ["bands-classic", "Classical band", "86% 60%"],
  ["nukkad-natak", "Street play", "22% 60%"], ["v-glam-girls-western", "Fashion", "56% 40%"], ["a-cappella", "A cappella", "46% 40%"], ["classical-rhythm", "Classical music", "40% 40%"], ["western-rhythm", "Singing", "50% 30%"], ["v-glam-boys-traditional", "Fashion", "46% 40%"], ["western-group", "Western dance", "50% 50%"],
];

/** A dancer's fan, open to a half circle in front of Central Block. It is a whole wheel of photographs that rolls on; the lower half is never seen, and at both ends a blade melts into the night. */
export function CulturalsOpening({ dates, numbers }: { dates: string | null; numbers: [string, string][] }) {
  return <Opening page="culturals" title="Culturals" ratio={[1849, 540]} dates={dates} foot={<Tally of={numbers} />}>
    <div className="op-fan"><ul aria-label="Photographs from the culturals of VITopia 2026">{BLADES.map(([f, name, at], i) => <li key={f} style={{ "--n": i } as CSSProperties}><figure><img src={file(`/art/site26/${f}.webp`)} alt="" width={600} height={900} fetchPriority="low" decoding="async" draggable={false} style={{ objectPosition: at }} suppressHydrationWarning /><figcaption>{name}</figcaption></figure></li>)}</ul></div>
    <p className="op-when">On stage at VITOPIA 2026</p>
  </Opening>;
}
