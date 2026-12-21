import { AccessRow, InviteForm } from "@/components/admin/UserForms";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { asUser } from "@/lib/database/client";
import { formatIst } from "@/lib/time";
export const metadata = { title: "Users" };
export default async function Page() {
  const user = await pageUser("users"); if (!user) return <Denied />;
  const { rows, roles } = await asUser(user.id, async (sql) => ({ rows: await sql<{ id: string; name: string; email: string; role: string | null; active: boolean; created_at: string }>("select p.id, p.display_name as name, p.email, r.slug as role, p.is_active as active, p.created_at from public.profiles p left join public.roles r on r.id = p.role_id order by p.created_at"), roles: await sql<{ name: string; description: string }>("select name, description from public.roles order by name") }));
  return <><Head title="Users"><p>Only a Super Admin can give or remove access. The site always keeps at least one.</p></Head><section className="card"><h2>Invite someone</h2><InviteForm /></section>
    <div className="scroll" tabIndex={0} role="region" aria-label="Users"><table><thead><tr><th scope="col">Person</th><th scope="col">Role</th><th scope="col">Access</th><th scope="col">Added</th><th scope="col"><span className="sr-only">Save</span></th></tr></thead><tbody>{rows.map((u) => <AccessRow key={u.id + u.role + u.active} self={u.id === user.id} u={{ ...u, seen: formatIst(u.created_at, "date") }} />)}</tbody></table></div>
    <section className="card"><h2>What each role can do</h2><dl className="defs">{roles.map((r) => <div key={r.name}><dt>{r.name}</dt><dd>{r.description}</dd></div>)}</dl></section></>;
}
