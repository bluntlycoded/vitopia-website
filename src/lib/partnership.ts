/** How a company can take part in VITOPIA 2027. Every amount and promise is from the festival's own sponsorship brochure; nothing here is ours to change.
 *  Shown on the Sponsors page (components/shared/Partnership.tsx). */
export const LEVELS: { name: string; amount: string; gets: string[] }[] = [
  { name: "Title Sponsor", amount: "₹50 lakh", gets: ["Naming rights: “VITOPIA 2027 powered by” your brand", "Logo on the main stage, the website, and all banners and posters", "Branding across all sports and cultural venues", "Logo on volunteer T-shirts, ID cards and certificates", "Brand mentions during the Pro Shows and the opening ceremony", "Opportunity to address the audience"] },
  { name: "Pro Show Sponsor", amount: "₹30 lakh", gets: ["Exclusive branding for one sports or cultural event", "Banners and announcements for that event", "Logo on certificates and fixtures"] },
  { name: "Co-Sponsor", amount: "₹15 lakh", gets: ["Prominent logo on the main stage and the website", "Branding during selected prime events", "Digital promotions and social media mentions", "Optional stall space"] },
  { name: "Event Sponsor", amount: "₹3 lakh", gets: ["Logo on event posters and the website", "Branding at selected venues", "Certificate and digital acknowledgement"] },
  { name: "Stall Sponsor", amount: "₹75 thousand", gets: ["Stall space on campus", "Direct interaction with students", "Brand visibility during peak footfall hours"] },
];
/** The columns of the table. The first four and the last are the levels above; a Media partner's amount is agreed. */
export const WHO = ["Title", "Pro Show", "Co-Sponsor", "Event", "Media", "Stall"];
export const YES = "yes", NO = "", AGREED = "To be agreed";
export const TABLE: [string, string[]][] = [
  ["Website and digital recognition", [YES, YES, YES, YES, YES, YES]], ["Visibility on campus and at venues", [YES, YES, YES, YES, AGREED, "At the stall"]], ["Branding on the main stage", [YES, YES, YES, NO, AGREED, NO]], ["Event announcements", [YES, YES, YES, YES, YES, NO]],
  ["Selected print and certificates", [YES, YES, YES, YES, AGREED, NO]], ["Stall or activation space", [AGREED, YES, "Optional", YES, YES, YES]], ["Naming or exclusive event rights", [YES, YES, NO, YES, NO, NO]],
];
export const SPECIAL = ["State Rally", "Sports", "Hospitality", "Food and Beverage", "Media", "Technology", "Stand-up Comedy Show", "Marathon", "Drone Show", "Fashion Show"];
export const RALLY = "For the State Rally Partner, the amount and what it includes are agreed together.";
export const LEAD = "More than 25,000 people are expected at VITOPIA 2027: students aged 17 to 25 from universities across India and abroad, international students and alumni.";
export const DAYS = [["Sports Fiesta", "2 to 10 February 2027"], ["Cultural programmes", "19 to 21 February 2027"]] as const;
export const SEEN = ["Official website", "Registration portal", "Social media", "Reels", "Live coverage", "Campus signage", "Event venues", "The stage"];
export const OFFICE = "Sponsorship is discussed, negotiated and confirmed only through the official VITOPIA Office. Students and volunteers are not authorised to approach sponsors on their own.";
export const CONVENOR = "Dr. Sambhudutta Nanda, Convenor, VITOPIA 2027";
/** The sponsorship team's own brochure, exactly as they made it in Canva (File, Download, PDF). For a newer one, replace the file in public/brand and the size here. */
export const BROCHURE = "/brand/VITOPIA-2027-Sponsorship-Brochure.pdf", BROCHURE_SIZE = "PDF, 8 pages, 35 MB";
