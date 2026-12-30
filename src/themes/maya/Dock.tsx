"use client";
import { CulturalsIcon, HomeIcon, RegisterIcon, ScheduleIcon, SportsIcon } from "./DockIcons";
import { NavLink, SiteLink, useSitePath } from "@/components/shared/SiteContext";

const BEFORE = [["/sports", "Sports", SportsIcon], ["/culturals", "Culturals", CulturalsIcon]] as const, AFTER = [["/schedule", "Schedule", ScheduleIcon], ["/registration", "Register", RegisterIcon]] as const;

/** The bar at the bottom of a phone: the same five places on every page, Home in the middle. The open page's own place is raised and lit (dock.css); on a page without a place, none is. */
export function Dock() {
  const home = useSitePath() === "/";
  const tab = ([href, label, Icon]: (typeof BEFORE)[number] | (typeof AFTER)[number]) => <NavLink key={href} href={href}><b className="dk"><Icon /></b><span>{label}</span></NavLink>;
  return <nav className="my-dock" aria-label="Quick links">{BEFORE.map(tab)}<SiteLink href="/" className="dock-home" aria-current={home ? "page" : undefined}><b className="dk"><HomeIcon /></b><span>Home</span></SiteLink>{AFTER.map(tab)}</nav>;
}
