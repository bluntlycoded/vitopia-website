"use client";
import { Pic } from "@/components/shared/Pic";
import Link from "@/components/shared/Link";
import { useMemo, useState } from "react";
import { setStatus } from "@/app/admin/actions";
import { ActionButton, useViewOnly } from "./Chrome";
export interface Cell { text: string; image?: string; badge?: "draft" | "published" | "archived" }
export interface TableRow { id: string; href: string; edition: string; status: string; cells: Cell[] }
/** Sort order comes from the database; search and filters run in the browser because lists stay small. */
export function RecordTable({ rows, columns, table, editions }: { rows: TableRow[]; columns: string[]; table: string; editions: string[] }) {
  const [q, setQ] = useState(""), [edition, setEdition] = useState(""), [status, setStat] = useState("");
  const look = useViewOnly(), shown = useMemo(() => rows.filter((r) => (!q || r.cells.some((c) => c.text.toLowerCase().includes(q.toLowerCase()))) && (!edition || r.edition === edition) && (!status || r.status === status)), [rows, q, edition, status]);
  return <><div className="tools"><label>Search<input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {editions.length > 1 && <label>Edition<select value={edition} onChange={(e) => setEdition(e.target.value)}><option value="">All editions</option>{editions.map((e) => <option key={e}>{e}</option>)}</select></label>}
      <label>Visibility<select value={status} onChange={(e) => setStat(e.target.value)}><option value="">Any</option><option value="draft">Drafts</option><option value="published">Published</option><option value="archived">Archived</option></select></label><span role="status">{shown.length} of {rows.length}</span></div>
    {shown.length === 0 ? <p className="empty">{rows.length ? "Nothing matches. Clear the search or filters." : look ? "Nothing here yet." : "Nothing here yet. Use the add button above."}</p> :
    <div className="scroll" tabIndex={0} role="region" aria-label="Records"><table><thead><tr>{columns.map((c) => <th key={c} scope="col">{c}</th>)}{!look && <th scope="col"><span className="sr-only">Actions</span></th>}</tr></thead>
      <tbody>{shown.map((r) => <tr key={r.id}>{r.cells.map((c, i) => <td key={i}>{c.image ? <Link href={r.href}><Pic src={c.image} alt={c.text} width={90} height={60} className="cellimg" /></Link> : c.badge ? <span className={`badge ${c.badge}`}>{c.text}</span> : i === 0 ? <Link href={r.href}>{c.text || "Untitled"}</Link> : c.text}</td>)}
        {!look && <td className="act">{r.status === "published" ? <ActionButton run={() => setStatus(table, r.id, "draft")}>Unpublish</ActionButton> : <ActionButton run={() => setStatus(table, r.id, "published")}>Publish</ActionButton>}</td>}</tr>)}</tbody></table></div>}</>;
}
