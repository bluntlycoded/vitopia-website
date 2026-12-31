import Image, { type ImageProps } from "next/image";
import { isUpload, uploadAt } from "@/lib/media/sizes";
/** Twice the width a picture is shown at, for sharp screens, and never above 1200: width is often that of the original. */
const wide = (p: Pick<ImageProps, "sizes" | "width">) => Math.min(1200, 2 * (Number(/^(\d+)px$/.exec(p.sizes ?? "")?.[1] ?? p.width) || 600));
/**
 * For any picture that may come from the library. Uploads get their size from /media itself: Next's own resizer keeps copies that everyone can open, and on
 * AWS it is switched off (next.config.ts), which would send every upload at its full size.
 */
export function Pic(p: Omit<ImageProps, "src"> & { src: string }) {
  return isUpload(p.src) ? <Image {...p} alt={p.alt} src={uploadAt(p.src, wide(p))} unoptimized /> : <Image {...p} alt={p.alt} />;
}
