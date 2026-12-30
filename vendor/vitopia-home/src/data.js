/* ------------------------------------------------------------------
   ALL FESTIVAL CONTENT LIVES HERE. Edit this file to update the site.

   Sources
   - 2027 dates (19-21 Feb), event counts, room charges: given by the organisers (Dec 2026)
   - Sports and cultural event lists, fees, squad sizes, T-shirts,
     coordinators, past artists: vitopia.vitap.ac.in (2026 edition).
     CONFIRM these for 2027 before launch; the pages say "2026 figures".
   ------------------------------------------------------------------ */
export let START = new Date('2027-02-19T09:00:00+05:30');
export let DATES = '19–21 February 2027', DATES_SHORT = '19–21 Feb 2027', DAYS = 3;
// event counts shown on the site, as given by the organisers (Dec 2026)
export let COUNTS = { sports: [49, '+'], stage: [20, ''] };

export const LINKS = {
  // Replace these with the 2027 registration pages once they are open.
  internal: 'https://events.vitap.ac.in/',
  external: 'https://events.vitap.ac.in/',
  shop: 'https://events.vitap.ac.in/',
  rules: 'https://vitopia.vitap.ac.in/Rules-Regulations.pdf',
  map: 'https://maps.app.goo.gl/PSy6LqAeRo16vSd68',
  instagram: 'https://www.instagram.com/vitap.vitopia/',
  facebook: 'https://www.facebook.com/vitap.university/',
  linkedin: 'https://www.linkedin.com/school/vitap-university/',
  youtube: 'https://www.youtube.com/@VITAP',
};

export const ZONES = {
  sports: { path: '/sports', name: 'Sports Arena', card: 'The Arena', sub: 'Sports & Athletics Tournaments', accent: '#f7b13c',
    lead: 'Pitch, court, track and platform. Bring a squad or turn up on your own.' },
  stage: { path: '/stage', name: 'Dance & Stage', card: 'Main Stage', sub: 'Dance & Performing Arts', accent: '#83ebe0',
    lead: 'Solo performances and group sets by day, pro-shows after dark.' },
  vasudaikam: { path: '/vasudaikam', name: 'Vasudaikam', card: 'Vasudaikam', sub: 'Grand Cultural Parade', accent: '#ffc24d',
    lead: 'One nation, a million stories. The state-wise rally through campus.' },
  };

