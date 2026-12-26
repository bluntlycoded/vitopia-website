"use client";
import type { Result } from "@/app/admin/actions";
import { useActionState, useState } from "react";
import { inviteUser, resetSecondStep, setCoordinatorSports, setUserAccess } from "@/app/admin/actions";
import { ROLES, ROLE_LABELS, type Role } from "@/lib/auth/permissions";
import { ActionButton, useConfirmed, useViewOnly } from "./Chrome";
const Roles = () => <>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</>;
export function InviteForm() {
  const confirmed = useConfirmed(), [r, act, busy] = useActionState((was: Result | null, f: FormData) => confirmed(() => inviteUser(was, f)), null);
  return <form action={act} className="inline"><label>Name<input name="name" required maxLength={80} />{r?.fields?.name && <small className="err">{r.fields.name}</small>}</label><label>Email<input name="email" type="email" required />{r?.fields?.email && <small className="err">{r.fields.email}</small>}</label><label>Role<select name="role" defaultValue="content_admin"><Roles /></select></label><button className="b main" disabled={busy}>Create account</button>{r && <p className={`note ${r.ok ? "good" : "bad"}`} role="status">{r.message}{r.secret && <> <code>{r.secret}</code></>}</p>}</form>;
}
export function AccessRow({ u, self }: { u: { id: string; name: string; email: string; role: string | null; active: boolean; seen: string; step?: boolean }; self: boolean }) {
  const [role, setRole] = useState(u.role ?? ""), [active, setActive] = useState(u.active), who = <td><b>{u.name}</b>{self && " (you)"}<br />{u.email}</td>;
  if (useViewOnly()) return <tr>{who}<td>{u.role ? ROLE_LABELS[u.role as Role] : "No role"}</td><td>{u.active ? "Can sign in" : "Switched off"}</td><td>{u.seen}</td></tr>;
  return <tr>{who}<td><select aria-label={`Role for ${u.name}`} value={role} onChange={(e) => setRole(e.target.value)}><option value="">No role</option><Roles /></select></td><td><label className="check"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Can sign in</label></td><td>{u.seen}</td><td className="act"><ActionButton disabled={role === (u.role ?? "") && active === u.active} run={() => setUserAccess(u.id, role, active)} confirm={{ title: `Change access for ${u.name}?`, body: "It applies on their next click.", yes: "Change access" }}>Save</ActionButton>{!self && u.step && <ActionButton run={() => resetSecondStep(u.id)} confirm={{ title: `Reset the authenticator app of ${u.name}?`, body: "Do this only when you are sure it is them asking, for example face to face. They are signed out, and set up a new app when they sign in again.", yes: "Reset it" }}>Reset app</ActionButton>}</td></tr>;
}
export function CoordinatorSports({ user, sports, mine }: { user: { id: string; name: string; email: string }; sports: { id: string; title: string }[]; mine: string[] }) {
  const [on, setOn] = useState(() => new Set(mine)), same = on.size === mine.length && mine.every((m) => on.has(m));
  const look = useViewOnly(), flip = (id: string) => setOn((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  return <fieldset className="sports-pick"><legend>{user.name} <span className="quiet">{user.email}</span></legend>{look && !mine.length && <p>No sports yet</p>}<div>{look ? sports.filter((s) => on.has(s.id)).map((s) => <span key={s.id}>{s.title}</span>) : sports.map((s) => <label className="check" key={s.id}><input type="checkbox" checked={on.has(s.id)} onChange={() => flip(s.id)} /> {s.title}</label>)}</div><ActionButton className="main" disabled={same} run={() => setCoordinatorSports(user.id, [...on])}>Save sports</ActionButton></fieldset>;
}
