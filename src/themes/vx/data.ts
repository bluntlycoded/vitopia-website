import { festivalDays } from "@/components/shared/FestivalDays";
import { FIGURE_FOR, figureText } from "@/components/shared/Figures";
import { splitTitle } from "@/themes/maya/cards";
import { categoryOf, mediaOf, programmeEvents, registrationFor, type Site } from "@/lib/content/site";
import { groupByDay } from "@/lib/content/queries";
import { olderSite } from "@/lib/env";
import { ruleBook } from "@/lib/rule-book";
import { formatIst, istDay } from "@/lib/time";

/**
 * What the home page shows from the dashboard, in the shape its page builder (vendor/vitopia-home/src/data.js) expects.
 * Anything the dashboard does not have yet is left out, and the page keeps its own text for it or leaves that part out.
 * Its templates put these values into HTML as they are, so every text from the dashboard is escaped here.
 */
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const KIND: Record<string, string> = { sports: "sports", cultural: "stage", pro_show: "stage", ceremony: "fest", other: "fest" };
const part = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...o }).format(new Date(iso));
const FIG: [RegExp, string][] = [[/rhythm|music|band|sing/i, "band"], [/glam|fashion|ramp/i, "glam"], [/stand|comedy|mic/i, "mic"], [/natak|street|drama|theatre/i, "natak"], [/step|dance/i, "dance"]];
const name = (t: string) => t.replace(/\s*\((Wo)?men\)$/i, "").replace(/\s*\(Mixed\)$/i, "");

