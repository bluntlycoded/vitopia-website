/* Pictures for the 3D, on the page or on the drawing thread. Those with a smaller AVIF copy (scripts/pictures-avif.mjs) are asked for in that form
   first; a browser that cannot read it gets the WebP. */
let avif = null;
const TINY = 'AAAAHGZ0eXBhdmlmAAAAAG1pZjFhdmlmbWlhZgAAANZtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAACJpbG9jAAAAAERAAAEAAQAAAAAA+gABAAAAAAAAABwAAAAjaWluZgAAAAAAAQAAABVpbmZlAgAAAAABAABhdjAxAAAAAA5waXRtAAAAAAABAAAAVmlwcnAAAAA4aXBjbwAAAAxhdjFDgSACAAAAABRpc3BlAAAAAAAAABAAAAAQAAAAEHBpeGkAAAAAAwgICAAAABZpcG1hAAAAAAAAAAEAAQOBAgMAAAAkbWRhdBIACgg4DP/aQENBpDIOHEJi5OAAFgAAdX1Zu6A=';
const reads = () => avif ??= createImageBitmap(new Blob([Uint8Array.from(atob(TINY), c => c.charCodeAt(0))], { type: 'image/avif' })).then(() => true, () => false);
const get = async url => { const at = new URL(url, location.href), r = await fetch(url).catch(e => { if (at.origin === location.origin) throw e; return fetch(at.pathname); }); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.blob(); };

const early = new Map();
/** Asks for pictures ahead of time; bitmap() then finds them on their way. */
export function ahead(names, how) { for (const n of names) if (!early.has(n)) { const p = bitmap(n, { small: true, ...how }); p.catch(() => {}); early.set(n, p); } }
/** The picture as a bitmap, unpacked beside the work of whoever asked for it. small: it has an AVIF copy. */
export async function bitmap(name, { small = false, ...how } = {}) {
  const e = early.get(name); if (e) { early.delete(name); return e; }
  if (small && await reads()) try { return await createImageBitmap(await get(`/art/${name}.avif`), how); } catch { /* the WebP then */ }
  return createImageBitmap(await get(`/art/${name}.webp`), how);
}
