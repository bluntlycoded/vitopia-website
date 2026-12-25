export const TZ = "Asia/Kolkata";
const IST_MINUTES = 330; // India has no daylight saving, so the offset is constant.

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { timeZone: TZ, ...o });
const f = {
  day: fmt({ weekday: "short", day: "numeric", month: "short" }),
  weekday: fmt({ weekday: "long" }),
  month: fmt({ month: "long" }),
  dayMonth: fmt({ day: "numeric", month: "short" }),
  dayLong: fmt({ weekday: "long", day: "numeric", month: "long" }),
  date: fmt({ day: "numeric", month: "long", year: "numeric" }),
  time: fmt({ hour: "numeric", minute: "2-digit", hour12: true }),
  dateTime: fmt({ day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }),
};
export const formatIst = (iso: string, kind: keyof typeof f) => f[kind].format(new Date(iso));

/** "2027-02-25T09:00" typed as IST -> UTC ISO string. */
export function istToUtc(local: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number) as [number, number, number, number, number];
  const utc = new Date(Date.UTC(y, mo - 1, d, h, mi) - IST_MINUTES * 60_000);
  const back = utcToIst(utc.toISOString());
  return back === local ? utc.toISOString() : null; // rejects 31 February and the like
}
/** UTC ISO -> value for <input type="datetime-local"> in IST. */
export const utcToIst = (iso: string) => new Date(new Date(iso).getTime() + IST_MINUTES * 60_000).toISOString().slice(0, 16);
/** Calendar day in IST, as YYYY-MM-DD. */
export const istDay = (iso: string) => utcToIst(iso).slice(0, 10);

export function formatRange(start: string, end: string | null): string {
  if (!end || istDay(start) === istDay(end)) return formatIst(start, "date");
  const a = new Date(start);
  const part = (d: Date, o: Intl.DateTimeFormatOptions) => fmt(o).format(d);
  const sameMonth = istDay(start).slice(0, 7) === istDay(end).slice(0, 7);
  return sameMonth ? `${part(a, { day: "numeric" })} to ${formatIst(end, "date")}` : `${part(a, { day: "numeric", month: "long" })} to ${formatIst(end, "date")}`;
}
