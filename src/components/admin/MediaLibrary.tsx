"use client";
import { Pic } from "@/components/shared/Pic";
import { useState } from "react";
import { deleteMedia, editMedia } from "@/app/admin/actions";
import type { MediaRow } from "@/lib/admin/data";
import { ActionButton, useViewOnly } from "./Chrome";
export function MediaCard({ m }: { m: MediaRow }) {
  const [alt, setAlt] = useState(m.alt), [credit, setCredit] = useState(m.credit), look = useViewOnly();
  return <li className="card media"><Pic src={m.url} alt={m.alt} width={m.width} height={m.height} sizes="300px" />{look ? <p>{m.alt}{m.credit && <><br /><span className="quiet">Photographer: {m.credit}</span></>}</p> : <><label>Description<input value={alt} maxLength={300} onChange={(e) => setAlt(e.target.value)} /></label><label>Photographer<input value={credit} maxLength={120} onChange={(e) => setCredit(e.target.value)} /></label></>}
    <small>{m.width} by {m.height}, {Math.round(m.bytes / 1024)} KB. {m.uses ? `Used in ${m.uses} place${m.uses > 1 ? "s" : ""}.` : "Not used yet."}</small><small className="path">{m.url}</small>
    <div className="row"><ActionButton disabled={alt === m.alt && credit === m.credit} run={() => editMedia(m.id, alt, credit)}>Save</ActionButton><ActionButton className="danger" run={() => deleteMedia(m.id)} confirm={{ title: "Delete this picture?", body: m.uses ? `It is used in ${m.uses} place${m.uses > 1 ? "s" : ""}, which will lose the picture. The file cannot be brought back.` : "The file cannot be brought back.", yes: "Delete picture" }}>Delete</ActionButton></div></li>;
}
