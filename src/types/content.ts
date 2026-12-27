import type { RegistrationRow } from "@/lib/registration";

export type Rasa = "shringara" | "hasya" | "karuna" | "raudra" | "veera" | "bhayanaka" | "bibhatsa" | "adbhuta" | "shanta";
export type Grouping = "sports" | "cultural_prime" | "cultural_non_prime" | "pro_show";
export type PublishStatus = "draft" | "published" | "archived";
export interface Media { id: string; url: string; alt: string; credit: string; width: number | null; height: number | null }
export interface Edition {
  id: string; year: number; slug: string; name: string; tagline: string; summary: string; highlights: string;
  starts_at: string | null; ends_at: string | null; dates_confirmed: boolean; dates_tentative: boolean; source_url: string; cover_id: string | null; status: PublishStatus;
}
export interface Category { id: string; slug: string; name: string; grouping: Grouping; rasa: Rasa | null; description: string }
export interface FestEvent {
  id: string; edition_id: string; category_id: string; slug: string; title: string; summary: string; description: string; rules: string;
  participation: "solo" | "team" | "both"; division: "open" | "men" | "women" | "mixed"; team_size: string; venue: string; date_label: string;
  starts_at: string | null; ends_at: string | null; fee_label: string; prize_label: string; image_id: string | null; is_featured: boolean; status: PublishStatus;
}
export interface Artist {
  id: string; edition_id: string; slug: string; name: string; role: string; bio: string; day_number: number | null; image_id: string | null;
  link_url: string; is_headliner: boolean; is_revealed: boolean; reveal_at: string | null;
}
export interface ScheduleItem {
  id: string; edition_id: string; title: string; description: string; kind: "sports" | "cultural" | "pro_show" | "ceremony" | "other";
  venue: string; starts_at: string; ends_at: string | null; time_tba: boolean; event_id: string | null; artist_id: string | null;
}
export interface Sponsor { id: string; edition_id: string; name: string; tier: "title" | "platinum" | "gold" | "silver" | "partner" | "media"; url: string; logo_id: string | null }
export interface GalleryItem { id: string; edition_id: string; media_id: string; caption: string; event_id?: string | null; artist_id?: string | null }
export interface TeamMember { id: string; edition_id: string; name: string; role: string; group_name: string; bio: string; image_id: string | null }
export interface Contact { id: string; edition_id: string; name: string; role: string; group_name: string; email: string; phone: string }
export interface MerchItem { id: string; edition_id: string; name: string; kind: "tshirt" | "hoodie" | "cap" | "bag" | "badge" | "poster" | "other"; description: string; price_label: string; sizes: string; buy_url: string; availability: "coming" | "available" | "sold_out"; image_id: string | null }
export interface Announcement { id: string; title: string; body: string; link_url: string; link_label: string; tone: "info" | "highlight" | "urgent"; starts_at: string | null; ends_at: string | null }
export interface Faq { id: string; question: string; answer: string; topic: string }
export interface Stay { id: string; title: string; description: string; audience: string; price_label: string; contact_id: string | null; image_id: string | null }
export interface Transport { id: string; title: string; mode: "air" | "rail" | "road" | "shuttle" | "local"; description: string; distance_label: string; duration_label: string; map_url: string; contact_id: string | null }
export interface ContentBundle {
  media: Media[]; editions: Edition[]; categories: Category[]; events: FestEvent[]; artists: Artist[]; schedule: ScheduleItem[];
  sponsors: Sponsor[]; merch: MerchItem[]; gallery: GalleryItem[]; team: TeamMember[]; contacts: Contact[]; announcements: Announcement[]; faqs: Faq[];
  stays: Stay[]; transport: Transport[]; registration: (RegistrationRow & { event_id: string | null })[];
  settings: { key: string; value: unknown }[];
}
