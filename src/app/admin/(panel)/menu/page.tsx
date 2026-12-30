import { RecordForm } from "@/components/admin/RecordForm";
import { Denied, Head, pageUser } from "@/components/admin/server";
import type { FormValues } from "@/lib/admin/schema";
import { menuSchema } from "@/lib/content/settings";
import { asUser } from "@/lib/database/client";
import { SQL } from "@/lib/database/query";
export const metadata = { title: "Menu bar" };
export default async function Page() {
  const user = await pageUser("settings"); if (!user) return <Denied />;
  const [row] = await asUser(user.id, (sql) => sql<{ value: unknown }>(SQL`select value from public.site_settings where key = 'menu'`));
  return <><Head title="Menu bar"><p>Switch a page off to hide it from every menu: the top bar, the side menu, the Menu button, the phone bar and the foot of the page. The page itself stays on the website, and anyone with its link can open it.</p></Head>
    <RecordForm target={{ kind: "setting", key: "menu" }} values={(menuSchema.safeParse(row?.value ?? {}).data ?? menuSchema.parse({})) as FormValues} view="/" /></>;
}
