export const ROLES = ["super_admin", "event_admin", "media_admin", "content_admin", "coordinator", "radio_coordinator"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Admin", event_admin: "Event Admin", media_admin: "Media Admin", content_admin: "Content Admin", coordinator: "Coordinator", radio_coordinator: "Radio Coordinator",
};

/** Areas of the dashboard and who may change them. RLS enforces the same rules in the database. */
export const AREAS = {
  themes: [], users: [], settings: [], activity: [],
  homepage: ["content_admin"], editions: ["content_admin"], announcements: ["content_admin"], faqs: ["content_admin"],
  contacts: ["content_admin"], team: ["content_admin"], accommodation: ["content_admin"], transportation: ["content_admin"],
  events: ["event_admin"], categories: ["event_admin"], artists: ["event_admin"], schedule: ["event_admin"], registration: ["event_admin"],
  sponsors: ["content_admin", "media_admin"], merchandise: ["content_admin", "media_admin"], shirts: ["content_admin", "media_admin"], gallery: ["media_admin"], media: ["media_admin"],
  overview: ["event_admin", "media_admin", "content_admin"], entries: ["event_admin", "coordinator"], radio: ["content_admin", "radio_coordinator"],
  publishing: ["event_admin", "media_admin", "content_admin"], analytics: ["event_admin", "media_admin", "content_admin"],
} as const satisfies Record<string, readonly Role[]>;
export type Area = keyof typeof AREAS;

/** General staff. Coordinators are not: they get no drafts, previews or uploads. */
export const isOrganiser = (role: Role | null | undefined) => !!role && role !== "coordinator" && role !== "radio_coordinator";
/** Who the dashboard opens for. Sport coordinators work in the sports portal; a radio coordinator gets the Radio updates page alone. */
export const usesDashboard = (role: Role | null | undefined) => isOrganiser(role) || role === "radio_coordinator";

export function can(role: Role | null | undefined, area: Area): boolean {
  if (!role) return false;
  return role === "super_admin" || (AREAS[area] as readonly Role[]).includes(role);
}
