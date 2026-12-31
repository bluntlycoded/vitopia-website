import Link from "@/components/shared/Link";
import { notFound } from "next/navigation";
import { Pending } from "@/components/admin/Approvals";
import { RecordForm } from "@/components/admin/RecordForm";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { toForm } from "@/lib/admin/data";
import { REGISTRATION_FIELDS } from "@/lib/admin/resources";
import { emptyValues } from "@/lib/admin/schema";
import { asUser, type Row } from "@/lib/database/client";
import { SQL } from "@/lib/database/query";
export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const user = await pageUser("registration"); if (!user) return <Denied />;
  const { eventId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(eventId)) notFound();
  const [event] = await asUser(user.id, (sql) => sql<{ title: string; slug: string }>(SQL`select title, slug from public.events where id = $1`, [eventId]));
  if (!event) notFound();
  const [row] = await asUser(user.id, (sql) => sql<Row>(SQL`select * from public.registration_settings where event_id = $1`, [eventId]));
  return <><p className="crumbs"><Link href="/vitapadmins/registration">Registration</Link></p><Head title={`Registration for ${event.title}`} /><Pending user={user} targets={[`registration_settings:${eventId}`]} /><RecordForm target={{ kind: "registration", eventId }} values={row ? toForm(REGISTRATION_FIELDS, row) : emptyValues(REGISTRATION_FIELDS)} view={`/events/${event.slug}`} /></>;
}