const MW = 'Men, Women';
// art: [centre x, centre y, width] inside the 2576 × 1061 scene
// rows: name, open to, squad, entry fee in rupees
export let SPORTS = [
  { title: 'Team sports', art: [560, 850, 330], rows: [
    ['Cricket', 'Men', '15 players', 5000, '11–17 Feb'], ['Football', 'Men', '17 players', 5000, '12–13 Feb'], ['Basketball', MW, '12 players', 4000, '12–13 Feb'],
    ['Volleyball', MW, '12 players', 4000, '12–13 Feb'], ['Kabaddi', MW, '12 players', 4000, '14–15 Feb'], ['Kho-Kho', MW, '12 players', 4000, '12–13 Feb'],
    ['Throwball', 'Women', '12 players', 3000, '14 Feb']] },
  { title: 'Racquet and board', art: [808, 850, 250], rows: [
    ['Badminton Singles', MW, 'Individual', 400, '12–13 Feb'], ['Badminton Doubles', MW, 'Pair', 800, '12–13 Feb'], ['Table Tennis Singles', MW, 'Individual', 400, '12–13 Feb'],
    ['Table Tennis Doubles', MW, 'Pair', 800, '12–13 Feb'], ['Lawn Tennis Singles', 'Men', 'Individual', 400, '12–13 Feb'], ['Chess', MW, 'Individual', 400, '12–13 Feb']] },
  { title: 'Track and field', art: [708, 885, 300], rows: [
    ['100 Metres', MW, 'Individual', 400, '15 Feb'], ['400 Metres', MW, 'Individual', 400, '15 Feb'], ['4 × 100 m Relay', MW, 'Relay', 400, '15 Feb'],
    ['Long Jump', MW, 'Individual', 400, '15 Feb'], ['Triple Jump', MW, 'Individual', 400, '15 Feb'], ['Shot Put', MW, 'Individual', 400, '15 Feb'],
    ['Discus Throw', MW, 'Individual', 400, '15 Feb']] },
  { title: 'Strength', art: [708, 885, 300], rows: [
    ['Power Lifting 59–64 kg', 'Men', 'Individual', 500, '15 Feb'], ['Power Lifting 65–74 kg', 'Men', 'Individual', 500, '15 Feb'],
    ['Power Lifting 75–84 kg', 'Men', 'Individual', 500, '15 Feb'], ['Power Lifting over 85 kg', 'Men', 'Individual', 500, '15 Feb']] },
];
// blurb: one line for the home page cards; fig: the silhouette drawn on that card (pages.js FIGS)
export let STAGE = [
  { title: 'V-Step Up', note: 'Dance', fig: 'dance', blurb: 'Dance battles, classical and western, solo and group.', art: [1240, 875, 420], rows: [
    ['Classical Dance Battle', 'Solo', '17–22 Feb'], ['Western Dance Battle', 'Solo', '17–22 Feb'], ['Classical Group Battle', 'Group', '17–23 Feb'], ['Western Group Battle', 'Group', '17–23 Feb']] },
  { title: 'V-Rhythm', note: 'Music', fig: 'band', blurb: 'Music battles, bands and a cappella.', art: [1590, 870, 300], rows: [
    ['Classical Rhythm Battle', 'Solo', '17–23 Feb'], ['Western Rhythm Battle', 'Solo', '17–23 Feb'], ['Battle of Bands, Classic', 'Group', '17–22 Feb'],
    ['Battle of Bands, Western', 'Group', '17–22 Feb'], ['A Cappella Battle Arena', 'Group', '17–22 Feb']] },
  { title: 'V-Glam', note: 'Fashion', fig: 'glam', blurb: 'Fashion, traditional and western, on the ramp and behind it.', art: [1985, 880, 290], rows: [
    ['Traditional, Boys', 'Solo', '17–24 Feb'], ['Traditional, Girls', 'Solo', '17–24 Feb'], ['Western, Boys', 'Solo', '17–24 Feb'], ['Western, Girls', 'Solo', '17–24 Feb'], ['Designers', 'Solo or group', '17–24 Feb']] },
  { title: 'V-Stand-Up', note: 'Comedy', fig: 'mic', blurb: 'One mic, no band to hide behind.', art: [1288, 715, 380], rows: [['Stand-Up Comedy', 'Solo', '17–24 Feb']] },
  { title: 'V-Nukkad Natak', note: 'Street play', fig: 'natak', blurb: 'Street plays that have something to say.', art: [1288, 715, 380], rows: [['Nukkad Natak', 'Group', '17–24 Feb']] },
];
export let SHOWS = [
  { day: 'Night 1', date: 'Fri 19 Feb', time: 'After dark', name: 'Revealing soon', genre: 'Pro-show artist to be announced' },
  { day: 'Night 2', date: 'Sat 20 Feb', time: 'After dark', name: 'Revealing soon', genre: 'Pro-show artist to be announced' },
  { day: 'Night 3', date: 'Sun 21 Feb', time: 'After dark', name: 'Revealing soon', genre: 'Pro-show artist to be announced' },
];
export let SHOWS_NOTE = 'Three pro-show nights on the main stage. The artists are revealed soon.';

export let SCHEDULE = [
  { day: 'Day 1', date: 'Fri 19 Feb', slots: [
    ['09:00', 'Opening ceremony', 'Campus Auditorium', 'fest'], ['10:00', 'Team sports: league games', 'Sports grounds', 'sports'],
    ['14:00', 'V-Step Up: dance battles', 'Main stage', 'stage'], ['17:00', 'Track and field heats', 'Athletics track', 'sports'],
    ['After dark', 'Pro-show night 1: revealing soon', 'Main stage', 'stage']] },
  { day: 'Day 2', date: 'Sat 20 Feb', slots: [
    ['09:00', 'Vasudaikam', 'Main avenue', 'vasudaikam'], ['10:00', 'Racquet and board events', 'Indoor sports hall', 'sports'],
    ['14:00', 'V-Rhythm: Battle of Bands', 'Main stage', 'stage'], ['16:30', 'V-Glam: fashion', 'Main stage', 'stage'],
    ['After dark', 'Pro-show night 2: revealing soon', 'Main stage', 'stage']] },
  { day: 'Day 3', date: 'Sun 21 Feb', slots: [
    ['09:00', 'Yantra-Gen: code a pattern, draw it in rice flour', 'Central Lawn', 'vasudaikam'], ['10:00', 'Sports finals', 'Sports grounds', 'sports'],
    ['15:00', 'Stand-up and Nukkad Natak', 'Campus Auditorium', 'stage'], ['18:00', 'Prize giving', 'Main stage', 'fest'],
    ['After dark', 'Pro-show night 3: revealing soon', 'Main stage', 'stage']] },
];
export let SCHEDULE_NOTE = 'Provisional. Times, fixtures and the Vasudaikam route are still to be published.';

