"use client";
import { CulturalsIcon, HomeIcon, RegisterIcon, ScheduleIcon, SportsIcon } from "./DockIcons";
import { NavLink, SiteLink, useSitePath } from "@/components/shared/SiteContext";

const BEFORE = [["/sports", "Sports", SportsIcon], ["/culturals", "Culturals", CulturalsIcon]] as const, AFTER = [["/schedule", "Schedule", ScheduleIcon], ["/registration", "Register", RegisterIcon]] as const;

/** The bar at the bottom of a phone: the same places on every page, five with Home in the middle unless some are switched off in the dashboard. The open page's own place is raised and lit (dock.css); on a page without a place, none is. */
export function Dock({ hidden }: { hidden: string[] }) {
  const home = useSitePath() === "/", on = ([href]: readonly [string, ...unknown[]]) => !hidden.includes(href);
  const tab = ([href, label, Icon]: (typeof BEFORE)[number] | (typeof AFTER)[number]) => <NavLink key={href} href={href}><b className="dk"><Icon /></b><span>{label}</span></NavLink>;
  return <nav className="my-dock" aria-label="Quick links">{BEFORE.filter(on).map(tab)}<SiteLink href="/" className="dock-home" aria-current={home ? "page" : undefined}><b className="dk"><HomeIcon /></b><span>Home</span></SiteLink>{AFTER.filter(on).map(tab)}</nav>;
}
