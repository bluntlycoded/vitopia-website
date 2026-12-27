/** How much 3D this device can take. "none": no graphics chip in use, so the processor would have to draw everything. "weak": the chips in cheap phones and older laptops. */
export type Gpu = "none" | "weak" | "fine";
const NONE = /swiftshader|llvmpipe|softpipe|software|basic render/i;
const WEAK = /adreno[^\d]*(?:[2-5]\d\d|6[01]\d)\b|mali-(?:4\d\d|t\d+|g(?:31|51|52|57)\b)|powervr|videocore|tegra|intel[^,]*\b(?:hd|uhd) graphics|\bgma\b|radeon(?:\(tm\))? (?:hd|r[2-5])\b|radeon(?:\(tm\))?(?: rx)?(?: vega)?(?: \d+)? graphics|geforce (?:[2-9]\d\d|gt \d|mx1)/i;
export const gpuFrom = (name: string): Gpu => (NONE.test(name) ? "none" : WEAK.test(name) ? "weak" : "fine");
let known: Gpu | undefined;
/** The home page runs in a frame of this same site: the page around it has asked already, and asking costs a tenth of a second. */
const shared = (): { __gpu?: Gpu } | null => { try { const top = window.top as (Window & { __gpu?: Gpu }) | null; void top?.document; return top as { __gpu?: Gpu } | null; } catch { return null; } };
export function gpu(): Gpu {
  if (known) return known;
  const all = shared(); if (all?.__gpu) return (known = all.__gpu);
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    if (!gl) { if (all) all.__gpu = "none"; return (known = "none"); }
    const more = gl.getExtension("WEBGL_debug_renderer_info");
    known = gpuFrom(String(gl.getParameter(more ? more.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  } catch { known = "none"; }
  if (all) all.__gpu = known;
  return known;
}
