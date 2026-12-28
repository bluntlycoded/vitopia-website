/** How much 3D this device can take. "none": no graphics chip in use, so the processor would have to draw everything. "weak": the chips in cheap phones and older laptops. */
export type Gpu = "none" | "weak" | "fine";
const NONE = /swiftshader|llvmpipe|softpipe|software|basic render/i;
const WEAK = /adreno[^\d]*(?:[2-5]\d\d|6[01]\d)\b|mali-(?:4\d\d|t\d+|g(?:31|51|52|57)\b)|powervr|videocore|tegra|intel[^,]*\b(?:hd|uhd) graphics|\bgma\b|radeon(?:\(tm\))? (?:hd|r[2-5])\b|radeon(?:\(tm\))?(?: rx)?(?: vega)?(?: \d+)? graphics|geforce (?:[2-9]\d\d|gt \d|mx1)/i;
export const gpuFrom = (name: string): Gpu => (NONE.test(name) ? "none" : WEAK.test(name) ? "weak" : "fine");
let known: Gpu | undefined;
/** The home page runs in a frame of this same site: the page around it has asked already, and asking costs a tenth of a second. */
const shared = (): { __gpu?: Gpu } | null => { try { const top = window.top as (Window & { __gpu?: Gpu }) | null; void top?.document; return top as { __gpu?: Gpu } | null; } catch { return null; } };
/** What a drawing thread found out about the chip (gpuOf, in thread-worker.js), told to this page and the one around it. */
export function tellGpu(kind: Gpu) { known = kind; const all = shared() as (Window & { __gpu?: Gpu }) | null; if (all && !all.__gpu) { all.__gpu = kind; all.dispatchEvent(new Event("vx:gpu")); } }
/** The kind of chip behind a 3D context. */
export const gpuOf = (gl: WebGL2RenderingContext | null): Gpu => { if (!gl) return "none"; const more = gl.getExtension("WEBGL_debug_renderer_info"); return gpuFrom(String(gl.getParameter(more ? more.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); };
/**
 * Asking the chip its name holds a page up while the driver starts: a third of a second on a computer, longer on a phone. Maya's home page has a drawing thread that finds out
 * without holding anything up, so the page around it waits for that answer (four seconds at most, then it asks after all). True once there is an answer or nobody to wait for.
 */
export const gpuReady = () => !!known || !!shared()?.__gpu || !document.querySelector("iframe.vx-frame") || performance.now() > 4000;
export function onGpu(tell: () => void) { addEventListener("vx:gpu", tell); const late = setTimeout(tell, Math.max(0, 4100 - performance.now())); return () => { removeEventListener("vx:gpu", tell); clearTimeout(late); }; }
export function gpu(): Gpu {
  if (known) return known;
  const all = shared(); if (all?.__gpu) return (known = all.__gpu);
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    known = gpuOf(gl);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch { known = "none"; }
  if (all) all.__gpu = known;
  return known;
}
