import type { Area } from "@/lib/auth/permissions";
import { MENU_PAGES } from "@/lib/navigation";

export type RefKind = "edition" | "category" | "event" | "artist" | "contact";
export interface Field {
  name: string; label: string;
  type: "text" | "textarea" | "slug" | "select" | "bool" | "number" | "datetime" | "media" | "ref" | "link" | "email" | "tel";
  required?: boolean; max?: number; min?: number; help?: string; options?: { value: string; label: string }[]; ref?: RefKind; initial?: string | boolean; from?: string; wide?: boolean;
}
export interface Resource {
  key: string; table: string; area: Area; title: string; one: string; blurb: string; labelField: string;
  fields: Field[]; columns: { field: string; label: string }[]; order: string; view?: string; undo?: string;
}
const opts = (o: Record<string, string>) => Object.entries(o).map(([value, label]) => ({ value, label }));
const status: Field = { name: "status", label: "Visibility", type: "select", initial: "draft", options: opts({ draft: "Draft, only staff can see it", published: "Published, on the website", archived: "Archived, hidden" }) };
const sort: Field = { name: "sort", label: "Order", type: "number", min: 0, max: 9999, initial: "0", help: "Lower numbers come first." };
const edition: Field = { name: "edition_id", label: "Edition", type: "ref", ref: "edition", required: true };
const slug = (from: string): Field => ({ name: "slug", label: "Web address", type: "slug", required: true, from, max: 100, help: "Lowercase letters, numbers and hyphens. Changing it breaks links people have shared." });
const ed = { field: "edition_id", label: "Edition" }, vis = { field: "status", label: "Visibility" };

