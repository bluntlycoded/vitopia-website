import { FILES_HOST } from "@/lib/files";
import { isUpload, uploadAt } from "@/lib/media/sizes";
/** Picture widths: on the rack, in a spotlight, and in the close view. */
export const RACK = 384, SPOT = 640, CLOSE = 1200;
export const pictureUrl = (url: string, w: number) => isUpload(url) ? uploadAt(url, w) : url.startsWith("/vote/") || FILES_HOST ? url /* already the right size, or nothing here resizes it (next.config.ts) */ : `/_next/image?url=${encodeURIComponent(url)}&w=${w}&q=${w > 700 ? 85 : 75}`;
