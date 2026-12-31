import { file } from "@/lib/files";
import Image from "next/image";
import { SiteLink } from "@/components/shared/SiteContext";

/** The home page on phones: a picture of the 3D campus that leads into a walk through it (/campus-map?walk=1). */
export function CampusWalk() {
  return <section className="cw" aria-labelledby="cw">
    <h2 id="cw">Walk the campus in 3D</h2><p>Enter through the main gate, walk down the avenue and join the crowd.</p>
    <SiteLink className="cw-view" href="/campus-map?walk=1" tabIndex={-1} aria-hidden><Image src={file("/art/campus_wide.webp")} alt="" fill sizes="92vw" /></SiteLink>
    <SiteLink className="btn" href="/campus-map?walk=1">Start the walk</SiteLink>
  </section>;
}
