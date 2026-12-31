import { AccessRow, CoordinatorSports, InviteForm } from "@/components/admin/UserForms";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { can, SECOND_STEP, type Role } from "@/lib/auth/permissions";
import { asUser } from "@/lib/database/client";
import { formatIst } from "@/lib/time";
import { SQL } from "@/lib/database/query";
export const metadata = { title: "Users" };
export default async function Page() {
  const user = await pageUser("users"); if (!user) return <Denied />;
  const { rows, roles, sports, given, steps, free } = await asUser(user.id, async (sql) => ({ rows: await sql<{ id: string; name: string; email: string; role: string | null; active: boolean; created_at: string }>(SQL`select p.id, p.display_name as name, p.email, r.slug as role, p.is_active as active, p.created_at from public.profiles p left join public.roles r on r.id = p.role_id where p.role_id is not null or not p.is_participant order by p.created_at`), roles: await sql<{ name: string; description: string }>(SQL`select name, description from public.roles order by name`),
    sports: await sql<{ id: string; title: string }>(SQL`select e.id, e.title from public.events e join public.event_categories c on c.id = e.category_id where c.grouping = 'sports' and e.status <> 'archived' and e.edition_id = (select current_edition_id from public.site_state) order by e.sort, e.title`),
    steps: can(user.role, "users") ? await sql<{ user_id: string; state: "set" | "code" | "none" }>(SQL`select user_id, state from app.second_steps()`) : [],
    // null until the database has this choice
    free: can(user.role, "users") && (await sql<{ ok: boolean }>(SQL`select to_regprocedure('app.steps_not_needed()') is not null as ok`))[0]?.ok ? (await sql<{ id: string }>(SQL`select x as id from app.steps_not_needed() x`)).map((r) => r.id) : null,
    given: await sql<{ user_id: string; event_id: string }>(SQL`select user_id, event_id from public.coordinator_events`) }));
  const edit = can(user.role, "users"), coordinators = rows.filter((r) => r.role === "coordinator");
  return <><Head title="Users"><p>Only a Super Admin can give or remove access. The site always keeps at least one. Everyone who works in the dashboard also signs in with an authenticator app, and needs a setup code from a Super Admin to set it up.{free && " Untick Authenticator app beside someone to let them in without it. A Super Admin always needs it."}</p></Head>{edit && <section className="card"><h2>Add someone</h2><InviteForm /></section>}
    <div className="scroll" tabIndex={0} role="region" aria-label="Users"><table><thead><tr><th scope="col">Person</th><th scope="col">Role</th><th scope="col">Access</th><th scope="col">Added</th>{edit && <th scope="col"><span className="sr-only">Save</span></th>}</tr></thead><tbody>{rows.map((u) => <AccessRow key={u.id + u.role + u.active + free?.includes(u.id)} self={u.id === user.id} u={{ ...u, app: free ? !free.includes(u.id) : undefined, step: SECOND_STEP.includes(u.role as Role) ? steps.find((s) => s.user_id === u.id)?.state ?? "none" : undefined, seen: formatIst(u.created_at, "date") }} />)}</tbody></table></div>
    <section className="card" id="coordinators"><h2>Sport coordinators</h2><p>A coordinator checks IDs, confirms entries and scans tickets for the sports {edit ? "you tick here" : "listed here"}, and sees nothing else. {edit && "Add them above with the Coordinator role first."}</p>{!sports.length ? <p className="note">This year has no sports yet. {edit && "Add them under Sports, then give them out here."}</p> : coordinators.length ? <div className="stack">{coordinators.map((c) => { const mine = given.filter((g) => g.user_id === c.id).map((g) => g.event_id).filter((e) => sports.some((s) => s.id === e)); return <CoordinatorSports key={c.id + mine.join()} user={{ id: c.id, name: c.name, email: c.email }} sports={sports} mine={mine} />; })}</div> : <p className="quiet">Nobody has the Coordinator role yet.</p>}</section>
    <section className="card"><h2>What each role can do</h2><dl className="defs">{roles.map((r) => <div key={r.name}><dt>{r.name}</dt><dd>{r.description}</dd></div>)}</dl></section></>;
}
