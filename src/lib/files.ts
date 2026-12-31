import settings from "./files.json";
/**
 * Where the website's own pictures and 3D parts are kept: an address on Cloudflare, which answers for them so that they do not count towards
 * Amplify's monthly requests. Empty in files.json means this website serves them itself. The same files always stay in public/ too, and a picture that
 * cannot be reached there is asked for here instead (FALLBACK). After a change run node scripts/build-home.mjs, and upload with scripts/files-pack.mjs.
 * Not for the song and the films: Cloudflare Pages does not send parts of a file, and iPhones play nothing without that.
 * Not for /vote either, so that voting depends on this website alone. Never for /media: those pictures are the students' and are shown only to those who may see them.
 */
export const FILES_HOST: string = settings.host;
/** Pictures that have not been uploaded there yet: this website serves them itself. Empty the list once they are. */
const waiting = (url: string) => (settings.waiting as string[]).some((n) => url.startsWith(`/art/${n}.`) || url.startsWith(`/art/${n}_`));
export const file = <T extends string | undefined>(url: T): T => (FILES_HOST && url && /^\/(art|campus3d)\//.test(url) && !/\.mp4$/.test(url) && !waiting(url) ? `${FILES_HOST}${url}` : url) as T;
/** A network that blocks the address above still gets its pictures, from this website. It runs first on the page, to hear every picture that fails. */
export const FALLBACK = FILES_HOST ? `addEventListener("error",e=>{const t=e.target,h=${JSON.stringify(FILES_HOST)};if(!(t instanceof HTMLImageElement)||t.dataset.own||!(t.currentSrc||t.src).startsWith(h))return;t.dataset.own="";const p=t.parentElement;if(p&&p.tagName==="PICTURE")p.querySelectorAll("source").forEach(s=>{s.srcset=s.srcset.split(h).join("")});if(t.srcset)t.srcset=t.srcset.split(h).join("");t.src=t.src.replace(h,"")},true)` : "";
