"use client";
import { useActionState, useState } from "react";
import { inviteUser, setUserAccess } from "@/app/admin/actions";
import { ROLES, ROLE_LABELS } from "@/lib/auth/permissions";
import { ActionButton } from "./Chrome";
const Roles = () => <>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</>;
export function InviteForm() {
  const [r, act, busy] = useActionState(inviteUser, null);
  return <form action={act} className="inline"><label>Name<input name="name" required maxLength={80} />{r?.fields?.name && <small className="err">{r.fields.name}</small>}</label><label>Email<input name="email" type="email" required />{r?.fields?.email && <small className="err">{r.fields.email}</small>}</label><label>Role<select name="role" defaultValue="content_admin"><Roles /></select></label><button className="b main" disabled={busy}>Invite</button>{r && <p className={`note ${r.ok ? "good" : "bad"}`} role="status">{r.message}{r.secret && <> <code>{r.secret}</code></>}</p>}</form>;
}
export function AccessRow({ u, self }: { u: { id: string; name: string; email: string; role: string | null; active: boolean; seen: string }; self: boolean }) {
  const [role, setRole] = useState(u.role ?? ""), [active, setActive] = useState(u.active);
  return <tr><td><b>{u.name}</b>{self && " (you)"}<br />{u.email}</td><td><select aria-label={`Role for ${u.name}`} value={role} onChange={(e) => setRole(e.target.value)}><option value="">No role</option><Roles /></select></td><td><label className="check"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Can sign in</label></td><td>{u.seen}</td><td className="act"><ActionButton disabled={role === (u.role ?? "") && active === u.active} run={() => setUserAccess(u.id, role, active)} confirm={{ title: `Change access for ${u.name}?`, body: "It applies on their next click.", yes: "Change access" }}>Save</ActionButton></td></tr>;
}
