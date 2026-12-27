// the painted banners that act as buttons on the home page: left, top, right, bottom in artwork pixels
// screen: the stage screen under the banner, behind the flagpole, where VIDEOS.stage plays
export const SIGNS = { stage: [1084, 584, 1492, 622], vasudaikam: [1874, 524, 2240, 602], screen: [1112, 626, 1462, 772] };
// which zone of the painting is under a spot, given as its share of the picture's width
export const zoneOf = (centre, wide, at) => { const x = centre + (at - .5) * wide; return x < 1075 ? 'sports' : x < 1475 ? 'stage' : 'vasudaikam'; };
export const WHO = { sports: [905, 1130], stage: [1290, 1130], vasudaikam: [1700, 1130] };   // at the characters' feet, clear of their faces
export const ROUTES = {
  '/': { view: 'home', title: 'VITopia 2027, VIT-AP Amaravati', desc: 'VITopia, the annual festival of VIT-AP, Amaravati. 19 to 21 February 2027.' },
  '/sports': { view: 'sports', title: 'Sports Arena | VITopia 2027', desc: 'Team, racquet, track and strength events at VITopia.' },
  '/stage': { view: 'stage', title: 'Dance and Stage | VITopia 2027', desc: 'Dance, music, fashion, comedy and pro-shows at VITopia.' },
  '/vasudaikam': { view: 'vasudaikam', title: 'Vasudaikam | VITopia 2027', desc: 'The state-wise rally at VITopia: one nation, a million stories.' },
  '/campus': { view: 'campus', title: 'Campus in 3D | VITopia 2027', desc: 'Fly around the VIT-AP campus in 3D and find the VITopia zones.' },
  '/passes': { view: 'passes', title: 'Passes | VITopia 2027', desc: 'Register for VITopia and make your pass.' },
  '/merchandise': { view: 'merch', title: 'Merchandise | VITopia 2027', desc: 'Official VITopia T-shirts.' },
  '/team': { view: 'team', title: 'The team | VITopia 2027', desc: 'The patrons, faculty coordinators and student teams behind VITopia.' },
  '/sponsors': { view: 'sponsors', title: 'Sponsorship and partners | VITopia 2027', desc: 'Partner with VITopia 2027 at VIT-AP, Amaravati.' },
  '/accommodation': { view: 'accommodation', title: 'Accommodation | VITopia 2027', desc: 'AC and non-AC hostel rooms on the VIT-AP campus for VITopia participants.' },
  '/events': { view: 'events', title: 'All events | VITopia 2027', desc: 'Every sports and cultural event at VITopia, with search, filters and a personal itinerary.' },
  '/itinerary': { view: 'itinerary', title: 'My itinerary | VITopia 2027', desc: 'The VITopia events you saved on this device.' },
  '/schedule': { view: 'schedule', title: 'Schedule | VITopia 2027', desc: 'Three days of VITopia, 19 to 21 February 2027, hour by hour.' },
  '/artists': { view: 'artists', title: 'Artists | VITopia 2027', desc: 'The VITopia 2027 line-up, coming soon, and every artist who played before.' },
  '/editions': { view: 'editions', title: 'Previous editions | VITopia', desc: 'VITopia 2023 to 2026: who played and what happened.' },
  '/faqs': { view: 'faqs', title: 'FAQs | VITopia 2027', desc: 'Registration, events, stay and travel: questions about VITopia, answered.' },
  '/about': { view: 'about', title: 'About VITopia | VITopia 2027', desc: 'What VITopia is, prime and non-prime events, and VIT-AP University.' },
  '/travel': { view: 'travel', title: 'Getting here | VITopia 2027', desc: 'How to reach VIT-AP University, Amaravati, by air, train and road.' },
  '/gallery': { view: 'gallery', title: 'Gallery | VITopia 2027', desc: 'Films and photos from VITopia.' },
  '/contact': { view: 'contact', title: 'Contact | VITopia 2027', desc: 'Reach the VITopia coordinators.' },
};