export function homeData(site: Site) {
  const { current, general, homepage: h } = site, out: Record<string, unknown> = {};

  // dates, the countdown and the three day cards
  if (current?.starts_at && (current.dates_confirmed || current.dates_tentative)) {
    const start = current.starts_at, end = current.ends_at ?? start, days: string[] = [];
    for (let t = new Date(istDay(start) + "T12:00:00Z"); istDay(t.toISOString()) <= istDay(end); t = new Date(t.getTime() + 864e5)) days.push(t.toISOString());
    const same = istDay(start).slice(0, 7) === istDay(end).slice(0, 7), d1 = part(start, { day: "numeric" }), d2 = part(end, { day: "numeric" });
    const month = part(end, { month: "long" }), mon = part(end, { month: "short" }), year = part(end, { year: "numeric" });
    out.START = start; out.DAYS = days.length;
    out.DATES = days.length === 1 ? `${d1} ${month} ${year}` : same ? `${d1}–${d2} ${month} ${year}` : `${part(start, { day: "numeric", month: "long" })} – ${d2} ${month} ${year}`;
    out.DATES_SHORT = days.length === 1 ? `${d1} ${mon} ${year}` : same ? `${d1}–${d2} ${mon} ${year}` : `${part(start, { day: "numeric", month: "short" })} – ${d2} ${mon} ${year}`;
    out.MONTH = `${month} ${year}`;
    out.DAYLIST = days.map((d) => [part(d, { day: "numeric" }), part(d, { weekday: "short" })]);
    out.COUNT_TITLE = `${WORDS[days.length] ?? days.length} day${days.length === 1 ? "" : "s"} in ${same ? month : part(start, { month: "long" })}`;
  }

  // the numbers and the loop of event names come from the events on this site
  const events = programmeEvents(site).filter((e) => e.status === "published"), group = (g: string[]) => events.filter((e) => g.includes(categoryOf(site, e)?.grouping));
  const sports = group(["sports"]), stage = group(["cultural_prime", "cultural_non_prime"]);
  out.COUNTS = { sports: sports.length >= 90 || !sports.length ? [sports.length, ""] : [90, "+"] /* the organisers' own number for 2027; the list so far is shorter */, stage: [stage.length, ""] };
  // the sports are played before the festival: both dates stand side by side near the top. Left out while either is not known.
  const f = festivalDays(site), day = (iso: string, month = false) => part(iso, month ? { day: "numeric", month: "short" } : { day: "numeric" });
  if (f?.sports && f.from && f.to && current?.starts_at) {
    const both = (a: string, b: string) => istDay(a) === istDay(b) ? day(a) : istDay(a).slice(0, 7) === istDay(b).slice(0, 7) ? `${day(a)}–${day(b)}` : `${day(a, true)} – ${day(b)}`, end = current.ends_at ?? current.starts_at, mon = (iso: string) => part(iso, { month: "short" });
    out.KEYDATES = [{ kind: "sport", go: "/sports", title: "Sports", days: both(f.from, f.to), month: mon(f.to), long: f.sports, says: `${(out.COUNTS as { sports: [number, string] }).sports.join("")} events on the VIT-AP grounds and courts`, pose: figureText("kicker") },
      { kind: "fest", go: "/schedule", title: "Main festival", days: both(current.starts_at, end), month: mon(end), long: f.main, says: "Culturals, Vasudaikam and the pro shows", pose: figureText("dancer") }];
  }
  const own = site.schedule.filter((s) => s.edition_id === current?.id);
  out.SHOWS = groupByDay(own.filter((s) => s.kind === "pro_show"));
  if (events.length) out.MARQUEE = [...new Set([...sports, ...stage].map((e) => esc(name(e.title))))];
  // the at-a-glance lists: sports by category, and the cultural categories as arches
  const cats = (g: string, list: typeof events) => site.categories.filter((c) => c.grouping === g).map((c) => ({ c, rows: [...new Set(list.filter((e) => e.category_id === c.id).map((e) => name(e.title)))] })).filter((x) => x.rows.length);
  // each category in one line: its drawing, how many events it has, and the first few names
  const line = (c: (typeof site.categories)[number], root: string, list: typeof events) => { const mine = list.filter((e) => e.category_id === c.id), names = [...new Set(mine.map((e) => esc(splitTitle(e.title).name)))], more = names.length - 2;
    return { cat: esc(c.slug), href: `${root}?category=${encodeURIComponent(c.slug)}`, n: mine.length, pose: figureText(FIGURE_FOR[c.slug] ?? "actor"), names: more > 1 ? `${names.slice(0, 2).join(", ")} and ${more} more` : names.join(", ") }; };
  if (sports.length) out.SPORTS = cats("sports", sports).map(({ c, rows }) => ({ ...line(c, "/sports", sports), title: esc(c.name), rows: rows.map((r) => [esc(r)]) }));
  if (stage.length) out.STAGE = cats("cultural_prime", stage).map(({ c, rows }) => ({ ...line(c, "/culturals", stage), title: esc(c.name), blurb: esc(c.description || rows.join(", ")), fig: FIG.find(([re]) => re.test(c.name + " " + c.description))?.[1] ?? "dance", rows: rows.map((r) => [esc(r)]) }));

  // the schedule: this edition's festival days, day by day. What is played before them is on the Schedule page.
  const dated = current?.starts_at && (current.dates_confirmed || current.dates_tentative), from = dated ? istDay(current.starts_at!) : "", to = dated ? istDay(current.ends_at ?? current.starts_at!) : "9999";
  const festival = groupByDay(own).filter((d) => d.day >= from && d.day <= to);
  out.SCHEDULE = festival.map((d, i) => ({ day: `Day ${i + 1}`, date: formatIst(d.first, "day"),
    slots: d.items.map((s) => [s.time_tba ? "Time to be announced" : formatIst(s.starts_at, "time"), esc(s.title), esc(s.venue), KIND[s.kind] ?? "fest"]) }));
  out.SCHEDULE_NOTE = festival.length ? "Times can change. The full schedule is on the Schedule page." : "";

  // previous editions and who played at each
  out.HISTORY = !h.showEditions ? [] : site.editions.filter((e) => e.status === "published" && current && e.year < current.year).sort((a, b) => b.year - a.year).map((e) => {
    const acts = site.artists.filter((a) => a.edition_id === e.id), nights = new Map<string, [string, string, boolean][]>();
    for (const a of [...acts].sort((x, y) => (x.day_number ?? 99) - (y.day_number ?? 99))) { const k = a.day_number ? `Day ${a.day_number}` : "Line-up"; nights.set(k, [...(nights.get(k) ?? []), [esc(a.name), esc(a.role), a.is_headliner]]); }
    const top = e.highlights || acts.filter((a) => a.is_headliner).map((a) => a.name).slice(0, 2).join(", ") || e.tagline;
    // the pictures of that year from the dashboard's Gallery, in its order
    const photos = !h.showGallery ? [] : site.gallery.filter((g) => g.edition_id === e.id).flatMap((g) => { const m = mediaOf(site, g.media_id); return m ? [{ src: esc(m.url), alt: esc(m.alt), cap: esc([g.caption, m.credit && `Photo: ${m.credit}`].filter(Boolean).join(". ")) }] : []; }).slice(0, 24);
    return { year: String(e.year), top: esc(top), text: esc(e.summary || e.highlights || ""), href: esc(olderSite(e.source_url ?? "")), page: `/editions/${e.slug}`, nights: nights.size ? [...nights] : [["Highlights", e.highlights.split(/\r?\n/).filter(Boolean).map((t) => [esc(t), "", false])]], photos };
  });

  // questions and the people to write to
  out.FAQ = site.faqs.map((f) => [esc(f.question), esc(f.answer)]);
  const convenor = site.team.find((t) => t.edition_id === current?.id && /^convenor$/i.test(t.role.trim()));
  const mail = site.contacts.find((c) => /convenor/i.test(c.role) && c.email)?.email;
  if (mail) { out.CONVENOR_MAIL = mail; out.SPONSOR_MAIL = mail; }
  out.CONVENOR = { name: convenor ? esc(convenor.name) : "", role: `Convenor, ${esc(current?.name ?? "VITopia")}`, mail: mail ?? "convenor.vitopia@vitap.ac.in", tagline: "See you on the VIT-AP campus in February." };

  // the About text, when the dashboard has one
  const about = h.aboutBody.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  // a short text from the dashboard is followed by what the three days hold
  if (about.length) out.ABOUT = [...about.map(esc), ...(about.length === 1 ? ["Tournaments run on the grounds and courts, dance and music performances take the main stage, Vasudaikam brings the states together in one rally, and the pro shows follow after dark."] : [])];

  // links: social pages, the rule book, the map and the registration portal
  const reg = registrationFor(site), links: Record<string, string> = {};
  for (const k of ["instagram", "facebook", "linkedin", "youtube"] as const) if (general[k]) links[k] = general[k];
  links.rules = ruleBook(general.rulebookUrl);
  if (general.mapUrl) links.map = general.mapUrl;
  if (reg.url) links.internal = links.external = reg.url;
  out.LINKS = links;
  return out;
}
