/* One download per file for the 3D campus: the campus, the festival and the crowd all ask here, so a file
   fetched early (warm) is the same one used later, and everything can start downloading at once. */
const pre = new Map();
export const grab = u => { if (!pre.has(u)) pre.set(u, fetch(u).catch(e => { const at = new URL(u, location.href); if (at.origin === location.origin) throw e; return fetch(at.pathname); }).then(r => { if (!r.ok) throw new Error(u); return r.blob(); }).catch(e => { pre.delete(u); throw e; })); return pre.get(u); };
