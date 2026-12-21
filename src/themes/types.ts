import type { ReactNode } from "react";
import type { Site } from "@/lib/content/site";
import type { ScheduleDay } from "@/lib/content/queries";
import type { Artist, Edition, FestEvent, GalleryItem, Rasa, Sponsor } from "@/types/content";

export interface PageHeadProps { site: Site; title: string; lead?: ReactNode; rasa?: Rasa; children?: ReactNode }
export interface NoticeProps { title: string; body: ReactNode; action?: ReactNode }
/**
 * What every theme must supply. Pages own data and logic; a theme owns composition and markup.
 * Adding a theme means implementing this interface and registering it.
 */
export interface ThemeKit {
  Shell(p: { site: Site; children: ReactNode }): ReactNode;
  Home(p: { site: Site }): ReactNode;
  PageHead(p: PageHeadProps): ReactNode;
  EventGrid(p: { site: Site; events: FestEvent[] }): ReactNode;
  EventDetail(p: { site: Site; event: FestEvent }): ReactNode;
  Lineup(p: { site: Site; artists: Artist[] }): ReactNode;
  Timetable(p: { site: Site; days: ScheduleDay[] }): ReactNode;
  Gallery(p: { site: Site; items: GalleryItem[] }): ReactNode;
  Sponsors(p: { site: Site; sponsors: Sponsor[] }): ReactNode;
  Editions(p: { site: Site; editions: Edition[] }): ReactNode;
  Notice(p: NoticeProps): ReactNode;
}
