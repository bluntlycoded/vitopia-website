/** Co-patrons of the VIT group who are not in the dashboard's team list, as Riviera's team page names them. Someone added to the dashboard under the same name takes the place of the entry here. */
export const CO_PATRONS = [
  { name: "Dr. Sandhya Pentareddy", role: "Executive Director", photo: "/art/team/sandhya-pentareddy.webp" },
  { name: "Ms. Kadhambari S. Viswanathan", role: "Assistant Vice-President", photo: "/art/team/kadhambari-viswanathan.webp" },
  { name: "Ms. Ramani Balasundaram", role: "Trustee, VIT", photo: "/art/team/ramani-balasundaram.webp" },
];
/** The convenor and co-convenors of 2027 with their photographs (from the organisers, 30 December 2026). The dashboard's team list says who they are, and a photograph added there comes first; the names here stand only while the dashboard has no convenors. */
export const CONVENORS = [
  { name: "Dr. Sambhudutta Nanda", role: "Convenor", photo: "/art/team/sambhudutta-nanda.webp" },
  { name: "Dr. Vasili B V Nagarjuna", role: "Co-convenor, sports", photo: "/art/team/vasili-b-v-nagarjuna.webp" },
  { name: "Dr. Ayesha Khatun", role: "Co-convenor, sports", photo: "/art/team/ayesha-khatun.webp" },
  { name: "Dr. Aby Abraham", role: "Co-convenor, cultural", photo: "/art/team/aby-abraham.webp" },
  { name: "Dr. Triveni Rajashekhar Mandlimath", role: "Co-convenor, cultural", photo: "/art/team/triveni-rajashekhar-mandlimath.webp" },
  { name: "Dr. Nagendra Panini Challa", role: "Co-convenor, cultural", photo: "/art/team/nagendra-panini-challa.webp" },
];
/** A name without its title, capitals, spaces and dots, to compare two spellings of it. */
export const plain = (name: string) => name.toLowerCase().replace(/^(dr|mr|mrs|ms|prof)\b\.?/, "").replace(/[^a-z]/g, "");
export const convenorPhoto = (name: string) => CONVENORS.find((c) => plain(c.name) === plain(name))?.photo;