// Stops along the Vasudaikam parade picture: [x, y, width], title, text
export const PARADE = [
  [[2070, 640, 560], 'The gate', 'Marigold strings, brass lamps and one name over the arch.'],
  [[1890, 850, 440], 'The contingents', 'Each state walks in its own weave, cut and colour.'],
  [[2130, 850, 360], 'The drums', 'The dhol sets the pace for everyone behind it.'],
  [[2270, 800, 420], 'The floats', 'Jeeps, painted end to end, carry the flags.'],
  [[2330, 950, 420], 'The rangoli', 'Petals and powder, finished before the lamps are lit.'],
];
// Banners in "Walk with your state": pattern name (drawn in vasudaikam.js), weave, state
export const WEAVES = [
  ['zari', 'Mangalagiri', 'Andhra Pradesh'], ['ikat', 'Pochampally ikat', 'Telangana'], ['kasavu', 'Kasavu', 'Kerala'], ['temple', 'Kanchipuram', 'Tamil Nadu'],
  ['bandhani', 'Bandhani', 'Gujarat'], ['leheriya', 'Leheriya', 'Rajasthan'], ['phulkari', 'Phulkari', 'Punjab'], ['gamosa', 'Gamosa', 'Assam'],
];
// past editions: who played, night by night (from vitopia.vitap.ac.in and the past festival sites)
export let HISTORY = [
  { year: '2026', top: 'Darshan Raval, Mohana Bhogaraju', text: 'Darshan Raval, Mohana Bhogaraju, Hesham Abdul Wahab and Pineapple Express: ten acts over three nights, 22–24 Feb 2026.', href: 'https://vitopia.vitap.ac.in/',
    nights: [['Day 1', [['Mohana Bhogaraju', 'Playback singer'], ['Hesham Abdul Wahab', 'Music director'], ['DJ Notorious', 'DJ']]],
      ['Day 2', [['Darshan Raval', 'Singer'], ['Band Circles', 'Band'], ['Band Macca', 'Band'], ['DJ Teri Miko', 'DJ']]],
      ['Day 3', [['Pineapple Express', 'Band'], ['Mohan Sisters', 'Live performances'], ['DJ Prithvi Sai', 'DJ']]]] },
  { year: '2025', top: 'Armaan Malik, Karthik', text: 'Armaan Malik, Karthik and Shalmali Kholgade, with Masala Coffee, Swaraag and Abishek Kumar.', href: 'https://vitopia2025-vitap.vercel.app/',
    nights: [['Day 1', [['DJ Paroma', 'DJ'], ['Band Swaraag', 'Band'], ['Band Sehari', 'Band']]],
      ['Day 2', [['Karthik', 'Singer'], ['Shalmali Kholgade', 'Playback singer'], ['Esha Singh', 'Professional shooter'], ['DJ Yesh', 'DJ']]],
      ['Day 3', [['Armaan Malik', 'Singer'], ['Masala Coffee', 'Band'], ['Abishek Kumar', 'Stand-up comedian'], ['DJ NYK', 'DJ'], ['DJ Mark', 'DJ']]]] },
  { year: '2024', top: 'Jonita Gandhi, Salim–Sulaiman', text: 'Jonita Gandhi, Salim–Sulaiman, Nucleya, Thaikkudam Bridge, Jammers and the Progressive Brothers.', href: 'https://vitopia-2024-next.vercel.app/',
    nights: [['Line-up', [['Jonita Gandhi', 'Singer'], ['Salim–Sulaiman', 'Music directors'], ['Thaikkudam Bridge', 'Multi-genre band'], ['Nucleya', 'DJ and producer'], ['Progressive Brothers', 'DJ duo'], ['Jammers', 'Telugu band']]]] },
  { year: '2023', top: 'P. V. Sindhu, Akash Gupta', text: 'P. V. Sindhu at the sports event, Akash Gupta and a comedy show.', href: 'https://vitopia-2023.pages.dev/',
    nights: [['Highlights', [['P. V. Sindhu', 'At the sports event'], ['Akash Gupta', 'Stand-up comedian']]]] },
];
// the "Who is the guest?" teaser on the home page: one question per silhouette, then the reveal
export const GUESSES = [['voice', 'A voice you know by heart?'], ['band', 'A band that shakes the campus?'], ['dance', 'A dancer nobody can follow?'], ['mic', 'Someone who only needs a mic?']];
export const TEES = [
  { title: 'VITopia Official Tee', text: 'The festival T-shirt, printed front.', price: '₹270', base: '#14181e' },
  { title: 'Limited Edition Graphic Tee', text: 'A short run in a premium cotton blend.', price: '₹270', base: '#f3e9da' },
];
// Core committee for 2027 (convenor confirmed by the organisers; co-convenors as listed for 2027, CONFIRM)
export const CORE = [['Dr. Sambhudutta Nanda', 'Convenor'], ['Dr. Vasili B V Nagarjuna', 'Co-convenor, sports'], ['Dr. Ayesha Khatun', 'Co-convenor, sports'],
  ['Dr. Aby Abraham', 'Co-convenor, cultural'], ['Dr. Triveni Rajashekhar Mandlimath', 'Co-convenor, cultural'], ['Dr. Nagendra Panini Challa', 'Co-convenor, cultural']];
