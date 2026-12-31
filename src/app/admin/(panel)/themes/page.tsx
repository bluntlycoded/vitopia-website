import Link from "@/components/shared/Link";
import { ActionButton } from "@/components/admin/Chrome";
import { ThemeFrame } from "@/components/admin/ThemeFrame";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { can } from "@/lib/auth/permissions";
import { asUser } from "@/lib/database/client";
import { formatIst } from "@/lib/time";
import { activateTheme, restorePreviousTheme, restoreThemeConfig } from "../../actions";
import { SQL } from "@/lib/database/query";
export const metadata = { title: "Theme Manager" };
const ACT: Record<string, string> = { activate: "Switched to", restore: "Went back to", customise: "Published settings for", reset: "Reset", restore_config: "Restored settings for" };
export default async function Page() {
  const user = await pageUser("themes"); if (!user) return <Denied />;
  const { themes, state, history } = await asUser(user.id, async (sql) => ({
    themes: await sql<{ id: string; slug: string; name: string; description: string; palette: string[]; draft: boolean; updated_at: string }>(SQL`select t.id, t.slug, t.name, t.description, t.palette, ts.draft_config is not null as draft, ts.updated_at from public.themes t join public.theme_settings ts on ts.theme_id = t.id order by t.sort`),
    state: (await sql<{ active_theme_id: string; previous_theme_id: string | null }>(SQL`select active_theme_id, previous_theme_id from public.site_state`))[0]!,
    history: await sql<{ id: string; action: string; theme: string; name: string | null; created_at: string; can: boolean }>(SQL`select h.id, h.action, t.name as theme, p.display_name as name, h.created_at, h.config_before is not null as can from public.theme_history h join public.themes t on t.id = h.theme_id left join public.profiles p on p.id = h.actor_id order by h.created_at desc limit 20`) }));
  const prev = themes.find((t) => t.id === state.previous_theme_id);
  return <><Head title="Theme Manager" action={prev && <ActionButton run={restorePreviousTheme} confirm={{ title: `Go back to ${prev.name}?`, body: "Every visitor gets it within seconds.", yes: `Go back to ${prev.name}` }}>Go back to {prev.name}</ActionButton>}><p>One theme is live for everyone. Previewing one changes nothing for visitors.</p></Head>
    <ul className="themes">{themes.map((t) => { const live = t.id === state.active_theme_id; return <li key={t.id} data-live={live}><ThemeFrame slug={t.slug} name={t.name} stamp={t.updated_at} /><div className="meta"><h2>{t.name}{live && <span className="badge published">Live now</span>}{t.draft && <span className="badge draft">Unpublished settings</span>}</h2><p>{t.description}</p><div className="swatches" aria-label={`${t.name} palette`} role="img">{t.palette.map((c) => <i key={c} style={{ background: c }} />)}</div>
      <div className="row">{live ? null : <ActionButton className="main" run={activateTheme.bind(null, t.slug)} confirm={{ title: `Switch the site to ${t.name}?`, body: "Every visitor gets it within seconds. You can go back at any time.", yes: `Activate ${t.name}` }}>Activate</ActionButton>}<a className="b" href={`/preview/${t.slug}`} target="_blank">Preview</a><Link className="b" href={`/vitapadmins/themes/${t.slug}`}>{can(user.role, "themes") ? "Customise" : "Settings"}</Link></div></div></li>; })}</ul>
    <section className="card"><h2>History</h2>{history.length ? <ul className="lines">{history.map((h) => <li key={h.id}><span>{ACT[h.action]} <b>{h.theme}</b> <span className="quiet">by {h.name ?? "someone"}, {formatIst(h.created_at, "dateTime")}</span></span>{h.can && <ActionButton run={restoreThemeConfig.bind(null, h.id)} confirm={{ title: "Restore the earlier settings?", body: `${h.theme} returns to how it looked before this change.`, yes: "Restore" }}>Undo this change</ActionButton>}</li>)}</ul> : <p>Theme changes will be listed here.</p>}</section></>;
}
