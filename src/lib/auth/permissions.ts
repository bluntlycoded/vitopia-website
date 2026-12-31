export const ROLES = ["super_admin", "admin", "event_admin", "media_admin", "content_admin", "viewer", "coordinator", "radio_coordinator"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Admin", admin: "Admin", event_admin: "Event Admin", media_admin: "Media Admin", content_admin: "Content Admin", viewer: "Viewer (live tracker only)", coordinator: "Coordinator", radio_coordinator: "Radio Coordinator",
};

/**
 * Areas of the dashboard and who may change them. RLS enforces the same rules in the database. A viewer is in none of them: see seesLive.
 * An Admin works in every area that has a name in its list; the empty ones belong to Super Admins alone.
 * "Change" means "ask for a change" for everyone below a Super Admin: see lib/admin/approvals.
 */
export const AREAS = {
  themes: [], users: [], settings: [], activity: [],
  homepage: ["content_admin"], editions: ["content_admin"], announcements: ["content_admin"], faqs: ["content_admin"],
  contacts: ["content_admin"], team: ["content_admin"], accommodation: ["content_admin"], transportation: ["content_admin"],
  events: ["event_admin"], categories: ["event_admin"], artists: ["event_admin"], schedule: ["event_admin"], registration: ["event_admin"],
  sponsors: ["content_admin", "media_admin"], merchandise: ["content_admin", "media_admin"], shirts: ["content_admin", "media_admin"], gallery: ["media_admin"], media: ["media_admin"],
  overview: ["event_admin", "media_admin", "content_admin"], entries: ["event_admin", "coordinator"], radio: ["content_admin", "radio_coordinator"],
  approvals: ["event_admin", "media_admin", "content_admin", "radio_coordinator"], publishing: ["event_admin", "media_admin", "content_admin"], analytics: ["event_admin", "media_admin", "content_admin"],
} as const satisfies Record<string, readonly Role[]>;
export type Area = keyof typeof AREAS;

/** Who may change something in this area. */
export function can(role: Role | null | undefined, area: Area): boolean {
  if (!role) return false;
  return role === "super_admin" || (role === "admin" && AREAS[area].length > 0) || (AREAS[area] as readonly Role[]).includes(role);
}
/** Who may open its page. A viewer opens none of them: they have the live tracker alone. */
export const canView = (role: Role | null | undefined, area: Area) => can(role, area);
/** Whose numbers are on the live tracker. A viewer gets them all, except the sports portal's entries and the requests, which name players. */
export const seesLive = (role: Role | null | undefined, area: Area) => (role === "viewer" ? area !== "entries" && area !== "approvals" : can(role, area));
/** Who the dashboard opens for. Sport coordinators work in the sports portal; a radio coordinator gets the Radio updates page alone, and a viewer the live tracker (homeOf). */
export const usesDashboard = (role: Role | null | undefined) => canView(role, "overview") || role === "radio_coordinator";
/** Where someone goes who has no dashboard. */
export const homeOf = (role: Role | null | undefined) => (role === "viewer" ? "/vitapadmins/live" : "/vitapadmins/no-access");
/** Who signs in with an authenticator app as well. The database has the same list and enforces it (app.needs_second_step). A Super Admin can let single people in without it, on the Users page (app.step_needed). */
export const SECOND_STEP: readonly Role[] = ["super_admin", "admin", "event_admin", "media_admin", "content_admin", "viewer"];
/** Whose changes wait until a Super Admin approves them. */
export const asksFirst = (role: Role | null | undefined) => !!role && role !== "super_admin" && role !== "viewer";
