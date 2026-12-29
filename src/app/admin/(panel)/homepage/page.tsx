import { Pending } from "@/components/admin/Approvals";
import { RecordForm } from "@/components/admin/RecordForm";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { homepageSchema } from "@/lib/content/settings";
import { asUser } from "@/lib/database/client";
import type { FormValues } from "@/lib/admin/schema";
import { SQL } from "@/lib/database/query";
export const metadata = { title: "Homepage" };
export default async function Page() {
  const user = await pageUser("homepage"); if (!user) return <Denied />;
  const [row] = await asUser(user.id, (sql) => sql<{ value: unknown }>(SQL`select value from public.site_settings where key = 'homepage'`));
  return <><Head title="Homepage"><p>Words and sections on the front page. All three themes use them.</p></Head><Pending user={user} targets={["site_settings:homepage"]} /><RecordForm target={{ kind: "setting", key: "homepage" }} values={(homepageSchema.safeParse(row?.value ?? {}).data ?? homepageSchema.parse({})) as FormValues} view="/" /></>;
}