export const RESOURCES: Resource[] = [
  { key: "events", table: "events", area: "events", title: "Events", one: "event", labelField: "title", order: "(select f.year from public.festival_editions f where f.id = edition_id) desc, sort, title", view: "/events/:slug",
    blurb: "Every competition and activity. Save as a draft until the details are confirmed.",
    columns: [{ field: "title", label: "Event" }, { field: "category_id", label: "Category" }, ed, vis],
    fields: [
      { name: "title", label: "Title", type: "text", required: true, min: 2, max: 160 }, slug("title"), edition,
      { name: "category_id", label: "Category", type: "ref", ref: "category", required: true },
      { name: "summary", label: "Summary", type: "textarea", max: 300, wide: true }, { name: "description", label: "Description", type: "textarea", max: 5000, wide: true }, { name: "rules", label: "Rules", type: "textarea", max: 8000, wide: true, help: "One rule per line." },
      { name: "participation", label: "Entry", type: "select", initial: "solo", options: opts({ solo: "Solo", team: "Team", both: "Solo or team" }) }, { name: "division", label: "Division", type: "select", initial: "open", options: opts({ open: "Open to all", men: "Men", women: "Women", mixed: "Mixed" }) },
      { name: "team_size", label: "Team size", type: "text", max: 60 }, { name: "venue", label: "Venue", type: "text", max: 120, help: "Leave empty until it is confirmed." },
      { name: "starts_at", label: "Starts", type: "datetime" }, { name: "ends_at", label: "Ends", type: "datetime" }, { name: "date_label", label: "Date in words", type: "text", max: 80, help: "Shown instead of the exact time, such as 14 and 15 Feb." },
      { name: "fee_label", label: "Entry fee", type: "text", max: 80 }, { name: "prize_label", label: "Prize", type: "text", max: 80 }, { name: "image_id", label: "Photograph", type: "media" },
      { name: "is_featured", label: "Feature this event", type: "bool", initial: false }, status, sort ] },
  { key: "categories", table: "event_categories", area: "categories", title: "Event categories", one: "category", labelField: "name", order: "sort, name", blurb: "Groups such as Team sports or V-Step Up.",
    columns: [{ field: "name", label: "Category" }, { field: "grouping", label: "Section" }, vis],
    fields: [ { name: "name", label: "Name", type: "text", required: true, max: 80 }, slug("name"),
      { name: "grouping", label: "Section", type: "select", initial: "cultural_prime", options: opts({ sports: "Sports", cultural_prime: "Cultural prime", cultural_non_prime: "VITopia Carnival", pro_show: "Pro shows" }) },
      { name: "rasa", label: "Emotion in the Navarasa theme", type: "select", initial: "shanta", options: opts({ shringara: "Shringara, love", hasya: "Hasya, joy", karuna: "Karuna, compassion", raudra: "Raudra, anger", veera: "Veera, courage", bhayanaka: "Bhayanaka, fear", bibhatsa: "Bibhatsa, disgust", adbhuta: "Adbhuta, wonder", shanta: "Shanta, peace" }) },
      { name: "description", label: "Description", type: "textarea", max: 300, wide: true }, status, sort ] },
  { key: "artists", table: "artists", area: "artists", title: "Artists", one: "artist", labelField: "name", order: "day_number nulls last, sort", view: "/artists#:slug",
    blurb: "Published artists stay hidden behind “Artist to be revealed” until you reveal them or the reveal time passes.",
    columns: [{ field: "name", label: "Artist" }, { field: "day_number", label: "Day" }, ed, { field: "is_revealed", label: "Name shown" }, vis],
    fields: [ { name: "name", label: "Name", type: "text", required: true, max: 120 }, slug("name"), edition, { name: "role", label: "What they do", type: "text", max: 80, help: "Singer, band, DJ." }, { name: "day_number", label: "Festival day", type: "number", min: 1, max: 14 },
      { name: "bio", label: "About", type: "textarea", max: 2000, wide: true }, { name: "image_id", label: "Photograph", type: "media" }, { name: "link_url", label: "Link", type: "link" },
      { name: "is_headliner", label: "Headliner", type: "bool", initial: false }, { name: "is_revealed", label: "Show the name now", type: "bool", initial: false, help: "Off keeps the name secret, even from the page source." }, { name: "reveal_at", label: "Reveal automatically at", type: "datetime", help: "Visitors see a countdown to this moment." }, status, sort ] },
  { key: "schedule", table: "schedules", area: "schedule", title: "Schedule", one: "schedule item", labelField: "title", order: "starts_at desc, sort", view: "/schedule", blurb: "What happens when. Times are typed and shown in Indian Standard Time.",
    columns: [{ field: "title", label: "Item" }, { field: "starts_at", label: "Starts" }, { field: "kind", label: "Type" }, ed, vis],
    fields: [ { name: "title", label: "Title", type: "text", required: true, max: 160 }, edition, { name: "kind", label: "Type", type: "select", initial: "cultural", options: opts({ sports: "Sports", cultural: "Cultural", pro_show: "Pro show", ceremony: "Ceremony", other: "Other" }) },
      { name: "starts_at", label: "Starts", type: "datetime", required: true }, { name: "ends_at", label: "Ends", type: "datetime" }, { name: "time_tba", label: "Only the day is confirmed", type: "bool", initial: false, help: "Shows “Time to be announced” instead of the clock time. If it runs for several days, set Ends to the last day and it is listed on each one." }, { name: "venue", label: "Venue", type: "text", max: 120 },
      { name: "event_id", label: "Linked event", type: "ref", ref: "event" }, { name: "artist_id", label: "Linked artist", type: "ref", ref: "artist", help: "The title stays hidden until this artist is revealed." }, { name: "description", label: "Description", type: "textarea", max: 600, wide: true }, status, sort ] },
  { key: "editions", table: "festival_editions", area: "editions", title: "Editions", one: "edition", labelField: "name", order: "year desc", view: "/editions/:slug", blurb: "Each year of the festival. The current edition is the one the site promotes.",
    columns: [{ field: "name", label: "Edition" }, { field: "year", label: "Year" }, { field: "dates_confirmed", label: "Dates confirmed" }, vis],
    fields: [ { name: "name", label: "Name", type: "text", required: true, max: 80 }, { name: "year", label: "Year", type: "number", required: true, min: 2015, max: 2100 }, slug("name"), { name: "tagline", label: "Tagline", type: "text", max: 160 },
      { name: "starts_at", label: "First day", type: "datetime" }, { name: "ends_at", label: "Last day", type: "datetime" }, { name: "dates_confirmed", label: "The dates are confirmed", type: "bool", initial: false, help: "Starts the countdown. Until this is on, the site says the dates are to be announced." }, { name: "dates_tentative", label: "Show the dates as tentative", type: "bool", initial: false, help: "For planned dates. The site calls them tentative and shows no countdown." },
      { name: "summary", label: "Summary", type: "textarea", max: 1500, wide: true }, { name: "highlights", label: "Highlights", type: "textarea", max: 3000, wide: true, help: "One per line." }, { name: "source_url", label: "Website for that year", type: "link" }, { name: "cover_id", label: "Cover photograph", type: "media" }, status, sort ] },
  { key: "announcements", table: "announcements", area: "announcements", title: "Announcements", one: "announcement", labelField: "title", order: "sort, created_at desc", blurb: "Banners across the top of every page.",
    columns: [{ field: "title", label: "Announcement" }, { field: "starts_at", label: "From" }, { field: "ends_at", label: "Until" }, vis],
    fields: [ { name: "title", label: "Title", type: "text", required: true, max: 120 }, { name: "body", label: "Message", type: "textarea", max: 300, wide: true }, { name: "link_url", label: "Link", type: "link" }, { name: "link_label", label: "Link text", type: "text", max: 40 }, { name: "tone", label: "Tone", type: "select", initial: "info", options: opts({ info: "Information", highlight: "Good news", urgent: "Urgent" }) }, { name: "starts_at", label: "Show from", type: "datetime" }, { name: "ends_at", label: "Show until", type: "datetime" }, status, sort ] },
  { key: "radio", table: "radio_updates", area: "radio", title: "Radio updates", one: "radio update", labelField: "title", order: "published_at desc nulls first, created_at desc", undo: "An admin can bring it back from Preview and publishing.",
    blurb: "What you publish here shows in VITopia Radio on the home page within about a minute. The newest five are on show.",
    columns: [{ field: "title", label: "Update" }, { field: "body", label: "Message" }, vis],
    fields: [ { name: "title", label: "Title", type: "text", required: true, max: 80 }, { name: "body", label: "Message", type: "textarea", required: true, max: 400, wide: true, help: "Read aloud to people listening to the radio. Changing it later does not announce it again." }, status ] },
  { key: "faqs", table: "faqs", area: "faqs", title: "FAQs", one: "question", labelField: "question", order: "topic, sort", view: "/faqs", blurb: "Questions people keep asking.",
    columns: [{ field: "question", label: "Question" }, { field: "topic", label: "Topic" }, vis],
    fields: [ { name: "question", label: "Question", type: "text", required: true, max: 200, wide: true }, { name: "answer", label: "Answer", type: "textarea", required: true, max: 3000, wide: true }, { name: "topic", label: "Topic", type: "text", required: true, max: 60, initial: "General" }, status, sort ] },
  { key: "team", table: "teams", area: "team", title: "Organising team", one: "person", labelField: "name", order: "sort, name", view: "/team", blurb: "People credited on the team page.",
    columns: [{ field: "name", label: "Name" }, { field: "role", label: "Role" }, { field: "group_name", label: "Section" }, ed, vis],
    fields: [ { name: "name", label: "Name", type: "text", required: true, max: 100 }, { name: "role", label: "Role", type: "text", max: 100 }, { name: "group_name", label: "Section", type: "select", required: true, initial: "Student Coordinators", options: opts({ Team: "Team", "Faculty Coordinators": "Faculty Coordinators", "Student Coordinators": "Student Coordinators", "Core Committee": "Faculty Coordinators (core committee)", Convenors: "Faculty Coordinators (convenors)" }), help: "Where this person stands on the team page." }, edition, { name: "bio", label: "About", type: "textarea", max: 600, wide: true }, { name: "image_id", label: "Photograph", type: "media" }, status, sort ] },
  { key: "contacts", table: "contacts", area: "contacts", title: "Contacts", one: "contact", labelField: "name", order: "sort, name", view: "/contact", blurb: "Public contact details. Ask before publishing someone's phone number.",
    columns: [{ field: "name", label: "Name" }, { field: "role", label: "Role" }, { field: "email", label: "Email" }, ed, vis],
    fields: [ { name: "name", label: "Name", type: "text", required: true, max: 100 }, { name: "role", label: "Role", type: "text", max: 100 }, { name: "group_name", label: "Group", type: "text", required: true, max: 60, initial: "Coordinators" }, edition, { name: "email", label: "Email", type: "email", max: 120 }, { name: "phone", label: "Phone", type: "tel", max: 30 }, status, sort ] },
  { key: "merchandise", table: "merchandise", area: "merchandise", title: "Merchandise", one: "item", labelField: "name", order: "sort, name", view: "/merchandise", blurb: "Things people can wear and keep. Until the first one is published, the site shows a sealed box.",
    columns: [{ field: "name", label: "Item" }, { field: "price_label", label: "Price" }, { field: "availability", label: "Availability" }, ed, vis],
    fields: [ { name: "name", label: "Name", type: "text", required: true, max: 100 }, edition, { name: "kind", label: "What it is", type: "select", initial: "tshirt", options: opts({ tshirt: "T-shirt", hoodie: "Hoodie", cap: "Cap", bag: "Bag", badge: "Badge or sticker", poster: "Poster", other: "Something else" }), help: "Picks the drawing shown when there is no photograph." },
      { name: "availability", label: "Availability", type: "select", initial: "coming", options: opts({ coming: "Coming soon", available: "Available", sold_out: "Sold out" }) }, { name: "price_label", label: "Price", type: "text", max: 40, help: "As you want it read, such as ₹499." }, { name: "sizes", label: "Sizes", type: "text", max: 80, help: "Such as S, M, L, XL." },
      { name: "buy_url", label: "Where to order", type: "link", help: "The order button appears when the item is available and this is filled in. Payment happens there, not on this site." }, { name: "description", label: "Description", type: "textarea", max: 600, wide: true }, { name: "image_id", label: "Photograph", type: "media" }, status, sort ] },
  { key: "shirts", table: "shirt_designs", area: "shirts", title: "T-shirt and hoodie designs", one: "design", labelField: "title", order: "kind desc, number",
    blurb: "The designs people vote on, in two separate votes. The site puts a T-shirt picture on a 3D shirt and takes the shirt's colour from the edges of the picture. Designs that came with photographs of the front and back keep their own shape until you change a picture. A new hoodie shows as its picture. Published designs lock when voting opens.",
    columns: [{ field: "number", label: "No." }, { field: "kind", label: "Vote" }, { field: "reg_no", label: "Registration number" }, { field: "title", label: "Name" }, { field: "front_id", label: "Front" }, { field: "back_id", label: "Back" }, vis],
    fields: [ { name: "title", label: "Name", type: "text", required: true, max: 80, wide: true, help: "Only staff see this, so it can be the designer's name. Voters see only the number." },
      { name: "kind", label: "Vote", type: "select", initial: "tshirt", options: opts({ tshirt: "T-shirt", hoodie: "Hoodie" }), help: "The vote this design is in." },
      { name: "reg_no", label: "Registration number", type: "text", max: 10, help: "Only staff see this. Such as 24BCE1234." },
      { name: "front_id", label: "Front picture", type: "media", required: true }, { name: "back_id", label: "Back picture", type: "media" }, { name: "original_id", label: "Picture as it was sent", type: "media", help: "Voters can open it from the design." },
      { name: "front_fit", label: "Front picture covers", type: "select", initial: "print", options: opts({ print: "The chest, like a normal print", body: "The front, with nothing cut off", full: "The whole front of the shirt, sleeves too", whole: "Nothing: show the picture as it is, without a 3D shirt" }) }, { name: "back_fit", label: "Back picture covers", type: "select", initial: "print", options: opts({ print: "The middle of the back", body: "The back, with nothing cut off", full: "The whole back of the shirt, sleeves too" }) }, status ] },
  { key: "sponsors", table: "sponsors", area: "sponsors", title: "Sponsors", one: "sponsor", labelField: "name", order: "sort, name", view: "/sponsors", blurb: "Partners. Publish only signed agreements.",
    columns: [{ field: "name", label: "Sponsor" }, { field: "tier", label: "Tier" }, ed, vis],
    fields: [ { name: "name", label: "Name", type: "text", required: true, max: 100 }, { name: "tier", label: "Tier", type: "select", initial: "partner", options: opts({ title: "Title", platinum: "Platinum", gold: "Gold", silver: "Silver", partner: "Partner", media: "Media" }) }, edition, { name: "url", label: "Website", type: "link" }, { name: "logo_id", label: "Logo", type: "media" }, status, sort ] },
  { key: "gallery", table: "gallery", area: "gallery", title: "Gallery", one: "gallery photograph", labelField: "caption", order: "sort, created_at desc", view: "/gallery", blurb: "Photographs on the gallery page, on Home, and on the page of the event you link them to.",
    columns: [{ field: "media_id", label: "Photograph" }, { field: "caption", label: "Caption" }, ed, vis],
    fields: [ { name: "media_id", label: "Photograph", type: "media", required: true }, { name: "caption", label: "Caption", type: "text", max: 200 }, edition, { name: "event_id", label: "Sport or cultural event", type: "ref", ref: "event", help: "The photograph also stands on this event's own page, every year." }, { name: "artist_id", label: "Pro show", type: "ref", ref: "artist", help: "The photograph also stands on the Pro shows page." }, status, sort ] },
  { key: "accommodation", table: "accommodation", area: "accommodation", title: "Accommodation", one: "place to stay", labelField: "title", order: "sort, title", view: "/accommodation", blurb: "Where outstation participants stay.",
    columns: [{ field: "title", label: "Place" }, { field: "audience", label: "For" }, vis],
    fields: [ { name: "title", label: "Title", type: "text", required: true, max: 120 }, { name: "audience", label: "Who it is for", type: "text", max: 120 }, { name: "description", label: "Description", type: "textarea", max: 2000, wide: true }, { name: "price_label", label: "Price", type: "text", max: 80 }, { name: "contact_id", label: "Contact", type: "ref", ref: "contact" }, { name: "image_id", label: "Photograph", type: "media" }, status, sort ] },
  { key: "transportation", table: "transportation", area: "transportation", title: "Transportation", one: "route", labelField: "title", order: "sort, title", view: "/transportation", blurb: "Ways to reach the campus.",
    columns: [{ field: "title", label: "Route" }, { field: "mode", label: "By" }, vis],
    fields: [ { name: "title", label: "Title", type: "text", required: true, max: 120 }, { name: "mode", label: "By", type: "select", initial: "road", options: opts({ air: "Air", rail: "Rail", road: "Road", shuttle: "Shuttle", local: "Local transport" }) }, { name: "description", label: "Description", type: "textarea", max: 2000, wide: true }, { name: "distance_label", label: "Distance", type: "text", max: 60 }, { name: "duration_label", label: "Travel time", type: "text", max: 60 }, { name: "map_url", label: "Map link", type: "link" }, { name: "contact_id", label: "Contact", type: "ref", ref: "contact" }, status, sort ] },
];
export const resource = (key: string) => RESOURCES.find((r) => r.key === key);
export const resourceByTable = (t: string) => RESOURCES.find((r) => r.table === t);

