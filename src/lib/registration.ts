import { parsePortalUrl } from "@/lib/validation/portal-url";
import { formatIst } from "@/lib/time";

export type RegistrationStatus = "scheduled" | "open" | "coming_soon" | "closed" | "sold_out";
export interface RegistrationRow { status: RegistrationStatus; opens_at: string | null; closes_at: string | null; url: string; note: string }
export interface Registration {
  state: "open" | "coming_soon" | "closed" | "sold_out";
  label: string;
  detail: string;
  url: string | null;
}
interface Input {
  global: RegistrationRow | null;
  event?: RegistrationRow | null;
  /** True once the edition is over or replaced by a newer one. */
  past?: boolean;
  now?: Date;
}
const make = (state: Registration["state"], detail = "", url: string | null = null): Registration => ({
  state, detail, url,
  label: { open: "Register", coming_soon: "Coming soon", closed: "Registration closed", sold_out: "Sold out" }[state],
});

function byWindow(row: RegistrationRow, now: Date): Registration {
  if (row.status === "sold_out") return make("sold_out", row.note);
  if (row.status === "closed") return make("closed", row.note);
  if (row.status === "coming_soon") return make("coming_soon", row.opens_at ? `Opens ${formatIst(row.opens_at, "dateTime")}` : row.note);
  if (row.closes_at && now >= new Date(row.closes_at)) return make("closed", `Closed ${formatIst(row.closes_at, "dateTime")}`);
  if (row.status === "scheduled") {
    if (!row.opens_at) return make("coming_soon", row.note);
    if (now < new Date(row.opens_at)) return make("coming_soon", `Opens ${formatIst(row.opens_at, "dateTime")}`);
  }
  return make("open", row.closes_at ? `Closes ${formatIst(row.closes_at, "dateTime")}` : row.note, parsePortalUrl(row.url));
}

/**
 * The global switch is a gate: unless it is open, nothing opens. An event's own
 * "sold out" or "closed" always wins because it is the more specific fact.
 */
export function resolveRegistration({ global, event, past = false, now = new Date() }: Input): Registration {
  if (past) return make("closed", "This edition is over.");
  const g = global ? byWindow(global, now) : make("coming_soon");
  if (event === undefined) return g.state === "open" && !g.url ? make("coming_soon", "The registration link is on its way.") : g;
  const e = event ? byWindow(event, now) : make("coming_soon");
  if (e.state === "sold_out" || e.state === "closed") return e;
  if (g.state !== "open") return g;
  if (e.state !== "open") return e;
  const url = e.url ?? g.url;
  return url ? { ...e, url } : make("coming_soon", "The registration link is on its way.");
}
