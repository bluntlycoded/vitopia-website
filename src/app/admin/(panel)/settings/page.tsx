import { RecordForm } from "@/components/admin/RecordForm";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { generalSchema } from "@/lib/content/settings";
import { asUser } from "@/lib/database/client";
import type { FormValues } from "@/lib/admin/schema";
import { SQL } from "@/lib/database/query";
export const metadata = { title: "Website settings" };
export default async function Page() {
  const user = await pageUser("settings"); if (!user) return <Denied />;
  const [row] = await asUser(user.id, (sql) => sql<{ value: unknown }>(SQL`select value from public.site_settings where key = 'general'`));
  return <><Head title="Website settings" /><RecordForm target={{ kind: "setting", key: "general" }} values={(generalSchema.safeParse(row?.value ?? {}).data ?? generalSchema.parse({})) as FormValues} /></>;
}