/** Sports and Cultural are the same records as Events, shown one section at a time. */
export const EVENT_VIEWS: Record<string, { title: string; groupings: string[]; blurb: string }> = {
  sports: { title: "Sports", groupings: ["sports"], blurb: "Team sports, racquet sports, track and field, power lifting, martial arts and yoga." },
  cultural: { title: "Cultural", groupings: ["cultural_prime", "cultural_non_prime"], blurb: "Prime events and the VITopia Carnival." },
};
export const REGISTRATION_FIELDS: Field[] = [
  { name: "status", label: "Status", type: "select", initial: "coming_soon", options: opts({ coming_soon: "Coming soon", scheduled: "Open between the dates below", open: "Open now", closed: "Closed", sold_out: "Sold out" }) },
  { name: "url", label: "Events Portal link", type: "link", max: 500, help: "Must start with https://events.vitap.ac.in/", wide: true },
  { name: "opens_at", label: "Opens", type: "datetime" }, { name: "closes_at", label: "Closes", type: "datetime" }, { name: "note", label: "Note for visitors", type: "text", max: 200, wide: true },
];
export const HOMEPAGE_FIELDS: Field[] = [
  { name: "heroTitle", label: "Main title", type: "text", required: true, max: 40, help: "VITopia is drawn as lettering in Rangverse. Any other title is set in the theme's heading font." }, { name: "primaryLabel", label: "Main button", type: "text", required: true, max: 40 },
  { name: "heroLead", label: "Introduction", type: "textarea", max: 300, wide: true }, { name: "aboutTitle", label: "About title", type: "text", max: 120 }, { name: "aboutBody", label: "About text", type: "textarea", max: 2000, wide: true },
  { name: "showCountdown", label: "Countdown and dates", type: "bool" }, { name: "showSports", label: "Sports", type: "bool" }, { name: "showCulturals", label: "Culturals", type: "bool" }, { name: "showArtists", label: "Artists", type: "bool" }, { name: "showEditions", label: "Previous editions", type: "bool" }, { name: "showGallery", label: "Gallery", type: "bool" }, { name: "showMerch", label: "Merchandise", type: "bool" }, { name: "sponsorsShown", label: "Sponsors, here and on their own page", type: "bool" },
];
export const MENU_FIELDS: Field[] = MENU_PAGES.map((p) => ({ name: p.key, label: p.label, type: "bool", help: p.key === "registration" ? `${p.href}, with the Register buttons in the top bar and the phone bar` : p.href }));
export const GENERAL_FIELDS: Field[] = [
  { name: "siteName", label: "Site name", type: "text", required: true, max: 60 }, { name: "liveMode", label: "Live festival mode", type: "select", options: opts({ auto: "Automatic, during confirmed dates", on: "On", off: "Off" }), help: "Shows what is on now and next at the top of every page." },
  { name: "seoDescription", label: "Description for search engines", type: "textarea", max: 300, wide: true }, { name: "smoothScroll", label: "Smooth scrolling on computers", type: "bool" },
  { name: "instagram", label: "Instagram", type: "link" }, { name: "facebook", label: "Facebook", type: "link" }, { name: "linkedin", label: "LinkedIn", type: "link" }, { name: "x", label: "X", type: "link" }, { name: "youtube", label: "YouTube", type: "link" },
  { name: "universityUrl", label: "University website", type: "link" }, { name: "mapUrl", label: "Google Maps link", type: "link" }, { name: "rulebookUrl", label: "Sports Rule Book (PDF) link", type: "link" }, { name: "campusMapImage", label: "Campus map image address", type: "link", help: "Upload the map to the media library, then paste its address here." },
];
