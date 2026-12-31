import Link from "@/components/shared/Link";
import { notFound } from "next/navigation";
import { ThemeEditor } from "@/components/admin/ThemeEditor";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { loadMedia } from "@/lib/admin/data";
import { can } from "@/lib/auth/permissions";
import { asUser } from "@/lib/database/client";
import { readThemeConfig } from "@/lib/theme/config";
import { THEMES, isThemeSlug } from "@/lib/theme/definitions";
import { SQL } from "@/lib/database/query";
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const user = await pageUser("themes"); if (!user) return <Denied />;
  const { slug } = await params;
  if (!isThemeSlug(slug)) notFound();
  const [row] = await asUser(user.id, (sql) => sql<{ config: unknown; draft_config: unknown; updated_at: string }>(SQL`select ts.config, ts.draft_config, ts.updated_at from public.theme_settings ts join public.themes t on t.id = ts.theme_id where t.slug = $1`, [slug]));
  return <><p className="crumbs"><Link href="/vitapadmins/themes">Theme Manager</Link></p><Head title={can(user.role, "themes") ? `Customise ${THEMES[slug].name}` : `${THEMES[slug].name} settings`} /><ThemeEditor key={row!.updated_at} slug={slug} initial={readThemeConfig(row!.draft_config ?? row!.config)} hasDraft={!!row!.draft_config} stamp={row!.updated_at} media={await loadMedia(user.id)} /></>;
}