export const PEOPLE = [
  { group: 'Convenors', list: [['Dr. Sambhudutta Nanda', 'Convenor', 'convenor.vitopia@vitap.ac.in'], ['Dr. Karishma Bisht', 'Cultural events', 'karishma.b@vitap.ac.in'],
    ['Dr. Guruprakash Jayabalasamy', 'Pro-shows', 'guruprakash.j@vitap.ac.in'], ['Dr. U M Gopala Krishna', 'Sports', 'gopalkrishna.um@vitap.ac.in']] },
  { group: 'Sports desk', list: [['Dr. Chillu Naresh', 'Coordinator', 'naresh.ch@vitap.ac.in'], ['Dr. N Rama Chandra Rao', 'Physical education', 'ped@vitap.ac.in']] },
  { group: 'Stay and travel', list: [['Dr. G D V Santhosh Kumar', 'Boys’ accommodation', 'santhosh.gdv@vitap.ac.in'], ['Dr. Malavika Ganta', 'Girls’ accommodation', 'malavika.g@vitap.ac.in'],
    ['Dr. K Mahipal Reddy', 'Transport', 'mahipal.reddy@vitap.ac.in']] },
];
export const CULTURAL_MAIL = 'karishma.b@vitap.ac.in';
export let CONVENOR_MAIL = 'convenor.vitopia@vitap.ac.in';
// sports bookings go to the sports desk coordinator (2026 contact): CONFIRM for 2027
export const SPORTS_MAIL = 'naresh.ch@vitap.ac.in';

/* ------------------------------------------------------------------
   THE UNIVERSITY. From vitap.ac.in (read 21 December 2026):
   /advantages, /vision-and-mission, /infrastructure, /sports, /hostels,
   /clubs-and-chapters, /contact-us, /leadership, /allschools.
   The site published no ranking figures we could read, so none are shown.
   ------------------------------------------------------------------ */
