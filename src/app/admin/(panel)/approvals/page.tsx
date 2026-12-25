import { RequestCard, Settled } from "@/components/admin/Approvals";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { requests } from "@/lib/admin/approvals";
export const metadata = { title: "Approvals" };
export default async function Page() {
  const user = await pageUser("approvals"); if (!user) return <Denied />;
  const boss = user.role === "super_admin", { waiting, settled } = await requests(user.id);
  return <><Head title={boss ? "Approvals" : "My requests"}><p>{boss ? "Changes from everyone below a Super Admin wait here. Nothing reaches the website until you approve it." : "Changes you asked for. Each one takes effect when a Super Admin approves it."}</p></Head>
    {waiting.length ? <ul className="requests">{waiting.map((r) => <RequestCard key={r.id} r={r} boss={boss} />)}</ul> : <p className="empty">{boss ? "Nothing is waiting for you." : "Nothing is waiting."}</p>}
    {settled.length > 0 && <section className="card"><h2>Settled</h2><ul className="lines">{settled.map((r) => <Settled key={r.id} r={r} boss={boss} />)}</ul></section>}</>;
}
