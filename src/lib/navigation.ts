import type { Rasa } from "@/types/content";
export interface NavItem { href: string; label: string; rasa: Rasa }
export const NAV_MAIN: NavItem[] = [
  { href: "/sports", label: "Sports", rasa: "veera" },
  { href: "/culturals", label: "Culturals", rasa: "shringara" },
  { href: "/pro-shows", label: "Pro shows", rasa: "adbhuta" },
  { href: "/schedule", label: "Schedule", rasa: "bhayanaka" },
  { href: "/gallery", label: "Gallery", rasa: "bibhatsa" },
  { href: "/about", label: "About", rasa: "shanta" },
];
/** The Menu's main list: the same pages, with the team at the end. */
export const NAV_MENU: NavItem[] = NAV_MAIN.flatMap((n) => n.href === "/about" ? [n, { href: "/team", label: "Team", rasa: "hasya" }] : [n]);
export const NAV_MORE: { title: string; items: NavItem[] }[] = [
  { title: "Take part", items: [
    { href: "/events", label: "All events", rasa: "veera" }, { href: "/non-prime", label: "VITopia Carnival", rasa: "hasya" },
    { href: "/artists", label: "Artists", rasa: "adbhuta" }, { href: "/registration", label: "Registration", rasa: "veera" }, { href: "/itinerary", label: "My itinerary", rasa: "shanta" } ] },
  { title: "Getting here", items: [
    { href: "/accommodation", label: "Accommodation", rasa: "karuna" }, { href: "/transportation", label: "Transportation", rasa: "karuna" }, { href: "/campus-map", label: "Campus map", rasa: "shanta" } ] },
  { title: "VITopia", items: [
    { href: "/merchandise", label: "Merchandise", rasa: "hasya" }, { href: "/sponsors", label: "Sponsors", rasa: "shringara" }, { href: "/editions", label: "Previous editions", rasa: "raudra" }, { href: "/team", label: "Organising team", rasa: "hasya" },
    { href: "/faqs", label: "FAQs", rasa: "karuna" }, { href: "/contact", label: "Contact", rasa: "karuna" } ] },
];
export const NAV_ALL = [...NAV_MENU, ...NAV_MORE.flatMap((g) => g.items)];
/** Every page the menus name, once. Each has a switch in the dashboard (Menu bar). */
export const MENU_PAGES = NAV_ALL.filter((n, i) => NAV_ALL.findIndex((m) => m.href === n.href) === i).map((n) => ({ ...n, key: n.href.slice(1) }));
/** The menus without the pages that are switched off there. Such a page still opens from its link: only the menus leave it out. */
export function menus(hidden: readonly string[]) {
  const on = (n: { href: string }) => !hidden.includes(n.href);
  return { on, main: NAV_MAIN.filter(on), menu: NAV_MENU.filter(on), more: NAV_MORE.map((g) => ({ ...g, items: g.items.filter(on) })).filter((g) => g.items.length) };
}
export const rasaForPath = (path: string): Rasa => (path === "/" ? "shringara" : NAV_ALL.find((n) => path === n.href || path.startsWith(n.href + "/"))?.rasa ?? "shanta");
