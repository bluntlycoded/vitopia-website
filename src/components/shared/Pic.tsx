"use client";
import Image, { type ImageProps } from "next/image";
import { isUpload, uploadAt } from "@/lib/media/sizes";
const ours = ({ src, width }: { src: string; width: number }) => uploadAt(src, width);
/** For any picture that may come from the library. Uploads get their sizes from /media itself: Next's own resizer keeps copies that everyone can open. */
export function Pic(p: Omit<ImageProps, "src"> & { src: string }) { return <Image {...p} alt={p.alt} loader={isUpload(p.src) ? ours : undefined} />; }
