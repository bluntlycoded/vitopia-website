/** The sponsorship team's brochure as a page (components/shared/Partnership.tsx). Every amount, number and promise is theirs; nothing here is ours to change. Its photographs are in public/art/brochure. */
export const DAYS = [["Sports Fiesta", "2 to 10 February 2027"], ["Cultural programmes", "19 to 21 February 2027"]] as const;

export const CAMPUS = [["22,000+", "Students"], ["100 acres", "Smart campus"], ["2017", "Established"]] as const;
export const AWARDS = [["Diamond Band, A+", "OBE Rankings, 2023"], ["QS I-GAUGE", "Gold Rating, 2025"], ["Top Leading University in India", "CSR, 2026"], ["SEEM National Sustainability", "Platinum award, 2026"]] as const;
export const GROWTH = [
  { title: "Admissions growth", facts: [["10×", "Annual admissions growth", "641 students in 2017"], ["6,399", "Admitted in 2026", "Largest batch yet"]] },
  { title: "Placements at an all-time high", facts: [["3,079", "Placement offers in 2026", "Record number of offers"], ["₹96.26 LPA", "Highest package", "Offered by LinkedIn"]], note: "2026 placement data as on 17 November 2026." },
] as const;
export const IDEAS = [["51", "VTBIF incubatees"], ["80", "Patents granted"], ["550+", "Patents published"], ["₹2.4 crore+", "External funding"], ["6", "Smart India Hackathon wins since 2022"]] as const;

export const STARS = ["Darshan Raval", "Hesham Abdul Wahab", "Armaan Malik", "Karthik", "Thaman SS", "Jonita Gandhi", "Devi Sri Prasad"];
export const LEGACY = [
  ["Sports icons", ["P. V. Sindhu", "Jyothi Surekha Vennam", "Jyothi Yarraji"]], ["Artists on stage", ["Devi Sri Prasad", "S. S. Thaman", "Salim–Sulaiman", "Armaan Malik", "Jonita Gandhi", "Karthik", "Darshan Raval", "Hesham Abdul Wahab"]],
  ["Bands", ["Thaikkudam Bridge", "Masala Coffee", "Pineapple Express", "Twin Strings"]], ["Electronic", ["Nucleya", "DJ NYK", "Teri Miko"]],
] as const;
export const PAST = [["notorious", "DJ Notorious"], ["pineapple", "Pineapple Express"], ["mohan", "Mohan Sisters Live"], ["masala", "Masala Coffee"], ["teri", "Teri Miko"]] as const;

export const LEVELS: { name: string; amount: string; gets: string[] }[] = [
  { name: "Title Sponsor", amount: "₹50 lakh", gets: ["Naming rights: “VITOPIA 2027 powered by” your brand", "Logo on the main stage, the website, and all banners and posters", "Branding across all sports and cultural venues", "Logo on volunteer T-shirts, ID cards and certificates", "Brand mentions during the Pro Shows and the opening ceremony", "Opportunity to address the audience"] },
  { name: "Pro Show Sponsor", amount: "₹30 lakh", gets: ["Exclusive branding for one sports or cultural event", "Event-specific banners and announcements", "Logo on certificates and fixtures"] },
  { name: "Co-Sponsor", amount: "₹15 lakh", gets: ["Prominent logo placement on the main stage and website", "Branding during selected prime events", "Digital promotions and social media mentions", "Optional stall space"] },
  { name: "Event Sponsor", amount: "₹3 lakh", gets: ["Logo on event posters and the website", "Branding at selected venues", "Certificate and digital acknowledgement"] },
  { name: "Stall Sponsor", amount: "₹75 thousand", gets: ["On-campus stall space", "Direct interaction with students", "Brand visibility during peak footfall hours"] },
];

export const FESTIVAL = [
  { name: "Sports Fiesta", days: "02–10", says: "90+ sporting events: football, cricket, basketball, volleyball, kabaddi, badminton, table tennis, chess, tennis, throwball, powerlifting and athletics. All-India participation." },
  { name: "Cultural programmes", days: "19–21", says: "Dance, music, theatre, fashion and comedy competitions, a State Rally that celebrates cultural diversity, and pro shows with renowned artists, bands and DJs." },
];
export const REACH = [
  ["State Rally", "Students from across India and abroad represent their states, regions and countries through traditional attire, performances and cultural showcases."],
  ["State Rally partner", "Event recognition, on-ground branding, and your logo in State Rally communications and digital promotions. The amount and what it includes are agreed together."],
  ["Audience and reach", "Aged 17 to 25: students from universities across India and abroad, international students and the alumni network."],
  ["Digital and on-ground reach", "Official website, registration portal, social media, reels, live coverage, campus signage, event venues and stage visibility."],
] as const;

export const WHO = ["Pro Show", "Title", "Co-Sponsor", "Event", "Media", "Stall"];
export const YES = "yes", NO = "", AGREED = "To be agreed";
export const TABLE: [string, string[]][] = [
  ["Website and digital recognition", [YES, YES, YES, YES, YES, YES]], ["Campus and venue visibility", [YES, YES, YES, YES, AGREED, "At the stall"]], ["Main-stage branding", [YES, YES, YES, NO, AGREED, NO]], ["Event announcements", [YES, YES, YES, YES, YES, NO]],
  ["Selected print and certificates", [YES, YES, YES, YES, AGREED, NO]], ["Stall or activation space", [YES, AGREED, "Optional", YES, YES, YES]], ["Naming or exclusive event rights", [YES, YES, NO, YES, NO, NO]],
];
export const SPECIAL = ["State Rally", "Sports", "Hospitality", "Food and Beverage", "Media", "Technology", "Stand-up Comedy Show", "Marathon", "Drone Show", "Fashion Show"];
export const WHY = ["Youth brand association", "High engagement and recall", "Trusted university platform", "Measurable visibility and impact", "Long-term relationship opportunities"];
export const OFFICE = "Sponsorship discussions, negotiations and confirmations are handled only through the official VITOPIA Office. Students or volunteers are not authorised to approach sponsors independently.";
export const CONVENOR = "Dr. Sambhudutta Nanda, Convenor, VITOPIA 2027";
/** Their own file, exactly as they made it in Canva (File, Download, PDF). For a newer one, replace the file in public/brand and the size here. */
export const BROCHURE = "/brand/VITOPIA-2027-Sponsorship-Brochure.pdf", BROCHURE_SIZE = "PDF, 8 pages, 35 MB";
