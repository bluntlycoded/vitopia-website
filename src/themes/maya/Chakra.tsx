import { CHAKRA_SVG } from "./chakraArt";

/** The great chakra behind the festival's name. */
export function Chakra() { return <div className="my-chakra" aria-hidden dangerouslySetInnerHTML={{ __html: CHAKRA_SVG }} />; }