export const UNI = {
  site: 'https://vitap.ac.in/',
  address: 'Beside AP Secretariat, Amaravati, Andhra Pradesh 522241',
  mail: 'info@vitap.ac.in',
  motto: 'Apply Knowledge. Improve Life!',
  vision: 'We shall transform higher education and contribute to the improvement of life itself by the application of knowledge.',
  about: 'VIT-AP is the Andhra Pradesh campus of the Vellore Institute of Technology, at the heart of Amaravati, the state capital. Flexible courses, Engineering Clinics, a mentoring scheme and international transfer programmes sit alongside a campus that never really goes quiet.',
  stats: [
    [200, '', 'acres', 'of campus in Amaravati', 'M12 21v-7M12 14 8.5 11M12 12l3-2.5M7 15a4 4 0 0 1-1.6-7.6A6.5 6.5 0 0 1 18 6.6 4.4 4.4 0 0 1 17 15ZM4 21h16'],
    [8, '', 'schools', 'from engineering to law and business', 'm2 9 10-5 10 5-10 5ZM6 11.5V16c3 3 9 3 12 0v-4.500M22 9v6'],
    [90, '+', 'clubs', 'technical, cultural, regional and social', 'M4 5h16v6a8 8 0 0 1-16 0ZM8 10h2M14 10h2M8.500 14c2 2 5 2 7 0'],
    [700, '+', 'companies', 'recruiting through the Career Development Centre', 'M3 8h18v12H3ZM9 8V5h6v3M3 13h18M12 12v2.500'],
    [21, 'K+', 'students', 'on one campus', 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM2.500 20a6.500 6.500 0 0 1 13 0M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500a6.500 6.500 0 0 1 3.500 5.500'],
    [2017, '', 'founding year', 'of VIT-AP', 'M6 21V4M6 5q4-2.500 7 0t6 0v8q-3 2.500-6 0t-7 0'],
  ],
  schools: ['Computer Science and Engineering', 'Electronics Engineering', 'Mechanical Engineering', 'Advanced Sciences', 'Social Sciences and Humanities', 'Law', 'Business', 'Bio Sciences and Technology'],
};
// a line about each place in the 3D campus; keys match the fly-to buttons
export const PLACES = {
  overview: '200 acres beside the AP Secretariat, in Amaravati.',
  stage: "The VITopia main stage and its runway, on the sports ground by the ladies' hostels. Where it stands here is illustrative.",
  crowd: 'Among the audience, facing the main stage.',
  parade: 'Vasudaikam comes down the avenue: one contingent for every state.',
  gate: 'The main gate and the VIT-AP name pillar, where the avenue meets the main road.',
  entrance: 'The front of the Central Block, with its fountain.',
  central: 'The Central Block, or Mahatma Gandhi Block: eleven storeys with the library, an auditorium and the health centre.',
  academic: 'Academic Block 1 (Sarvepalli Radhakrishnan Block) and Academic Block 2 (APJ Abdul Kalam Block).',
  hostels: "Men's hostels MH-1 to MH-7, east and south of the Central Block: AC and non-AC rooms, wardens round the clock, a night canteen.",
  ladies: "Ladies' hostels LH-1 to LH-3, in the south-west of campus.",
  sports: 'Cricket, football, basketball, volleyball and tennis outside. Badminton, squash, a gym and rock climbing indoors.',
  food: 'Food Street, just south-west of the Central Block.',
};
// questions people ask before they come; answers use only what this site already says
export let FAQ = [
  ['When and where is VITopia 2027?', `${DATES}, on the VIT-AP campus, beside the AP Secretariat in Amaravati, Andhra Pradesh 522241.`],
  ['Who can take part?', 'VIT-AP students, and students from other colleges as guest participants. Both register on the VIT-AP events portal.'],
  ['How do I register a team?', 'Pick your events on the Sports Arena and Dance & Stage pages, then register through the events portal. Squad sizes and fees shown are the 2026 figures until the 2027 ones are published.'],
  ['Is the pass I make on this site my ticket?', 'No. It is a keepsake to share. Entry is by your registration on the events portal.'],
  ['Where do outstation participants stay?', 'In the campus hostels: ₹400 a day for a non-AC room or ₹500 a day for an AC room. See the Accommodation page.'],
  ['Can I pay on this website?', 'No. Registration and payment happen only on the official VIT-AP events portal. This site never takes payments and never asks for your university login.'],
  ['What is the difference between prime events and the VITopia Carnival?', 'Prime events are the headline competitions listed on the Sports Arena and Dance &amp; Stage pages. The VITopia Carnival holds the informal ones around them; they are listed once confirmed.'],
  ['How do I reach the campus?', 'Fly to Vijayawada (VGA) or take the train to Vijayawada Junction (BZA), then continue by road to Amaravati. See “Getting here” on the Accommodation page.'],
];

/* TEAM: faculty coordinators are in PEOPLE above; student desks below. */
// student desks; members are announced once the 2027 core team is chosen
export const DESKS = [
  ['Sports', 'Fixtures, grounds and referees for every match.'], ['Cultural', 'Dance, music, drama and the stage schedule.'],
  ['Pro-shows', 'Artists, sound, light and the nights after dark.'], ['Vasudaikam', 'State contingents and the rally route.'],
  ['Hospitality', 'Stay, food and help for outstation teams.'], ['Media & design', 'Photos, films, posters and social.'],
  ['Tech & web', 'This site, registrations and live scores.'], ['Partnerships', 'Sponsors, stalls and partner activations.'],
];

/* SPONSORS. No 2027 partners are confirmed yet; the tiers are an offer to
   discuss, without prices. Audience figures: 21,000+ students given by the
   organisers (Dec 2026), the rest counted from this file. */
export const TIERS = [
  ['Title partner', 'One brand, named with the festival.', ['Name on the festival mark and every poster', 'Main-stage LED wall between acts', 'Opening and closing night mentions', 'First pick of stall space']],
  ['Associate partner', 'Beside us across all three days.', ['Logo on stage, passes and this site', 'Stall in the main concourse', 'Social posts during the festival']],
  ['Zone partner', 'Own one zone: Sports Arena, Dance & Stage, or Vasudaikam.', ['The zone carries your name', 'Branding at its venue and on its page', 'Present the prizes in that zone']],
  ['Community & media', 'Food, gear, radio, press and campus clubs.', ['Credit on this site and in the programme', 'A stall or a pop-up on campus', 'Content made with our media desk']],
];
export let SPONSOR_MAIL = CONVENOR_MAIL;
/* The partner train on the Sponsorship page. Add each confirmed sponsor here, in the order they should ride:
   { name: 'Brand', tier: 'Title partner', logo: '/art/sponsors/brand.webp', url: 'https://brand.example' }
   (logo and url are optional; without a logo the name is shown). While the list is empty, the train carries
   the open partner slots. */
export const SPONSORS = [];
export const OPEN_SLOTS = ['Title partner', 'Associate partner', 'Sports Arena', 'Dance & Stage', 'Vasudaikam', 'Food partner', 'Media partner'];

/* ABOUT and CONVENOR. The paragraph draws on vitopia2025-vitap.vercel.app ("the annual
   international cultural and sports festival conducted by VIT-AP University") and
   vitap.ac.in/celebrations. Convenor for 2027: Dr. Sambhudutta Nanda (given by the organisers, Dec 2026). */
export let ABOUT = [
  'VITopia is VIT-AP University’s annual international sports and cultural festival. Every February, colleges from across the country come to Amaravati to compete, perform and celebrate on one campus.',
  'Three days bring tournaments on the grounds and courts, dance and music performances on the main stage, Vasudaikam with its state contingents, and pro-shows after dark.',
];
export let CONVENOR = { name: 'Dr. Sambhudutta Nanda', role: 'Convenor, VITopia 2027', mail: CONVENOR_MAIL, tagline: 'See you on the VIT-AP campus in February.' };

/* WEB RADIO (src/webradio.js).
   feed:   the bulletins, written in the dashboard under Radio updates. It can point at any address that
           returns the same JSON (for example a file the festival desk can edit online).
           Each bulletin: { "id": unique text, "time": "2027-02-19T10:00+05:30", "title": "...", "text": "..." }
   stream: the live show. Paste the internet-radio address here (an MP3 or AAC stream from Icecast,
           AzuraCast, Zeno.fm or similar). Leave it empty and the Live button explains it is off air. */
export const RADIO = { feed: '/radio/updates.json', stream: '', poll: 60 };


/* ACCOMMODATION for outstation participants, in the campus hostels. Charges given by the organisers (Dec 2026). */
export const ROOMS = [
  { name: 'Non-AC room', price: 400, perks: ['Shared hostel room with bed and storage', 'Common washrooms with hot water', 'Wardens and security round the clock'] },
  { name: 'AC room', price: 500, perks: ['Air-conditioned shared hostel room', 'Attached or common washrooms with hot water', 'Wardens and security round the clock'] },
];
export const ROOMS_NOTE = 'Charges are per person, per day. Rooms go first come, first served; men and women stay in separate hostels.';

/* GALLERY: films on YouTube (ids in VIDEOS below). Photos go here once the media desk shares them:
   { src: '/art/gallery/name.webp', alt: 'what is in it', year: '2026' } */
export const PHOTOS = [];
// prime events are the listed competitions; non-prime (informal) events are listed once confirmed
export const NONPRIME = [];

/* GETTING HERE (Accommodation page). Shuttle details for 2027 are not announced yet. */
export const TRAVEL = [
  ['By air', 'Fly to Vijayawada International Airport (VGA), then continue by road to Amaravati.'],
  ['By train', 'Vijayawada Junction (BZA) is the main railway station for the region. Continue by road to the campus.'],
  ['By road', 'VIT-AP University is in Amaravati, near Vijayawada in Andhra Pradesh, beside the AP Secretariat.'],
  ['Festival shuttles', 'Routes and timings for 2027 are not announced yet. Ask the transport desk.'],
];
// how registration works (Passes page)
export const STEPS = [['Find your event', 'Pick it on the Sports Arena or Dance &amp; Stage page.'], ['Open the portal', 'Register buttons open the VIT-AP events portal, events.vitap.ac.in.'], ['Finish on the portal', 'Sign in, fill in your details and pay there.']];

/* VIDEOS. Paste a YouTube video id (the part after watch?v=) and redeploy.
   song:       plays on the site after "Click here to enter", with a mute button (VIT-AP's VITopia film)
   vasudaikam: opens when someone goes to the Vasudaikam page; empty shows a 'coming soon' card
   stage:      an MP4 file in public/ (for example '/video/dance.mp4') shown on the stage screen behind the flagpole */
// YouTube ids (song, vasudaikam, dance) and an MP4 for the 3D stage's LED wall (stage).
// dance: VIT-AP's VITopia 2026 aftermovie, always shown muted with the VITopia song as its music
/* Inside the VITopia website these values come from its dashboard: the server passes them to applyData before it
   builds the page, and the browser reads the same values from <script id="vx-data">. Anything not passed keeps the value above. */
export let MARQUEE = null, DAYLIST = [['19', 'Fri'], ['20', 'Sat'], ['21', 'Sun']], COUNT_TITLE = 'Three days in February', KEYDATES = null;   // the days of the sports and of the festival, side by side
const BASE = { START, DATES, DATES_SHORT, DAYS, COUNTS, SHOWS, SHOWS_NOTE, SCHEDULE, SCHEDULE_NOTE, HISTORY, FAQ, CONVENOR_MAIL, SPONSOR_MAIL, ABOUT, CONVENOR, MARQUEE, DAYLIST, COUNT_TITLE, KEYDATES, SPORTS, STAGE, LINKS: { ...LINKS } };
export function applyData(o = {}) {
  const v = { ...BASE, ...o, LINKS: { ...BASE.LINKS, ...o.LINKS } };
  START = new Date(v.START); DATES = v.DATES; DATES_SHORT = v.DATES_SHORT; DAYS = v.DAYS; COUNTS = v.COUNTS; SHOWS = v.SHOWS; SHOWS_NOTE = v.SHOWS_NOTE;
  SCHEDULE = v.SCHEDULE; SCHEDULE_NOTE = v.SCHEDULE_NOTE; HISTORY = v.HISTORY; FAQ = v.FAQ; CONVENOR_MAIL = v.CONVENOR_MAIL; SPONSOR_MAIL = v.SPONSOR_MAIL;
  ABOUT = v.ABOUT; CONVENOR = v.CONVENOR; MARQUEE = v.MARQUEE; DAYLIST = v.DAYLIST; COUNT_TITLE = v.COUNT_TITLE; KEYDATES = v.KEYDATES; SPORTS = v.SPORTS; STAGE = v.STAGE; Object.assign(LINKS, v.LINKS);
}
if (typeof document !== 'undefined') { const el = document.getElementById('vx-data'); if (el) try { applyData(JSON.parse(el.textContent)); } catch (e) { console.warn('Festival data unreadable', e); } }

export const VIDEOS = { song: 'HYbVF3T6aBM', vasudaikam: 'qTE_WVVJAxc', dance: 'tbxojmIu_8g', danceFrom: 20, stage: '' };
