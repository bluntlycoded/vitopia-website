// vendor/vitopia-home/src/data.js
var START = /* @__PURE__ */ new Date("2027-02-19T09:00:00+05:30");
var DATES = "19–21 February 2027";
var DATES_SHORT = "19–21 Feb 2027";
var DAYS = 3;
var COUNTS = {
	sports: [49, "+"],
	stage: [20, ""]
};
var LINKS = {
	internal: "https://events.vitap.ac.in/",
	external: "https://events.vitap.ac.in/",
	shop: "https://events.vitap.ac.in/",
	rules: "https://vitopia.vitap.ac.in/Rules-Regulations.pdf",
	map: "https://maps.app.goo.gl/PSy6LqAeRo16vSd68",
	instagram: "https://www.instagram.com/vitap.vitopia/",
	facebook: "https://www.facebook.com/vitap.university/",
	linkedin: "https://www.linkedin.com/school/vitap-university/",
	youtube: "https://www.youtube.com/@VITAP"
};
var ZONES = {
	sports: {
		path: "/sports",
		name: "Sports Arena",
		card: "The Arena",
		sub: "Sports & Athletics Tournaments",
		accent: "#f7b13c",
		lead: "Pitch, court, track and platform. Bring a squad or turn up on your own."
	},
	stage: {
		path: "/stage",
		name: "Dance & Stage",
		card: "Main Stage",
		sub: "Dance & Performing Arts",
		accent: "#83ebe0",
		lead: "Solo battles and group sets by day, pro-shows after dark."
	},
	vasudaikam: {
		path: "/vasudaikam",
		name: "Vasudaikam",
		card: "Vasudaikam",
		sub: "Grand Cultural Parade",
		accent: "#ffc24d",
		lead: "One nation, a million stories. The state-wise rally through campus."
	}
};
var MW = "Men, Women";
var SPORTS = [
	{
		title: "Team sports",
		art: [
			560,
			850,
			330
		],
		rows: [
			[
				"Cricket",
				"Men",
				"15 players",
				5e3,
				"11–17 Feb"
			],
			[
				"Football",
				"Men",
				"17 players",
				5e3,
				"12–13 Feb"
			],
			[
				"Basketball",
				MW,
				"12 players",
				4e3,
				"12–13 Feb"
			],
			[
				"Volleyball",
				MW,
				"12 players",
				4e3,
				"12–13 Feb"
			],
			[
				"Kabaddi",
				MW,
				"12 players",
				4e3,
				"14–15 Feb"
			],
			[
				"Kho-Kho",
				MW,
				"12 players",
				4e3,
				"12–13 Feb"
			],
			[
				"Throwball",
				"Women",
				"12 players",
				3e3,
				"14 Feb"
			]
		]
	},
	{
		title: "Racquet and board",
		art: [
			808,
			850,
			250
		],
		rows: [
			[
				"Badminton Singles",
				MW,
				"Individual",
				400,
				"12–13 Feb"
			],
			[
				"Badminton Doubles",
				MW,
				"Pair",
				800,
				"12–13 Feb"
			],
			[
				"Table Tennis Singles",
				MW,
				"Individual",
				400,
				"12–13 Feb"
			],
			[
				"Table Tennis Doubles",
				MW,
				"Pair",
				800,
				"12–13 Feb"
			],
			[
				"Lawn Tennis Singles",
				"Men",
				"Individual",
				400,
				"12–13 Feb"
			],
			[
				"Chess",
				MW,
				"Individual",
				400,
				"12–13 Feb"
			]
		]
	},
	{
		title: "Track and field",
		art: [
			708,
			885,
			300
		],
		rows: [
			[
				"100 Metres",
				MW,
				"Individual",
				400,
				"15 Feb"
			],
			[
				"400 Metres",
				MW,
				"Individual",
				400,
				"15 Feb"
			],
			[
				"4 × 100 m Relay",
				MW,
				"Relay",
				400,
				"15 Feb"
			],
			[
				"Long Jump",
				MW,
				"Individual",
				400,
				"15 Feb"
			],
			[
				"Triple Jump",
				MW,
				"Individual",
				400,
				"15 Feb"
			],
			[
				"Shot Put",
				MW,
				"Individual",
				400,
				"15 Feb"
			],
			[
				"Discus Throw",
				MW,
				"Individual",
				400,
				"15 Feb"
			]
		]
	},
	{
		title: "Strength",
		art: [
			708,
			885,
			300
		],
		rows: [
			[
				"Power Lifting 59–64 kg",
				"Men",
				"Individual",
				500,
				"15 Feb"
			],
			[
				"Power Lifting 65–74 kg",
				"Men",
				"Individual",
				500,
				"15 Feb"
			],
			[
				"Power Lifting 75–84 kg",
				"Men",
				"Individual",
				500,
				"15 Feb"
			],
			[
				"Power Lifting over 85 kg",
				"Men",
				"Individual",
				500,
				"15 Feb"
			]
		]
	}
];
var STAGE = [
	{
		title: "V-Step Up",
		note: "Dance",
		fig: "dance",
		blurb: "Dance battles, classical and western, solo and group.",
		art: [
			1240,
			875,
			420
		],
		rows: [
			[
				"Classical Dance Battle",
				"Solo",
				"17–22 Feb"
			],
			[
				"Western Dance Battle",
				"Solo",
				"17–22 Feb"
			],
			[
				"Classical Group Battle",
				"Group",
				"17–23 Feb"
			],
			[
				"Western Group Battle",
				"Group",
				"17–23 Feb"
			]
		]
	},
	{
		title: "V-Rhythm",
		note: "Music",
		fig: "band",
		blurb: "Music battles, bands and a cappella.",
		art: [
			1590,
			870,
			300
		],
		rows: [
			[
				"Classical Rhythm Battle",
				"Solo",
				"17–23 Feb"
			],
			[
				"Western Rhythm Battle",
				"Solo",
				"17–23 Feb"
			],
			[
				"Battle of Bands, Classic",
				"Group",
				"17–22 Feb"
			],
			[
				"Battle of Bands, Western",
				"Group",
				"17–22 Feb"
			],
			[
				"A Cappella Battle Arena",
				"Group",
				"17–22 Feb"
			]
		]
	},
	{
		title: "V-Glam",
		note: "Fashion",
		fig: "glam",
		blurb: "Fashion, traditional and western, on the ramp and behind it.",
		art: [
			1985,
			880,
			290
		],
		rows: [
			[
				"Traditional, Boys",
				"Solo",
				"17–24 Feb"
			],
			[
				"Traditional, Girls",
				"Solo",
				"17–24 Feb"
			],
			[
				"Western, Boys",
				"Solo",
				"17–24 Feb"
			],
			[
				"Western, Girls",
				"Solo",
				"17–24 Feb"
			],
			[
				"Designers",
				"Solo or group",
				"17–24 Feb"
			]
		]
	},
	{
		title: "V-Stand-Up",
		note: "Comedy",
		fig: "mic",
		blurb: "One mic, no band to hide behind.",
		art: [
			1288,
			715,
			380
		],
		rows: [[
			"Stand-Up Comedy",
			"Solo",
			"17–24 Feb"
		]]
	},
	{
		title: "V-Nukkad Natak",
		note: "Street play",
		fig: "natak",
		blurb: "Street plays that have something to say.",
		art: [
			1288,
			715,
			380
		],
		rows: [[
			"Nukkad Natak",
			"Group",
			"17–24 Feb"
		]]
	}
];
var SHOWS = [
	{
		day: "Night 1",
		date: "Fri 19 Feb",
		time: "After dark",
		name: "Revealing soon",
		genre: "Pro-show artist to be announced"
	},
	{
		day: "Night 2",
		date: "Sat 20 Feb",
		time: "After dark",
		name: "Revealing soon",
		genre: "Pro-show artist to be announced"
	},
	{
		day: "Night 3",
		date: "Sun 21 Feb",
		time: "After dark",
		name: "Revealing soon",
		genre: "Pro-show artist to be announced"
	}
];
var SHOWS_NOTE = "Three pro-show nights on the main stage. The artists are revealed soon.";
var SCHEDULE = [
	{
		day: "Day 1",
		date: "Fri 19 Feb",
		slots: [
			[
				"09:00",
				"Opening ceremony",
				"Campus Auditorium",
				"fest"
			],
			[
				"10:00",
				"Team sports: league games",
				"Sports grounds",
				"sports"
			],
			[
				"14:00",
				"V-Step Up: dance battles",
				"Main stage",
				"stage"
			],
			[
				"17:00",
				"Track and field heats",
				"Athletics track",
				"sports"
			],
			[
				"After dark",
				"Pro-show night 1: revealing soon",
				"Main stage",
				"stage"
			]
		]
	},
	{
		day: "Day 2",
		date: "Sat 20 Feb",
		slots: [
			[
				"09:00",
				"Vasudaikam",
				"Main avenue",
				"vasudaikam"
			],
			[
				"10:00",
				"Racquet and board events",
				"Indoor sports hall",
				"sports"
			],
			[
				"14:00",
				"V-Rhythm: Battle of Bands",
				"Main stage",
				"stage"
			],
			[
				"16:30",
				"V-Glam: fashion",
				"Main stage",
				"stage"
			],
			[
				"After dark",
				"Pro-show night 2: revealing soon",
				"Main stage",
				"stage"
			]
		]
	},
	{
		day: "Day 3",
		date: "Sun 21 Feb",
		slots: [
			[
				"09:00",
				"Yantra-Gen: code a pattern, draw it in rice flour",
				"Central Lawn",
				"vasudaikam"
			],
			[
				"10:00",
				"Sports finals",
				"Sports grounds",
				"sports"
			],
			[
				"15:00",
				"Stand-up and Nukkad Natak",
				"Campus Auditorium",
				"stage"
			],
			[
				"18:00",
				"Prize giving",
				"Main stage",
				"fest"
			],
			[
				"After dark",
				"Pro-show night 3: revealing soon",
				"Main stage",
				"stage"
			]
		]
	}
];
var SCHEDULE_NOTE = "Provisional. Times, fixtures and the Vasudaikam route are still to be published.";
var PARADE = [
	[
		[
			2070,
			640,
			560
		],
		"The gate",
		"Marigold strings, brass lamps and one name over the arch."
	],
	[
		[
			1890,
			850,
			440
		],
		"The contingents",
		"Each state walks in its own weave, cut and colour."
	],
	[
		[
			2130,
			850,
			360
		],
		"The drums",
		"The dhol sets the pace for everyone behind it."
	],
	[
		[
			2270,
			800,
			420
		],
		"The floats",
		"Jeeps, painted end to end, carry the flags."
	],
	[
		[
			2330,
			950,
			420
		],
		"The rangoli",
		"Petals and powder, finished before the lamps are lit."
	]
];
var WEAVES = [
	[
		"zari",
		"Mangalagiri",
		"Andhra Pradesh"
	],
	[
		"ikat",
		"Pochampally ikat",
		"Telangana"
	],
	[
		"kasavu",
		"Kasavu",
		"Kerala"
	],
	[
		"temple",
		"Kanchipuram",
		"Tamil Nadu"
	],
	[
		"bandhani",
		"Bandhani",
		"Gujarat"
	],
	[
		"leheriya",
		"Leheriya",
		"Rajasthan"
	],
	[
		"phulkari",
		"Phulkari",
		"Punjab"
	],
	[
		"gamosa",
		"Gamosa",
		"Assam"
	]
];
var HISTORY = [
	{
		year: "2026",
		top: "Darshan Raval, Mohana Bhogaraju",
		text: "Darshan Raval, Mohana Bhogaraju, Hesham Abdul Wahab and Pineapple Express: ten acts over three nights, 22–24 Feb 2026.",
		href: "https://vitopia.vitap.ac.in/",
		nights: [
			["Day 1", [
				["Mohana Bhogaraju", "Playback singer"],
				["Hesham Abdul Wahab", "Music director"],
				["DJ Notorious", "DJ"]
			]],
			["Day 2", [
				["Darshan Raval", "Singer"],
				["Band Circles", "Band"],
				["Band Macca", "Band"],
				["DJ Teri Miko", "DJ"]
			]],
			["Day 3", [
				["Pineapple Express", "Band"],
				["Mohan Sisters", "Live performers"],
				["DJ Prithvi Sai", "DJ"]
			]]
		]
	},
	{
		year: "2025",
		top: "Armaan Malik, Karthik",
		text: "Armaan Malik, Karthik and Shalmali Kholgade, with Masala Coffee, Swaraag and Abishek Kumar.",
		href: "https://vitopia2025-vitap.vercel.app/",
		nights: [
			["Day 1", [
				["DJ Paroma", "DJ"],
				["Band Swaraag", "Band"],
				["Band Sehari", "Band"]
			]],
			["Day 2", [
				["Karthik", "Singer"],
				["Shalmali Kholgade", "Playback singer"],
				["Esha Singh", "Professional shooter"],
				["DJ Yesh", "DJ"]
			]],
			["Day 3", [
				["Armaan Malik", "Singer"],
				["Masala Coffee", "Band"],
				["Abishek Kumar", "Stand-up comedian"],
				["DJ NYK", "DJ"],
				["DJ Mark", "DJ"]
			]]
		]
	},
	{
		year: "2024",
		top: "Jonita Gandhi, Salim–Sulaiman",
		text: "Jonita Gandhi, Salim–Sulaiman, Nucleya, Thaikkudam Bridge, Jammers and the Progressive Brothers.",
		href: "https://vitopia-2024-next.vercel.app/",
		nights: [["Line-up", [
			["Jonita Gandhi", "Singer"],
			["Salim–Sulaiman", "Music directors"],
			["Thaikkudam Bridge", "Multi-genre band"],
			["Nucleya", "DJ and producer"],
			["Progressive Brothers", "DJ duo"],
			["Jammers", "Telugu band"]
		]]]
	},
	{
		year: "2023",
		top: "P. V. Sindhu, Akash Gupta",
		text: "P. V. Sindhu at the sports event, Akash Gupta and a comedy show.",
		href: "https://vitopia-2023.pages.dev/",
		nights: [["Highlights", [["P. V. Sindhu", "At the sports event"], ["Akash Gupta", "Stand-up comedian"]]]]
	}
];
var GUESSES = [
	["voice", "A voice you know by heart?"],
	["band", "A band that shakes the campus?"],
	["dance", "A dancer nobody can follow?"],
	["mic", "Someone who only needs a mic?"]
];
var TEES = [{
	title: "VITopia Official Tee",
	text: "The festival T-shirt, printed front.",
	price: "₹270",
	base: "#14181e"
}, {
	title: "Limited Edition Graphic Tee",
	text: "A short run in a premium cotton blend.",
	price: "₹270",
	base: "#f3e9da"
}];
var CORE = [
	["Dr. Sambhudutta Nanda", "Convenor"],
	["Dr. Vasili B V Nagarjuna", "Co-convenor, sports"],
	["Dr. Ayesha Khatun", "Co-convenor, sports"],
	["Dr. Aby Abraham", "Co-convenor, cultural"],
	["Dr. Triveni Rajashekhar Mandlimath", "Co-convenor, cultural"],
	["Dr. Nagendra Panini Challa", "Co-convenor, cultural"]
];
var PEOPLE = [
	{
		group: "Convenors",
		list: [
			[
				"Dr. Sambhudutta Nanda",
				"Convenor",
				"convenor.vitopia@vitap.ac.in"
			],
			[
				"Dr. Karishma Bisht",
				"Cultural events",
				"karishma.b@vitap.ac.in"
			],
			[
				"Dr. Guruprakash Jayabalasamy",
				"Pro-shows",
				"guruprakash.j@vitap.ac.in"
			],
			[
				"Dr. U M Gopala Krishna",
				"Sports",
				"gopalkrishna.um@vitap.ac.in"
			]
		]
	},
	{
		group: "Sports desk",
		list: [[
			"Dr. Chillu Naresh",
			"Coordinator",
			"naresh.ch@vitap.ac.in"
		], [
			"Dr. N Rama Chandra Rao",
			"Physical education",
			"ped@vitap.ac.in"
		]]
	},
	{
		group: "Stay and travel",
		list: [
			[
				"Dr. G D V Santhosh Kumar",
				"Boys’ accommodation",
				"santhosh.gdv@vitap.ac.in"
			],
			[
				"Dr. Malavika Ganta",
				"Girls’ accommodation",
				"malavika.g@vitap.ac.in"
			],
			[
				"Dr. K Mahipal Reddy",
				"Transport",
				"mahipal.reddy@vitap.ac.in"
			]
		]
	}
];
var CULTURAL_MAIL = "karishma.b@vitap.ac.in";
var CONVENOR_MAIL = "convenor.vitopia@vitap.ac.in";
var UNI = {
	site: "https://vitap.ac.in/",
	address: "Beside AP Secretariat, Amaravati, Andhra Pradesh 522241",
	mail: "info@vitap.ac.in",
	motto: "Apply Knowledge. Improve Life!",
	vision: "We shall transform higher education and contribute to the improvement of life itself by the application of knowledge.",
	about: "VIT-AP is the Andhra Pradesh campus of the Vellore Institute of Technology, at the heart of Amaravati, the state capital. Flexible courses, Engineering Clinics, a mentoring scheme and international transfer programmes sit alongside a campus that never really goes quiet.",
	stats: [
		[
			200,
			"",
			"acres",
			"of campus in Amaravati",
			"M12 21v-7M12 14 8.5 11M12 12l3-2.5M7 15a4 4 0 0 1-1.6-7.6A6.5 6.5 0 0 1 18 6.6 4.4 4.4 0 0 1 17 15ZM4 21h16"
		],
		[
			8,
			"",
			"schools",
			"from engineering to law and business",
			"m2 9 10-5 10 5-10 5ZM6 11.5V16c3 3 9 3 12 0v-4.500M22 9v6"
		],
		[
			70,
			"+",
			"clubs",
			"technical, cultural, regional and social",
			"M4 5h16v6a8 8 0 0 1-16 0ZM8 10h2M14 10h2M8.500 14c2 2 5 2 7 0"
		],
		[
			700,
			"+",
			"companies",
			"recruiting through the Career Development Centre",
			"M3 8h18v12H3ZM9 8V5h6v3M3 13h18M12 12v2.500"
		],
		[
			11,
			"",
			"storeys",
			"in the Central Block, 4,61,303 sq ft",
			"M3 21V6q9 4 18 0v15ZM3 11q9 4 18 0M3 16q9 4 18 0M12 21v-3"
		],
		[
			6,
			"",
			"badminton courts",
			"among the indoor sports, with squash and rock climbing",
			"M9 17a3 3 0 0 0 6 0l3-11-4 2-2-4-2 4-4-2ZM9 17h6M12 4v13"
		]
	],
	schools: [
		"Computer Science and Engineering",
		"Electronics Engineering",
		"Mechanical Engineering",
		"Advanced Sciences",
		"Social Sciences and Humanities",
		"Law",
		"Business",
		"Bio Sciences and Technology"
	]
};
var PLACES = {
	overview: "200 acres beside the AP Secretariat, in Amaravati.",
	stage: "The VITopia main stage and its runway, on the sports ground by the ladies' hostels. Where it stands here is illustrative.",
	crowd: "Among the audience, facing the main stage.",
	parade: "Vasudaikam comes down the avenue: one contingent for every state.",
	gate: "The main gate and the VIT-AP name pillar, where the avenue meets the main road.",
	entrance: "The front of the Central Block, with its fountain.",
	central: "The Central Block, or Mahatma Gandhi Block: eleven storeys with the library, an auditorium and the health centre.",
	academic: "Academic Block 1 (Sarvepalli Radhakrishnan Block) and Academic Block 2 (APJ Abdul Kalam Block).",
	hostels: "Men's hostels MH-1 to MH-7, east and south of the Central Block: AC and non-AC rooms, wardens round the clock, a night canteen.",
	ladies: "Ladies' hostels LH-1 to LH-3, in the south-west of campus.",
	sports: "Cricket, football, basketball, volleyball and tennis outside. Badminton, squash, a gym and rock climbing indoors.",
	food: "Food Street, just south-west of the Central Block."
};
var FAQ = [
	["When and where is VITopia 2027?", `${DATES}, on the VIT-AP campus, beside the AP Secretariat in Amaravati, Andhra Pradesh 522241.`],
	["Who can take part?", "VIT-AP students, and students from other colleges as guest participants. Both register on the VIT-AP events portal."],
	["How do I register a team?", "Pick your events on the Sports Arena and Dance & Stage pages, then register through the events portal. Squad sizes and fees shown are the 2026 figures until the 2027 ones are published."],
	["Is the pass I make on this site my ticket?", "No. It is a keepsake to share. Entry is by your registration on the events portal."],
	["Where do outstation participants stay?", "In the campus hostels: ₹400 a day for a non-AC room or ₹500 a day for an AC room. See the Accommodation page."],
	["Can I pay on this website?", "No. Registration and payment happen only on the official VIT-AP events portal. This site never takes payments and never asks for your university login."],
	["What is the difference between prime and non-prime events?", "Prime events are the headline competitions listed on the Sports Arena and Dance &amp; Stage pages. Non-prime events are the informal ones around them; they are listed once confirmed."],
	["How do I reach the campus?", "Fly to Vijayawada (VGA) or take the train to Vijayawada Junction (BZA), then continue by road to Amaravati. See “Getting here” on the Accommodation page."]
];
var DESKS = [
	["Sports", "Fixtures, grounds and referees for every match."],
	["Cultural", "Dance, music, drama and the stage schedule."],
	["Pro-shows", "Artists, sound, light and the nights after dark."],
	["Vasudaikam", "State contingents and the rally route."],
	["Hospitality", "Stay, food and help for outstation teams."],
	["Media & design", "Photos, films, posters and social."],
	["Tech & web", "This site, registrations and live scores."],
	["Partnerships", "Sponsors, stalls and partner activations."]
];
var TIERS = [
	[
		"Title partner",
		"One brand, named with the festival.",
		[
			"Name on the festival mark and every poster",
			"Main-stage LED wall between acts",
			"Opening and closing night mentions",
			"First pick of stall space"
		]
	],
	[
		"Associate partner",
		"Beside us across all three days.",
		[
			"Logo on stage, passes and this site",
			"Stall in the main concourse",
			"Social posts during the festival"
		]
	],
	[
		"Zone partner",
		"Own one zone: Sports Arena, Dance & Stage, or Vasudaikam.",
		[
			"The zone carries your name",
			"Branding at its venue and on its page",
			"Present the prizes in that zone"
		]
	],
	[
		"Community & media",
		"Food, gear, radio, press and campus clubs.",
		[
			"Credit on this site and in the programme",
			"A stall or a pop-up on campus",
			"Content made with our media desk"
		]
	]
];
var SPONSOR_MAIL = CONVENOR_MAIL;
var SPONSORS = [];
var OPEN_SLOTS = [
	"Title partner",
	"Associate partner",
	"Sports Arena",
	"Dance & Stage",
	"Vasudaikam",
	"Food partner",
	"Media partner"
];
var ABOUT = ["VITopia is VIT-AP University’s annual international sports and cultural festival. Every February, colleges from across the country come to Amaravati to compete, perform and celebrate on one campus.", "Three days bring tournaments on the grounds and courts, dance and music battles on the main stage, Vasudaikam with its state contingents, and pro-shows after dark."];
var CONVENOR = {
	name: "Dr. Sambhudutta Nanda",
	role: "Convenor, VITopia 2027",
	mail: CONVENOR_MAIL,
	tagline: "See you on the VIT-AP campus in February."
};
var ROOMS = [{
	name: "Non-AC room",
	price: 400,
	perks: [
		"Shared hostel room with bed and storage",
		"Common washrooms with hot water",
		"Wardens and security round the clock"
	]
}, {
	name: "AC room",
	price: 500,
	perks: [
		"Air-conditioned shared hostel room",
		"Attached or common washrooms with hot water",
		"Wardens and security round the clock"
	]
}];
var ROOMS_NOTE = "Charges are per person, per day. Rooms go first come, first served; men and women stay in separate hostels.";
var PHOTOS = [];
var TRAVEL = [
	["By air", "Fly to Vijayawada International Airport (VGA), then continue by road to Amaravati."],
	["By train", "Vijayawada Junction (BZA) is the main railway station for the region. Continue by road to the campus."],
	["By road", "VIT-AP University is in Amaravati, near Vijayawada in Andhra Pradesh, beside the AP Secretariat."],
	["Festival shuttles", "Routes and timings for 2027 are not announced yet. Ask the transport desk."]
];
var STEPS = [
	["Find your event", "Pick it on the Sports Arena or Dance &amp; Stage page."],
	["Open the portal", "Register buttons open the VIT-AP events portal, events.vitap.ac.in."],
	["Finish on the portal", "Sign in, fill in your details and pay there."]
];
var MARQUEE = null;
var DAYLIST = [
	["19", "Fri"],
	["20", "Sat"],
	["21", "Sun"]
];
var COUNT_TITLE = "Three days in February";
var BASE = {
	START,
	DATES,
	DATES_SHORT,
	DAYS,
	COUNTS,
	SHOWS,
	SHOWS_NOTE,
	SCHEDULE,
	SCHEDULE_NOTE,
	HISTORY,
	FAQ,
	CONVENOR_MAIL,
	SPONSOR_MAIL,
	ABOUT,
	CONVENOR,
	MARQUEE,
	DAYLIST,
	COUNT_TITLE,
	SPORTS,
	STAGE,
	LINKS: { ...LINKS }
};
function applyData(o = {}) {
	const v = {
		...BASE,
		...o,
		LINKS: {
			...BASE.LINKS,
			...o.LINKS
		}
	};
	START = new Date(v.START);
	DATES = v.DATES;
	DATES_SHORT = v.DATES_SHORT;
	DAYS = v.DAYS;
	COUNTS = v.COUNTS;
	SHOWS = v.SHOWS;
	SHOWS_NOTE = v.SHOWS_NOTE;
	SCHEDULE = v.SCHEDULE;
	SCHEDULE_NOTE = v.SCHEDULE_NOTE;
	HISTORY = v.HISTORY;
	FAQ = v.FAQ;
	CONVENOR_MAIL = v.CONVENOR_MAIL;
	SPONSOR_MAIL = v.SPONSOR_MAIL;
	ABOUT = v.ABOUT;
	CONVENOR = v.CONVENOR;
	MARQUEE = v.MARQUEE;
	DAYLIST = v.DAYLIST;
	COUNT_TITLE = v.COUNT_TITLE;
	SPORTS = v.SPORTS;
	STAGE = v.STAGE;
	Object.assign(LINKS, v.LINKS);
}
if (typeof document !== "undefined") {
	const el = document.getElementById("vx-data");
	if (el) try {
		applyData(JSON.parse(el.textContent));
	} catch (e) {
		console.warn("Festival data unreadable", e);
	}
}
var VIDEOS = {
	song: "HYbVF3T6aBM",
	vasudaikam: "qTE_WVVJAxc",
	dance: "tbxojmIu_8g",
	danceFrom: 20,
	stage: ""
};
// vendor/vitopia-home/src/whoIcons.js
var medal = (inside) => `<svg class="wico" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="30.5" fill="#141a45" stroke="#e9b04a" stroke-width="2.5"/><circle cx="32" cy="32" r="23.6" fill="#232a68"/><g fill="#ffd98a"><circle cx="59.2" cy="32.0" r="1.15"/><circle cx="57.9" cy="40.4" r="1.15"/><circle cx="54.0" cy="48.0" r="1.15"/><circle cx="48.0" cy="54.0" r="1.15"/><circle cx="40.4" cy="57.9" r="1.15"/><circle cx="32.0" cy="59.2" r="1.15"/><circle cx="23.6" cy="57.9" r="1.15"/><circle cx="16.0" cy="54.0" r="1.15"/><circle cx="10.0" cy="48.0" r="1.15"/><circle cx="6.1" cy="40.4" r="1.15"/><circle cx="4.8" cy="32.0" r="1.15"/><circle cx="6.1" cy="23.6" r="1.15"/><circle cx="10.0" cy="16.0" r="1.15"/><circle cx="16.0" cy="10.0" r="1.15"/><circle cx="23.6" cy="6.1" r="1.15"/><circle cx="32.0" cy="4.8" r="1.15"/><circle cx="40.4" cy="6.1" r="1.15"/><circle cx="48.0" cy="10.0" r="1.15"/><circle cx="54.0" cy="16.0" r="1.15"/><circle cx="57.9" cy="23.6" r="1.15"/></g>${inside}</svg>`;
var WHO_ICONS = {
	sports: medal("<path d=\"M12.5 41c4 5.500 11 8.500 19.500 8.500S47.500 46.500 51.500 41l-3.200 7.500C44.300 52.800 38.500 55 32 55s-12.300-2.200-16.300-6.500z\" fill=\"#35b9ae\"/><path d=\"M18 46.300l1.600-2.600M25 49.200l.9-2.900M32 50v-3M39 49.200l-.9-2.900M46 46.300l-1.600-2.600\" stroke=\"#141a45\" stroke-width=\"1.600\" stroke-linecap=\"round\"/><g class=\"wmove\"><circle cx=\"32\" cy=\"27.500\" r=\"13.500\" fill=\"#f08a2c\"/><path d=\"M32 14v27M18.500 27.500h27M22.300 18.200c5 4.800 5 13.800 0 18.600M41.700 18.200c-5 4.800-5 13.800 0 18.600\" fill=\"none\" stroke=\"#3a1608\" stroke-width=\"2\"/><path d=\"M23.500 20.500a11 11 0 0 1 6-3.800\" fill=\"none\" stroke=\"#ffd2a0\" stroke-width=\"2\" stroke-linecap=\"round\"/></g>"),
	stage: medal("<path d=\"M15 14.500l11 32h-17zM49 14.500l6 32h-17z\" fill=\"#ffd98a\" opacity=\".28\"/><path d=\"M20 53h24\" stroke=\"#35b9ae\" stroke-width=\"3.500\" stroke-linecap=\"round\"/><g class=\"wmove\"><path d=\"M32 41v11\" stroke=\"#fff3d6\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M21 29c0 7.500 4.600 12 11 12s11-4.500 11-12\" fill=\"none\" stroke=\"#fff3d6\" stroke-width=\"2.800\" stroke-linecap=\"round\"/><rect x=\"24.500\" y=\"13\" width=\"15\" height=\"24\" rx=\"7.500\" fill=\"#e2527f\"/><path d=\"M25 21h14M25 26h14M32 13.500V26\" stroke=\"#7a1f42\" stroke-width=\"1.700\"/><path d=\"M24.500 29h15v.500a7.500 7.500 0 0 1-15 0z\" fill=\"#f3b545\"/></g>"),
	vasudaikam: medal("<path d=\"M32 30v21.500\" stroke=\"#fff3d6\" stroke-width=\"2.800\" stroke-linecap=\"round\"/><g class=\"wmove\"><path d=\"M12.500 31C13.500 20.500 21.500 14 32 14s18.500 6.500 19.500 17z\" fill=\"#d8413f\"/><path d=\"M32 14c-5 3.500-7.500 9.500-7.800 17h15.600C39.500 23.500 37 17.500 32 14z\" fill=\"#f3b545\"/><path d=\"M12.500 31h39\" stroke=\"#fff3d6\" stroke-width=\"2.600\" stroke-linecap=\"round\"/><circle cx=\"32\" cy=\"12.500\" r=\"2.300\" fill=\"#ffd98a\"/><g fill=\"#35b9ae\"><circle cx=\"15\" cy=\"35.500\" r=\"2\"/><circle cx=\"20.700\" cy=\"36\" r=\"2\"/><circle cx=\"26.300\" cy=\"35.500\" r=\"2\"/><circle cx=\"37.700\" cy=\"35.500\" r=\"2\"/><circle cx=\"43.300\" cy=\"36\" r=\"2\"/><circle cx=\"49\" cy=\"35.500\" r=\"2\"/></g></g><path d=\"M23 52h18\" stroke=\"#35b9ae\" stroke-width=\"3.500\" stroke-linecap=\"round\"/>")
};
// vendor/vitopia-home/src/pass.js
var TRACKS = {
	"All access": "#83ebe0",
	Sports: "#f7b13c",
	Stage: "#87afe3",
	Vasudaikam: "#ffbe3c"
};
// vendor/vitopia-home/src/vasudaikam.js
var garland = `<svg class="garland" viewBox="-110 -110 220 220" aria-hidden="true">${Array.from({ length: 72 }, (_, i) => {
	const a = i * Math.PI / 36;
	return `<circle cx="${(103 * Math.cos(a)).toFixed(1)}" cy="${(103 * Math.sin(a)).toFixed(1)}" r="${i % 6 ? 3.6 : 5.2}" fill="${i % 6 ? i % 2 ? "#ffb43c" : "#f5873f" : "#ff4f93"}"/>`;
}).join("")}</svg>`;
var petals = `<div class="petals" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--x:${(i * 37 + 5) % 100}%;--d:${(7 + i * 13 % 6).toFixed(1)}s;--w:${(-i * 1.7).toFixed(1)}s;--s:${(.7 + i * 7 % 5 * .14).toFixed(2)};--c:${[
	"#ffb43c",
	"#ff7a3c",
	"#ff4f93"
][i % 3]}"></i>`).join("")}</div>`;
var CLOTH = {
	zari: ["#1f6f6b", "<path d=\"M0 10h60M0 14h60\" stroke=\"#e8bd55\" stroke-width=\"2\"/><path d=\"M0 40h60\" stroke=\"#17524f\" stroke-width=\"10\"/>"],
	ikat: ["#8e1f2f", "<path d=\"M30 4 54 30 30 56 6 30Z\" fill=\"none\" stroke=\"#f6ead2\" stroke-width=\"5\" stroke-dasharray=\"5 2\"/><path d=\"M30 20 40 30 30 40 20 30Z\" fill=\"#1c1b2e\"/>"],
	kasavu: ["#f5ecd6", "<path d=\"M0 8h60\" stroke=\"#c9962f\" stroke-width=\"7\"/><path d=\"M0 18h60\" stroke=\"#c9962f\" stroke-width=\"2\"/>"],
	temple: ["#5a1f6b", "<path d=\"M0 60 15 28 30 60 45 28 60 60Z\" fill=\"#e8b84a\"/><circle cx=\"15\" cy=\"14\" r=\"3\" fill=\"#e8b84a\"/><circle cx=\"45\" cy=\"14\" r=\"3\" fill=\"#e8b84a\"/>"],
	bandhani: ["#c9302c", "<g fill=\"none\" stroke=\"#fff1cf\" stroke-width=\"3\"><circle cx=\"15\" cy=\"15\" r=\"4\"/><circle cx=\"45\" cy=\"15\" r=\"4\"/><circle cx=\"30\" cy=\"30\" r=\"4\"/><circle cx=\"15\" cy=\"45\" r=\"4\"/><circle cx=\"45\" cy=\"45\" r=\"4\"/></g>"],
	leheriya: ["#f0a32c", "<path d=\"M-10 20 20-10M-10 50 50-10M-10 80 80-10M20 80 80 20M50 80 80 50\" stroke=\"#d1376b\" stroke-width=\"8\"/><path d=\"M-10 35 35-10M-10 65 65-10M5 80 80 5M35 80 80 35\" stroke=\"#1d7d74\" stroke-width=\"3\"/>"],
	phulkari: ["#a8342a", "<path d=\"M30 2 44 16 30 30 16 16ZM30 30 44 44 30 58 16 44Z\" fill=\"#f2b233\"/><path d=\"M0 16 14 30 0 44ZM60 16 46 30 60 44Z\" fill=\"#e45a8b\"/>"],
	gamosa: ["#f8f3ea", "<path d=\"M30 12v36M20 22h20M14 34h32M22 46h16\" stroke=\"#c8202c\" stroke-width=\"5\"/><path d=\"M0 2h60\" stroke=\"#c8202c\" stroke-width=\"4\"/>"]
};
var banner = ([k, weave, state], i) => `<li style="--i:${i}"><svg viewBox="0 0 120 190" aria-hidden="true"><defs><pattern id="w-${k}" width="40" height="40" patternUnits="userSpaceOnUse" viewBox="0 0 60 60"><rect width="60" height="60" fill="${CLOTH[k][0]}"/>${CLOTH[k][1]}</pattern></defs>
  <path class="cloth" d="M8 10H112V182L60 156 8 182Z" fill="url(#w-${k})"/><path class="pole" d="M0 8H120"/></svg><b>${state}</b><span>${weave}</span></li>`;
var mail = `mailto:${CULTURAL_MAIL}?subject=${encodeURIComponent("Vasudaikam 2027: our state contingent")}`;
var rallyPage = () => `
<section class="rally" id="parade" style="--n:${PARADE.length}"><div class="pin">
  <div class="steps"><div class="mode" role="group" aria-label="Festival side"><span aria-current="page">Cultural</span><a href="/sports">Sports</a></div><h2>Walk the rally</h2>
    <ol>${PARADE.map(([, t, d], i) => `<li class="${i ? "" : "on"}"><h3>${t}</h3><p>${d}</p></li>`).join("")}</ol></div>
  <div class="window" role="img" aria-label="Vasudaikam: people in the dress of their states, a dhol player, a painted jeep and a rangoli under a marigold gate">
    <img src="/art/rally.webp" srcset="/art/rally_m.webp 1000w, /art/rally.webp 1615w" sizes="(max-width: 1000px) 340px, 1615px" alt="" decoding="async" draggable="false">${petals}</div>
</div></section>

<section class="yantra" id="yantra"><div class="wrap">
  <div class="dish">${garland}<canvas id="yantra-cv" width="1100" height="1100" role="img" aria-label="A rice-flour pattern drawing itself from the settings beside it"></canvas></div>
  <div><h2>Yantra-Gen</h2>
    <p class="lede">Teams of two or three code a geometric pattern, then draw it on the courtyard floor in rice flour. Try one here first.</p>
    <form class="dials"><label>Symmetry <output></output><input type="range" name="n" min="6" max="24" value="12"></label><label>Rings <output></output><input type="range" name="r" min="2" max="5" value="4"></label><label>Twist <output></output><input type="range" name="t" min="0" max="30" value="8"></label></form>
    <div class="btns"><button type="button" class="btn" data-new>Draw a new one</button><a class="btn ghost" href="/passes">Register a team</a></div>
    <p class="note">Day 4 at 09:00, Central Lawn. ₹40,000 prize pool.</p></div>
</div></section>

<section class="states"><div class="wrap"><div class="rule"><h2>Walk with your state</h2></div>
  <ul class="weaves">${WEAVES.map(banner).join("")}</ul>
  <div class="join"><p>Contingents form up by state, in their own dress and to their own music. Write to the cultural desk to add yours.</p><a class="btn" href="${mail}">Write to the cultural desk</a></div></div></section>`;
// vendor/vitopia-home/src/booking.js
var rupees$2 = (n) => "₹" + n.toLocaleString("en-IN");
SPORTS.flatMap((g, gi) => g.rows.map(([name, open, squad, fee], i) => ({
	id: `${gi}-${i}`,
	group: g.title,
	name,
	open,
	squad,
	fee
})));
var bookingSection = () => `
<section class="wrap book" id="book" aria-labelledby="bookh"><div class="rule"><h2 id="bookh">Book sports passes</h2></div>
  <p class="lede2">Pick your events, add your details and get a booking reference. Your place is confirmed when the entry fee is paid on the VIT-AP events portal.</p>
  <form id="bookf" novalidate>
    <fieldset class="bstep"><legend><b>1</b>Who is playing</legend>
      <div class="bgrid">
        <label>Category<select name="cat" required><option value="">Choose</option><option>Men</option><option>Women</option></select></label>
        <label>You are<select name="who" required><option value="internal">A VIT-AP student</option><option value="external">From another college</option></select></label>
      </div>
    </fieldset>
    <fieldset class="bstep"><legend><b>2</b>Pick your events</legend>
      ${SPORTS.map((g, gi) => `<div class="bgroup"><h3>${g.title}</h3><div class="bev">${g.rows.map(([n, o, s, f], i) => `
        <label class="ev"><input type="checkbox" name="ev" value="${gi}-${i}"><span><b>${n}</b><i>${s} · ${o}</i></span><em>${rupees$2(f)}</em></label>`).join("")}</div></div>`).join("")}
    </fieldset>
    <fieldset class="bstep"><legend><b>3</b>Your details</legend>
      <div class="bgrid">
        <label>Captain or player name<input name="name" required maxlength="40" autocomplete="name" placeholder="Ananya Reddy"></label>
        <label>College<input name="college" required maxlength="80" autocomplete="organization" placeholder="VIT-AP University"></label>
        <label>Phone<input name="phone" required type="tel" inputmode="tel" autocomplete="tel" pattern="[0-9 +]{10,16}" placeholder="98765 43210"></label>
        <label>Email<input name="email" required type="email" autocomplete="email" placeholder="you@college.edu"></label>
        <label>Team name <small>(team events)</small><input name="team" maxlength="40" placeholder="Optional"></label>
        <label>Players coming<input name="players" type="number" inputmode="numeric" min="1" max="40" value="1"></label>
      </div>
    </fieldset>
    <div class="bsum" aria-live="polite"><p><span id="bcount">No events picked</span><b id="btotal">₹0</b></p><button class="btn" type="submit">Book passes</button></div>
    <p class="note">Entry fees are the 2026 figures until the 2027 rule book is out. Fees are per team for team events and per entry otherwise.</p>
  </form>
  <div id="bdone" class="bdone" hidden tabindex="-1"></div>
  <div id="bmine"></div>
</section>`;
// src/content/past2026.json
var past2026_default = [
	{
		"f": "7060",
		"kind": "show",
		"cap": "The main stage on the first night, 22 Feb",
		"alt": "Beams of light over the main stage and a full ground"
	},
	{
		"f": "3683",
		"kind": "vasu",
		"cap": "Vasudaikam, 21 Feb",
		"alt": "Classical dancers in a group pose in front of the Central Block"
	},
	{
		"f": "9509",
		"kind": "show",
		"cap": "First night, 22 Feb",
		"alt": "A singer at the edge of the stage facing thousands of people"
	},
	{
		"f": "5854",
		"kind": "vasu",
		"cap": "Tiger dancers at Vasudaikam, 21 Feb",
		"alt": "Three dancers painted as tigers with two drummers on the red carpet"
	},
	{
		"f": "3230",
		"kind": "show",
		"cap": "Fire and confetti on the second night, 23 Feb",
		"alt": "Flames and confetti across the whole main stage"
	},
	{
		"f": "3902",
		"kind": "vasu",
		"cap": "Vasudaikam, 21 Feb",
		"alt": "Dancers spinning in blue and yellow skirts at night"
	},
	{
		"f": "2163",
		"kind": "show",
		"cap": "Darshan Raval, 23 Feb",
		"alt": "Darshan Raval in a white suit on the main stage"
	},
	{
		"f": "6699",
		"kind": "show",
		"cap": "Third night, 24 Feb",
		"alt": "Three dancers in red and white skirts under purple light"
	},
	{
		"f": "7456",
		"kind": "show",
		"cap": "The last night, 24 Feb",
		"alt": "Fire and confetti over the crowd"
	},
	{
		"f": "3713",
		"kind": "vasu",
		"cap": "Everyone together at Vasudaikam, 21 Feb",
		"alt": "Dancers of many states together on the red carpet"
	},
	{
		"f": "0783",
		"kind": "show",
		"cap": "Second night, 23 Feb",
		"alt": "A singer and a guitarist in front of a glowing heart"
	},
	{
		"f": "9891",
		"kind": "show",
		"cap": "Phone lights on the first night, 22 Feb",
		"alt": "Thousands of phone lights in the dark ground"
	},
	{
		"f": "4796",
		"kind": "show",
		"cap": "Third night, 24 Feb",
		"alt": "Dancers in red and gold on the main stage"
	},
	{
		"f": "3568",
		"kind": "vasu",
		"cap": "Vasudaikam, 21 Feb",
		"alt": "Performers on the red carpet with the audience on both sides"
	},
	{
		"f": "1920",
		"kind": "show",
		"cap": "Second night, 23 Feb",
		"alt": "Three performers seen from behind, facing a sea of lights"
	},
	{
		"f": "7424",
		"kind": "show",
		"cap": "First night, 22 Feb",
		"alt": "The VITopia 2026 logo on the screens behind a singer"
	},
	{
		"f": "3737",
		"kind": "vasu",
		"cap": "Vasudaikam, 21 Feb",
		"alt": "Dancers in long embroidered skirts and veils"
	},
	{
		"f": "2833",
		"kind": "show",
		"cap": "Second night, 23 Feb",
		"alt": "A singer in white with dancers in red on both sides"
	},
	{
		"f": "8434",
		"kind": "show",
		"cap": "Hesham Abdul Wahab, 22 Feb",
		"alt": "Hesham Abdul Wahab under blue beams of light"
	},
	{
		"f": "6683",
		"kind": "show",
		"cap": "Fireworks on the first night, 22 Feb",
		"alt": "Fireworks above the main stage"
	},
	{
		"f": "4144",
		"kind": "show",
		"cap": "Third night, 24 Feb",
		"alt": "Three singers in violet light"
	},
	{
		"f": "4737",
		"kind": "vasu",
		"cap": "Vasudaikam, 21 Feb",
		"alt": "Dancers in bright kurtas with their arms in the air"
	},
	{
		"f": "6856",
		"kind": "show",
		"cap": "First night, 22 Feb",
		"alt": "A band on the main stage under red and white lights"
	},
	{
		"f": "5255",
		"kind": "show",
		"cap": "Third night, 24 Feb",
		"alt": "Two dancers in silhouette against yellow light"
	},
	{
		"f": "3703",
		"kind": "vasu",
		"cap": "Vasudaikam, 21 Feb",
		"alt": "A line of dancers in green sarees between two drummers"
	},
	{
		"f": "3509",
		"kind": "show",
		"cap": "Second night, 23 Feb",
		"alt": "Five musicians seated with guitars in falling confetti"
	},
	{
		"f": "4651",
		"kind": "show",
		"cap": "Third night, 24 Feb",
		"alt": "A band seen from behind, facing the crowd"
	},
	{
		"f": "6314",
		"kind": "open",
		"cap": "The walk to the inauguration, 22 Feb",
		"alt": "Horn players leading the walk past the Central Block"
	},
	{
		"f": "7043",
		"kind": "show",
		"cap": "Third night, 24 Feb",
		"alt": "Dancers in front of bright white lights"
	},
	{
		"f": "8596",
		"kind": "show",
		"cap": "First night, 22 Feb",
		"alt": "A singer in yellow beams in front of a red screen"
	},
	{
		"f": "3787",
		"kind": "vasu",
		"cap": "Vasudaikam, 21 Feb",
		"alt": "A harvest scene played on the red carpet"
	},
	{
		"f": "2440",
		"kind": "show",
		"cap": "Second night, 23 Feb",
		"alt": "White smoke columns around the main stage"
	},
	{
		"f": "5940",
		"kind": "show",
		"cap": "Third night, 24 Feb",
		"alt": "A dancer in a mirrored skirt with a troupe in red"
	},
	{
		"f": "9348",
		"kind": "show",
		"cap": "First night, 22 Feb",
		"alt": "A singer in front of red and orange smoke"
	},
	{
		"f": "4493",
		"kind": "vasu",
		"cap": "Vasudaikam, 21 Feb",
		"alt": "Dancers in white and red silk"
	},
	{
		"f": "1313",
		"kind": "show",
		"cap": "Second night, 23 Feb",
		"alt": "A band in pastel suits in front of a wall of fire"
	},
	{
		"f": "7087",
		"kind": "show",
		"cap": "Third night, 24 Feb",
		"alt": "A dance troupe under pink smoke"
	},
	{
		"f": "6394",
		"kind": "open",
		"cap": "The inaugural ceremony, 22 Feb",
		"alt": "A speaker at the VIT-AP podium at the VITopia 2026 inaugural ceremony"
	},
	{
		"f": "0726",
		"kind": "show",
		"cap": "Second night, 23 Feb",
		"alt": "The crowd in front of the stage and a red heart of lights"
	},
	{
		"f": "4781",
		"kind": "show",
		"cap": "Third night, 24 Feb",
		"alt": "Dancers in gold with their arms raised"
	},
	{
		"f": "2229",
		"kind": "show",
		"cap": "Second night, 23 Feb",
		"alt": "Two singers between dancers in silhouette"
	},
	{
		"f": "7721",
		"kind": "show",
		"cap": "First night, 22 Feb",
		"alt": "A singer and a violinist in blue beams"
	},
	{
		"f": "1434",
		"kind": "show",
		"cap": "Second night, 23 Feb",
		"alt": "A singer in white with open arms"
	},
	{
		"f": "5356",
		"kind": "show",
		"cap": "Third night, 24 Feb",
		"alt": "Two dancers in the same high kick"
	},
	{
		"f": "9241",
		"kind": "show",
		"cap": "First night, 22 Feb",
		"alt": "A singer in blue light with palm trees on the screens"
	},
	{
		"f": "6608",
		"kind": "show",
		"cap": "Third night, 24 Feb",
		"alt": "A dancer in red and white in front of a blue screen"
	},
	{
		"f": "1208",
		"kind": "show",
		"cap": "Second night, 23 Feb",
		"alt": "A band on stage taking a picture with the crowd"
	},
	{
		"f": "5272",
		"kind": "show",
		"cap": "Third night, 24 Feb",
		"alt": "Two dancers in red against yellow light"
	}
];
// vendor/vitopia-home/src/showcase.js
var FIGS = {
	voice: "<circle cx=\"50\" cy=\"22\" r=\"13\"/><path d=\"M50 40v52M50 92l-12 56M50 92l14 56M50 50l18 10-6-22M50 50 28 32 22 10\"/><path d=\"M60 36l8-6\" stroke-width=\"9\"/>",
	band: "<circle cx=\"50\" cy=\"22\" r=\"13\"/><path d=\"M50 40v50M50 90l-20 58M50 90l20 58M50 52l-10 30M50 52l32 6\"/><ellipse cx=\"50\" cy=\"84\" rx=\"17\" ry=\"12\" transform=\"rotate(-28 50 84)\"/><path d=\"M62 76l28-30\" stroke-width=\"7\"/>",
	dance: "<circle cx=\"50\" cy=\"22\" r=\"13\"/><path d=\"M50 40v44M50 84l-24 20-2 44M50 84l24 20 2 44M50 50 24 42l-2-28M50 50l26-8 2-28\"/>",
	mic: "<circle cx=\"46\" cy=\"22\" r=\"13\"/><path d=\"M46 40v52M46 92l-8 56M46 92l12 56M46 52l22 6M46 52 30 72l12 12M76 150V52\" /><path d=\"M72 46h8\" stroke-width=\"10\"/><path d=\"M64 150h24\" stroke-width=\"7\"/>",
	glam: "<circle cx=\"50\" cy=\"22\" r=\"13\"/><path d=\"M50 40v52M50 92l-6 56M50 92l12 28-10 28M50 50 30 68l16 14M50 50l20-10-4-22\"/>",
	natak: "<circle cx=\"50\" cy=\"22\" r=\"13\"/><path d=\"M50 40v52M50 92l-20 56M50 92l20 54M50 50l20-22 2-20M50 50 18 58\"/>"
};
var fig = (k, cls = "") => `<svg class="fig ${cls}" viewBox="0 0 100 160" aria-hidden="true"><g fill="currentColor" stroke="currentColor" stroke-width="13" stroke-linecap="round" stroke-linejoin="round">${FIGS[k].replace(/<(path|ellipse)/g, "<$1 fill=\"none\"")}</g></svg>`;
var ring = (cls = "") => {
	const n = 40;
	return `<svg class="halo ${cls}" viewBox="-200 -200 400 400" aria-hidden="true"><g class="sp">${Array.from({ length: n }, (_, i) => `<path d="M-7 -170 0 -196 7 -170Z" transform="rotate(${(i * 360 / n).toFixed(1)})"/>`).join("")}</g><circle r="160" fill="none" class="band" stroke-width="22"/><g class="st">${Array.from({ length: 24 }, (_, i) => `<circle cx="0" cy="-152" r="3.4" transform="rotate(${i * 15})"/>`).join("")}</g></svg>`;
};
var nightsOf = (h) => h.nights.map(([d, acts]) => `<div><h4>${d}</h4><ul>${acts.map(([n, r, top]) => `<li${top ? " class=\"top\"" : ""}><b>${n}</b>${r ? `<span>${r}</span>` : ""}</li>`).join("")}</ul></div>`).join("");
var short = (h) => h.top.split(/\r?\n/).filter(Boolean).slice(0, 2).join(", ");
var WALLS = { 2026: {
	films: [
		[
			"dance",
			VIDEOS.dance,
			"Aftermovie",
			3
		],
		[
			"vasudaikam",
			VIDEOS.vasudaikam,
			"Vasudaikam, the state rally",
			2
		],
		[
			"song",
			VIDEOS.song,
			"Welcome to VITopia",
			1
		]
	],
	stills: past2026_default.map((p) => ({
		src: `/art/past26/${p.f}_s.webp`,
		big: `/art/past26/${p.f}.webp`,
		alt: `${p.alt}. ${p.cap} 2026`
	}))
} };
var shotsOf = (year) => {
	const pics = HISTORY.find((h) => h.year === String(year))?.photos ?? [];
	return pics.length > 5 ? pics : [...pics, ...WALLS[year]?.stills ?? []];
};
var shot = (p, year, i) => `<img src="${p.src}" alt=""${p.still ? " class=\"still\"" : ""} loading="lazy" decoding="async"><span class="sr">Open photo ${i + 1}: ${p.alt || `VITopia ${year}`}</span>`;
var picsOf = (h) => {
	const films = WALLS[h.year]?.films ?? [], pics = shotsOf(h.year), n = Math.min(films.length ? 4 : 8, pics.length);
	if (!films.length && !n) return "";
	return `<div class="wall" data-wall="${h.year}" data-side="${n}">${films.length ? `<div class="wscreen"><button type="button" class="wfilm" data-film="${films[0][0]}" aria-label="Play ${films[0][2]}"><img data-of="${films[0][0]}" src="https://i.ytimg.com/vi/${films[0][1]}/maxres${films[0][3]}.jpg" alt="" loading="lazy" width="1280" height="720"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8Z"/></svg><b>${films[0][2]}</b></span></button></div>` : ""}
    ${pics.slice(0, n).map((p, i) => `<button type="button" class="wpic" data-shot="${i}">${shot(p, h.year, i)}</button>`).join("")}
    <div class="wbar">${films.length > 1 ? `<div class="wpick" role="group" aria-label="Films">${films.map((f, i) => `<button type="button" data-pick="${i}" aria-pressed="${!i}">${f[2]}</button>`).join("")}</div>` : ""}${n ? `<button type="button" class="btn" data-shot="0" data-all>Open the gallery</button>${pics.length > n ? "<button type=\"button\" class=\"whold\" aria-pressed=\"false\">Pause photos</button>" : ""}` : ""}</div></div>`;
};
var editions = (id = "ed") => `<div class="eds" data-eds>
  <div class="discs" role="tablist" aria-label="Past editions">${HISTORY.map((h, i) => `<button type="button" role="tab" id="${id}t${i}" aria-controls="${id}p" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-ed="${i}" style="--i:${i}"><b>${h.year}</b><span>${short(h)}</span></button>`).join("")}</div>
  <div class="edp" id="${id}p" role="tabpanel" aria-labelledby="${id}t0">${edPanel(0)}</div></div>`;
var edPanel = (i) => {
	const h = HISTORY[i];
	return `<div class="edtop"><div class="edsay"><h3>VITopia ${h.year}</h3><p>${h.text}</p><p class="edgo">${h.page ? `<a class="edlink" href="${h.page}">More from ${h.year}</a>` : ""}${h.href ? `<a class="edlink" href="${h.href}" target="_blank" rel="noopener">The ${h.year} festival site</a>` : ""}</p></div><div class="nights">${nightsOf(h)}</div></div>${picsOf(h)}`;
};
var guest = () => `<section class="guest" id="guest" aria-labelledby="guesth" style="--n:${GUESSES.length}">
  <div class="gpin">${ring("g1")}${ring("g2")}
    <div class="beams" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="arch" aria-hidden="true"><div class="glow"></div>${GUESSES.map(([k], i) => fig(k, "gf").replace("class=\"fig gf\"", `class="fig gf" data-g="${i}"`)).join("")}<i class="a2"></i><i class="a3"></i></div>
    <ol class="gq">${GUESSES.map(([, q], i) => `<li data-g="${i}">${q}</li>`).join("")}</ol>
    <div class="gend"><p class="kick">${SHOWS.length} pro-show nights · ${DATES}</p><h2 id="guesth">Who is the guest?</h2><p>The names will be revealed here.</p>
      <div class="btns"><a class="btn" href="#legacy">See who played before</a><a class="btn ghost" href="/stage#nights">The pro-show nights</a></div></div>
  </div></section>`;
var TRACK = `<svg class="ground" viewBox="0 0 1000 130" preserveAspectRatio="none" aria-hidden="true"><path class="gfill" d="M0 40Q500 -40 1000 40V130Q500 50 0 130Z"/>${[
	18,
	36,
	54,
	72
].map((y) => `<path d="M0 ${y + 40}Q500 ${y - 40} 1000 ${y + 40}"/>`).join("")}</svg>`;
var BOARDS = `<svg class="ground" viewBox="0 0 1000 130" preserveAspectRatio="none" aria-hidden="true"><path class="gfill" d="M0 0Q500 80 1000 0V90Q500 170 0 90Z"/><path class="grim" d="M0 90Q500 170 1000 90V104Q500 184 0 104Z"/></svg>`;
var scene = (kind, title, list, root, buttons) => `<div class="scn ${kind}" data-rise><h2>${title}</h2><ul style="--n:${list.length}">${kind === "on-track" ? TRACK : BOARDS}${list.map((g, i) => `<li${g.cat ? ` data-cat="${g.cat}"` : ""} style="--k:${((i + .5) / list.length * 2 - 1).toFixed(3)};--i:${i}"><a href="${g.href ?? root}"><span class="gfig">${g.pose ?? fig(g.fig ?? "natak")}</span><b>${g.title}</b><i>${g.n ?? g.rows.length} ${(g.n ?? g.rows.length) === 1 ? "event" : "events"}</i><small>${g.names ?? g.rows.slice(0, 3).map((r) => r[0]).join(", ")}</small></a></li>`).join("")}</ul><p>${buttons}</p></div>`;
var glance = () => `<section class="glance" id="glance">${ring("gl1")}
  <div class="wrap scenes">${scene("on-track", "Sports", SPORTS, "/sports", "<a class=\"btn\" href=\"/sports\">All sports</a>")}${scene("on-stage", "Culturals", STAGE, "/stage", "<a class=\"btn\" href=\"/stage\">Prime</a><a class=\"btn ghost\" href=\"/non-prime\">Non-prime</a>")}</div></section>`;
// vendor/vitopia-home/src/zones.js
var Z$1 = ZONES;
var ART = [2576, 1061];
var crop = ([x, y, w], ratio = 4 / 3) => {
	const h = w / ratio, px = Math.min(1, Math.max(0, (x - w / 2) / (ART[0] - w))), py = Math.min(1, Math.max(0, (y - h / 2) / (ART[1] - h)));
	return `aspect-ratio:${ratio};background-size:${(ART[0] / w * 100).toFixed(1)}% auto;background-position:${(px * 100).toFixed(2)}% ${(py * 100).toFixed(2)}%`;
};
var rupees$1 = (n) => "₹" + n.toLocaleString("en-IN");
var slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
var head$1 = (t) => `<div class="rule"><h2>${t}</h2></div>`;
var hero$1 = (h, p, btns = "") => `<section class="hero zhero"><div class="htext"><h1>${h}</h1><p>${p}</p>${btns ? `<div class="btns">${btns}</div>` : ""}</div></section>`;
var out$1 = (href, label, cls = "") => `<a class="btn ${cls}" href="${href}" target="_blank" rel="noopener">${label}</a>`;
var ICONS = {
	"Team sports": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 3v18M3 12h18M5.6 5.6c3.5 3.2 9.3 3.2 12.8 0M5.6 18.4c3.5-3.2 9.3-3.2 12.8 0\"/>",
	"Racquet and board": "<ellipse cx=\"10\" cy=\"9\" rx=\"6\" ry=\"7\" transform=\"rotate(-35 10 9)\"/><path d=\"m14 13 7 7M6 6l8 6M7 12l6-7\"/><circle cx=\"19\" cy=\"5\" r=\"1.6\"/>",
	"Track and field": "<circle cx=\"12\" cy=\"13\" r=\"8\"/><path d=\"M12 9v4l3 2M10 2h4M12 2v3\"/>",
	Strength: "<path d=\"M2 12h20M5 8v8M8 6v12M16 6v12M19 8v8\"/>"
};
var icon = (e) => e.side === "sports" ? `<svg class="xi" viewBox="0 0 24 24" aria-hidden="true">${ICONS[e.cat]}</svg>` : fig(e.fig, "xi");
var ACC = {
	sports: Z$1.sports.accent,
	culturals: Z$1.stage.accent
};
var ALL = [...SPORTS.flatMap((g) => g.rows.map(([name, open, squad, fee, dates]) => ({
	id: "s-" + slug(name),
	side: "sports",
	cat: g.title,
	name,
	open,
	squad,
	fee,
	dates,
	entry: /players|Pair|Relay/.test(squad) ? "Team" : "Solo"
}))), ...STAGE.flatMap((g) => g.rows.map(([name, entry, dates]) => ({
	id: "c-" + slug(name),
	side: "culturals",
	cat: g.title,
	fig: g.fig,
	name,
	open: "Everyone",
	squad: entry,
	fee: null,
	dates,
	entry: /Solo or/.test(entry) ? "Both" : /Group/.test(entry) ? "Team" : "Solo"
})))];
var CATS = (side) => [...new Set(ALL.filter((e) => side === "all" || e.side === side).map((e) => e.cat))];
var card$1 = (e, i = 0) => `<li class="xcard" data-id="${e.id}" data-side="${e.side}" data-cat="${e.cat}" data-open="${e.open}" data-entry="${e.entry}" data-name="${e.name.toLowerCase()} ${e.cat.toLowerCase()}" style="--ac:${ACC[e.side]};--i:${i % 12}">
  <span class="xic">${icon(e)}</span>
  <div class="xt"><small>${e.cat}</small><h3>${e.name}</h3><p>${e.open === "Everyone" ? "Open to all" : e.open} · ${e.squad}</p></div>
  <dl>${e.fee ? `<div><dt>Fee (2026)</dt><dd>${rupees$1(e.fee)}</dd></div>` : ""}<div><dt>Dates (2026)</dt><dd>${e.dates}</dd></div></dl>
  <div class="xact"><button type="button" class="xsave" data-save="${e.id}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z"/></svg><span>Save</span></button>
  <a class="xreg" href="${LINKS.internal}" target="_blank" rel="noopener" aria-label="Register for ${e.name}">Register <b aria-hidden="true">↗</b></a></div></li>`;
var seg = (label, key, opts) => `<div class="xseg" role="group" aria-label="${label}">${opts.map(([v, t], i) => `<button type="button" data-${key}="${v}" aria-pressed="${!i}">${t}</button>`).join("")}</div>`;
var explorer = (side = "all", title = "Find your event") => `<section class="wrap explorer" id="explore" data-explore="${side}">${head$1(title)}
  <div class="xbar"><label class="xsearch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input type="search" placeholder="Search events" aria-label="Search events" autocomplete="off"></label>
    ${seg("Division", "div", [
	["", "Everyone"],
	["Men", "Men"],
	["Women", "Women"]
])}${seg("Entry", "entry", [
	["", "Solo and team"],
	["Solo", "Solo"],
	["Team", "Team"]
])}</div>
  <div class="xchips" role="group" aria-label="Category"><button type="button" data-cat="" aria-pressed="true">All</button>${CATS(side).map((c) => `<button type="button" data-cat="${c}" aria-pressed="false">${c}</button>`).join("")}</div>
  <p class="xcount" aria-live="polite"><b>${ALL.filter((e) => side === "all" || e.side === side).length}</b> events</p>
  <ul class="xgrid">${ALL.filter((e) => side === "all" || e.side === side).map(card$1).join("")}</ul>
  <p class="xnone" hidden>No events match. <button type="button" data-clear>Clear the filters</button></p>
  <p class="note">Fees, squads and dates are the 2026 figures until the 2027 rule book is out. Registration and payment happen only on the VIT-AP events portal. <a href="/itinerary">My itinerary</a></p></section>`;
var SB = [
	[
		COUNTS.sports[0],
		COUNTS.sports[1],
		"Events"
	],
	[
		SPORTS.length,
		"",
		"Groups"
	],
	[
		DAYS,
		"",
		"Days"
	],
	[
		400,
		"",
		"From ₹"
	]
];
var sportsTop = () => `<section class="arena"><div class="lanes" aria-hidden="true">${"<i></i>".repeat(6)}</div>
  <div class="wrap"><div class="sb" role="group" aria-label="Sports Arena in numbers"><div class="lamps" aria-hidden="true">${"<i></i>".repeat(10)}</div>
    <div class="cells">${SB.map(([n, p, t]) => `<div><b data-led="${n}" data-plus="${p}">${t === "From ₹" ? "₹" : ""}${n}${p}</b><span>${t === "From ₹" ? "Entry from" : t}</span></div>`).join("")}</div>
    <p class="ticker" aria-hidden="true"><span>${[
	"Cricket",
	"Football",
	"Basketball",
	"Volleyball",
	"Kabaddi",
	"Kho-Kho",
	"Throwball",
	"Badminton",
	"Table Tennis",
	"Lawn Tennis",
	"Chess",
	"Athletics",
	"Power Lifting"
].map((s) => `${s} ◆ `).join("").repeat(2)}</span></p></div></div></section>
<section class="wrap games">${head$1("Pick your game")}<ul class="gcards">${SPORTS.map((g, i) => `<li style="--i:${i}" data-rise><a href="#explore" data-pick="${g.title}"><span class="gart" style="${crop(g.art, 4 / 3)}"></span><span class="gtx"><small>${String(i + 1).padStart(2, "0")} · ${g.rows.length} events</small><b>${g.title}</b><i>${g.rows.slice(0, 3).map((r) => r[0]).join(" · ")}${g.rows.length > 3 ? " …" : ""}</i></span><svg class="gic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[g.title]}</svg></a></li>`).join("")}</ul></section>`;
var stages = () => `<section class="stages" id="categories" style="--n:${STAGE.length}" aria-label="Cultural categories"><div class="spin">
  <div class="strack">${STAGE.map((g, i) => `<article class="sp" style="--i:${i}">
    <div class="svis"><div class="sart" style="${crop(g.art, 4 / 3)}"></div><div class="sbeam" aria-hidden="true"><i></i><i></i></div><div class="sarch" aria-hidden="true">${fig(g.fig)}</div><div class="sfloor" aria-hidden="true"></div></div>
    <div class="stx"><small>${String(i + 1).padStart(2, "0")} / ${String(STAGE.length).padStart(2, "0")} · ${g.note}</small><h2>${g.title}</h2><p class="sbl">${g.blurb}</p>
      <ul>${g.rows.map(([n, e, d]) => `<li><b>${n}</b><span>${e}</span><i>${d}</i></li>`).join("")}</ul>
      <div class="btns"><a class="btn" href="${LINKS.internal}" target="_blank" rel="noopener">Register</a><a class="btn ghost" href="/events">All events</a></div></div></article>`).join("")}</div>
  <div class="sdots" aria-hidden="true">${STAGE.map((g, i) => `<i data-dot="${i}"><span>${g.title}</span></i>`).join("")}</div></div></section>
<p class="wrap note">Categories and dates are from the 2026 edition (culturals ran from 17 February). 2027 slots are still to be published.</p>`;
var vasuMore = () => `<section class="wrap vjoin">${head$1("Bring your state")}
  <ol class="vsteps">${[
	["Gather your contingent", "Students from one state or region form a team: walkers, drummers, dancers and a float crew."],
	["Write to the cultural desk", `Send your state, team size and what you will bring to <a href="mailto:${CULTURAL_MAIL}">${CULTURAL_MAIL}</a>.`],
	["Dress, drum and walk", "On rally morning your contingent takes its place on the main avenue in its own weave and music."]
].map(([t, x], i) => `<li data-rise style="--i:${i}"><em>${i + 1}</em><b>${t}</b><span>${x}</span></li>`).join("")}</ol>
  <div class="vfacts">${[
	["Day 2", "Sat 20 Feb, 09:00 (provisional)"],
	["Main avenue", "From the gate to the Central Block"],
	["Every state", "One contingent each, all welcome"]
].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join("")}</div></section>`;
var events = () => hero$1("All events", `${ALL.length} prime events across sports and culturals. Search, filter and save the ones you want to play.`, "<a class=\"btn\" href=\"#explore\">Browse events</a><a class=\"btn ghost\" href=\"/itinerary\">My itinerary</a>") + explorer("all") + `<section class="wrap nonprime">${head$1("Non-prime events")}<div class="soonbox"><b>Not announced yet</b><p>Prime events are the headline competitions above. Non-prime events are the informal ones around them; they will be listed here once confirmed.</p></div></section>`;
var itinerary = () => hero$1("My itinerary", "The events you saved on this device. Register for each one on the VIT-AP events portal.", "<a class=\"btn\" href=\"/events\">Add events</a>") + `<section class="wrap itin" id="itin"><ul class="xgrid" id="itlist"></ul>
    <div class="soonbox" id="itempty" hidden><b>Nothing saved yet</b><p>Tap the star on any event to keep it here.</p><a class="btn" href="/events">Browse events</a></div>
    <div class="btns" id="itact" hidden><button type="button" class="btn" data-itmail>Email this list to me</button><button type="button" class="btn ghost" data-itclear>Clear all</button></div></section>`;
var SCHED_2026 = [
	[
		"11–17 Feb 2026",
		"Sports",
		"Cricket from 11 Feb; most team and racquet events on 12–13 Feb, kabaddi and throwball on 14–15 Feb, athletics and power lifting on 15 Feb."
	],
	[
		"From 17 Feb 2026",
		"Cultural battles",
		"V-Step Up, V-Rhythm, V-Glam, V-Stand-Up and V-Nukkad Natak, with finals up to 24 Feb."
	],
	[
		"22–24 Feb 2026",
		"Pro-show nights",
		"Three nights on the main stage: ten acts, from Mohana Bhogaraju to Darshan Raval and Pineapple Express."
	]
];
var schedule = () => hero$1("Schedule", `${DATES}. All times are in Indian Standard Time.`, "<a class=\"btn\" href=\"#days\">See the days</a><a class=\"btn ghost\" href=\"/events\">All events</a>") + `<section class="wrap" id="days">${head$1("Three days on campus")}
  <div class="tabs" role="tablist" aria-label="Festival day">${SCHEDULE.map((d, i) => `<button role="tab" id="t${i}" aria-controls="slots" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-day="${i}">${d.day}<i>${d.date}</i></button>`).join("")}</div>
  <div id="slots" role="tabpanel" aria-labelledby="t0"></div><p class="note">${SCHEDULE_NOTE}</p></section>
  <section class="wrap">${head$1("How 2026 ran")}<ol class="tline">${SCHED_2026.map(([d, t, x], i) => `<li data-rise style="--i:${i}"><time>${d}</time><b>${t}</b><span>${x}</span></li>`).join("")}</ol></section>`;
var lineup = (h) => `<div class="lyear" data-rise><h2 class="ly">VITopia ${h.year}</h2><p class="lsub">${h.text}</p>
  ${h.nights.map(([d, acts]) => `<h3 class="lday">✦ ${d}</h3><ul class="lnames">${acts.map(([n, r], k) => `<li class="${k ? "" : "top"}"><b>${n}</b><span>${r}</span></li>`).join("")}</ul>`).join("")}
  <a class="lsite" href="${h.href}" target="_blank" rel="noopener">Visit the ${h.year} festival site ↗</a></div>`;
var artists = () => hero$1("Artists", "VITopia 2027 line-up: coming soon. Until then, here is who played before.", "<a class=\"btn\" href=\"#past\">Past line-ups</a><a class=\"btn ghost\" href=\"/stage#nights\">The pro-show nights</a>") + `<section class="wrap lineups2"><div class="lyear soon2"><h2 class="ly">VITopia 2027</h2><p class="lbig">Line-up coming soon</p><p class="lsub">Artists will be announced here. ${SHOWS.length} pro-show nights, ${DATES}.</p></div>
  <div id="past">${HISTORY.map(lineup).join("")}</div></section>`;
var editionsPage = () => hero$1("Previous editions", "Four festivals, from P. V. Sindhu at the sports meet to three nights with Darshan Raval.", "<a class=\"btn\" href=\"#years\">The years</a><a class=\"btn ghost\" href=\"/artists\">All artists</a>") + `<section class="wrap" id="years">${head$1("The years")}${editions("ped")}</section>
  <section class="wrap"><ol class="tline big">${HISTORY.map((h, i) => `<li data-rise style="--i:${i}"><time>${h.year}</time><b>VITopia ${h.year}</b><span>${h.text}</span><a href="${h.href}" target="_blank" rel="noopener">Visit the ${h.year} site ↗</a></li>`).join("")}</ol></section>`;
var faqs = () => hero$1("FAQs", "Answers to what people ask before they come.", "<a class=\"btn\" href=\"/contact\">Ask us something else</a>") + `<section class="wrap faq fgroups">${[
	["General", [0, 1]],
	["Registration", [
		2,
		3,
		5
	]],
	["Events", [6]],
	["Stay and travel", [4, 7]]
].map(([g, ix]) => `<h2>${g}</h2><div>${ix.filter((i) => FAQ[i]).map((i) => `<details><summary><i>${String(i + 1).padStart(2, "0")}</i>${FAQ[i][0]}</summary><p>${FAQ[i][1]}</p></details>`).join("")}</div>`).join("")}
  <p class="note">Still stuck? <a href="/contact">Write to the right desk</a> or mail <a href="mailto:${CONVENOR_MAIL}">${CONVENOR_MAIL}</a>.</p></section>`;
var about = () => hero$1("About VITopia", "The annual festival of VIT-AP University, with sports, cultural battles and pro-shows on one campus.", "<a class=\"btn\" href=\"/events\">See the events</a><a class=\"btn ghost\" href=\"/editions\">Previous editions</a>") + `<section class="wrap abt"><div>${head$1("What is VITopia?")}${ABOUT.map((p) => `<p>${p}</p>`).join("")}
    <div class="pn"><div><b>Prime events</b><span>The headline competitions: ${COUNTS.sports[0]}${COUNTS.sports[1]} sports events and ${COUNTS.stage[0]} stage events.</span></div><div><b>Non-prime events</b><span>The informal ones around them, listed once confirmed.</span></div></div></div></section>
  <section class="wrap">${head$1("VIT-AP University")}<div class="abt2"><p>${UNI.about}</p><p>VIT-AP was established in 2017 in Amaravati, near Vijayawada in Andhra Pradesh. Its students run VITopia with faculty coordinators from across the schools.</p><div class="btns">${out$1(UNI.site, "Visit the university website")}<a class="btn ghost" href="/campus">Walk the campus in 3D</a></div></div></section>
  <section class="wrap">${head$1("Previous editions")}${editions("aed")}</section>`;
var travel = () => hero$1("Getting here", "VIT-AP University is in Amaravati, near Vijayawada in Andhra Pradesh.", `${out$1(LINKS.map, "Open in Google Maps")}<a class="btn ghost" href="/accommodation">Where to stay</a>`) + `<section class="wrap">${head$1("Ways in")}<ul class="ways">${TRAVEL.map(([t, x], i) => `<li data-rise style="--i:${i}"><svg viewBox="0 0 24 24" aria-hidden="true">${[
	"<path d=\"M2 16 22 8l-2-2-6 2-6-4-2 1 4 4-5 2-2-1-1 1 3 3Z\"/>",
	"<rect x=\"5\" y=\"3\" width=\"14\" height=\"14\" rx=\"3\"/><path d=\"M5 11h14M8 21l2-4M16 21l-2-4\"/><circle cx=\"9\" cy=\"14\" r=\"1\"/><circle cx=\"15\" cy=\"14\" r=\"1\"/>",
	"<path d=\"M5 17h14l-1.5-6h-11ZM7 11l2-5h6l2 5\"/><circle cx=\"8\" cy=\"18\" r=\"2\"/><circle cx=\"16\" cy=\"18\" r=\"2\"/>",
	"<rect x=\"3\" y=\"5\" width=\"18\" height=\"12\" rx=\"2\"/><path d=\"M3 11h18M7 17v2M17 17v2\"/>"
][i]}</svg><b>${t}</b><span>${x}</span></li>`).join("")}</ul>
  <p class="note">Transport desk: ${(PEOPLE.find((g) => g.group === "Stay and travel").list.find((p) => /Transport/.test(p[1])) || []).slice(0, 1).join("")} · <a href="mailto:${(PEOPLE.find((g) => g.group === "Stay and travel").list.find((p) => /Transport/.test(p[1])) || [])[2]}">${(PEOPLE.find((g) => g.group === "Stay and travel").list.find((p) => /Transport/.test(p[1])) || [])[2]}</a></p></section>`;
var gallery = () => hero$1("Gallery", "Photos from VITopia, shared by the media desk.") + `<section class="wrap">${PHOTOS.length ? `<ul class="photos">${PHOTOS.map((p) => `<li data-rise><img src="${p.src}" alt="${p.alt}" loading="lazy"></li>`).join("")}</ul>` : "<div class=\"soonbox\"><b>Coming soon</b><p>Photos from VITopia will appear here once the media desk shares them.</p></div>"}</section>`;
var NEWPAGES = {
	events,
	itinerary,
	schedule,
	artists,
	editions: editionsPage,
	faqs,
	about,
	travel,
	gallery
};
if (typeof document !== "undefined") {
	const sky = document.querySelector(".sky");
	if (sky) sky.innerHTML = ring("k1") + ring("k2") + ring("k3");
}
// vendor/vitopia-home/src/pages.js
var STOPS = {
	overview: "Whole campus",
	stage: "Main stage",
	crowd: "In the crowd",
	parade: "The parade",
	gate: "Main gate",
	central: "Central Block",
	entrance: "CB entrance",
	academic: "Academic blocks",
	hostels: "Men's hostels",
	ladies: "Ladies' hostels",
	sports: "Sports grounds",
	food: "Food Street"
};
var Z = ZONES;
var FEST = () => [
	[
		DAYS,
		"days",
		DATES,
		"/schedule"
	],
	[
		COUNTS.sports[0],
		"sports events",
		"team and solo",
		"/sports",
		COUNTS.sports[1]
	],
	[
		COUNTS.stage[0],
		"stage events",
		"dance, music and more",
		"/stage",
		COUNTS.stage[1]
	],
	[
		SHOWS.length,
		"pro-show nights",
		"artists revealing soon",
		"/pro-shows"
	],
	[
		3,
		"zones",
		"Sports Arena, Dance &amp; Stage, Vasudaikam",
		"#zones"
	]
].filter((f) => f[0] > 0);
var EVENTS = () => MARQUEE ?? [...new Set([...SPORTS, ...STAGE].flatMap((g) => g.rows.map((r) => r[0])).concat(["Vasudaikam", "Pro-shows"]))];
var rupees = (n) => "₹" + n.toLocaleString("en-IN");
var keep = (s) => String(s).replace(/(<[^>]*>)|([^\s<>\u2013-]+(?:[\u2013-][^\s<>\u2013-]+)+)/g, (m, tag, w) => tag || w.length > 23 || /@|\/\//.test(w) ? m : `<span class="nw">${w}</span>`);
var head = (t) => `<div class="rule"><h2>${t}</h2></div>`;
var zoneCards = (not) => Object.entries(Z).filter(([k, z]) => z.path && k !== not).map(([k, z]) => `
  <a class="zcard" href="${z.path}" data-zone="${k}" style="--ac:${z.accent}"><img src="/art/card${[
	"sports",
	"stage",
	"vasudaikam"
].indexOf(k)}.webp" alt="" width="1040" height="455" loading="lazy">
    <span><b>${z.card}</b><i>${z.sub}</i></span></a>`).join("");
var zoneBig = () => [
	[
		"sports",
		COUNTS.sports[0],
		"sports events",
		"See all sports"
	],
	[
		"stage",
		COUNTS.stage[0],
		"stage events",
		"See the culturals"
	],
	[
		"vasudaikam",
		0,
		"",
		"See the culturals"
	]
].map(([k, n, what, go]) => {
	const z = Z[k];
	return `
  <a class="zbig" href="${z.path}" data-zone="${k}" style="--ac:${z.accent}"><img src="/art/card${[
		"sports",
		"stage",
		"vasudaikam"
	].indexOf(k)}.webp" alt="" width="1040" height="455" loading="lazy">
    <span class="zt"><b>${z.card}</b><i>${z.sub}</i></span><span class="zd">${z.lead}</span><span class="zn">${n ? `<b>${n}</b> ${what}` : "<b>1</b> rally, state by state"}<em>${go}</em></span></a>`;
}).join("");
var zoneHero = (key, extra = "") => `<section class="hero zhero"><div class="htext"><h1>${Z[key].name}</h1><p>${Z[key].lead}</p>${extra}</div></section>`;
var home = () => `
<section class="hero home" id="hero">
  <h1 class="title"><img src="/art/logo-2027.webp" srcset="/art/logo-2027-480.webp 480w, /art/logo-2027-800.webp 800w, /art/logo-2027.webp 1600w" sizes="(max-width: 760px) 260px, max(28vw, 72vh)" width="1600" height="640" alt="VITOPIA27, the annual festival of VIT-AP Amaravati"></h1>
  <a class="ball" href="/sports" data-zone="sports" aria-label="Sports Arena"></a>
  <a class="sign" href="/stage" data-zone="stage" data-sign="stage" aria-label="Main Stage: Dance and Music"></a>
  <a class="sign" href="/vasudaikam" data-zone="vasudaikam" data-sign="vasudaikam" aria-label="Vasudaikam"></a>
  ${VIDEOS.stage ? `<video class="stagevid" data-sign="screen" src="${VIDEOS.stage}" muted loop autoplay playsinline aria-hidden="true"></video>` : ""}
  ${[
	["sports", "Sports Arena"],
	["stage", "Dance &amp; Stage"],
	["vasudaikam", "Vasudaikam"]
].map(([k, n]) => `<a class="who" href="${Z[k].path}" data-zone="${k}" data-who="${k}" style="--ac:${Z[k].accent}">${WHO_ICONS[k]}<span>${n}</span><b aria-hidden="true">→</b></a>`).join("")}
  <aside class="hud map" aria-label="Campus map">
    <h2>VIT-AP campus map</h2>
    <a class="mapbox" href="/campus" aria-label="Open the campus map in 3D"><img src="/art/map.webp" alt="" width="760" height="388">
      ${[
	[
		"sports",
		81,
		56
	],
	[
		"stage",
		68,
		27
	],
	[
		"vasudaikam",
		45,
		76
	]
].map(([k, x, y]) => `<i data-mark="${k}" style="left:${x}%;top:${y}%"></i>`).join("")}<em></em></a>
    <a class="go3d" href="/campus"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 7v10l9 5 9-5V7l-9-5Zm0 2.3L18.7 8 12 11.7 5.3 8 12 4.3ZM5 9.7l6 3.3v6.7l-6-3.3V9.7Zm8 10V13l6-3.3v6.7l-6 3.3Z"/></svg>Open in 3D</a>
  </aside>
  <aside class="hud launch"><a class="btn ghost" href="#zones">Enter festival</a></aside>
</section>
<section class="wrap count skyclock" id="countdown" aria-labelledby="counth"><h2 id="counth">Festival launch in</h2>
  <p class="skysay" data-count="short" role="timer">--D : --H : --M</p>
  <div class="dus" data-count="drones" aria-hidden="true">${[
	"Days",
	"Hours",
	"Minutes",
	"Seconds"
].map((u) => `<div class="du"><canvas></canvas><span>${u}</span></div>`).join("")}</div></section>
<section class="wrap about" id="about" aria-labelledby="abouth">${head("<span id=\"abouth\">About VITopia</span>")}
  <div class="agrid"><div>${ABOUT.map((p) => `<p>${p}</p>`).join("")}<div class="btns"><a class="btn" href="/events">See the events</a><a class="btn ghost" href="#legacy">The VITopia story</a></div></div>
  <ul class="tally" aria-label="VITopia in numbers">${FEST().map(([n, a, b, go, p = ""]) => `<li><a href="${go}"><b data-to="${n}" data-plus="${p}">${n}${p}</b><span>${a}</span><i>${b}</i></a></li>`).join("")}</ul></div></section>
<div class="marquee loop" aria-hidden="true"><div>${EVENTS().map((e) => `<span>${e}</span>`).join("").repeat(2)}</div></div>
<section class="zones wrap" id="zones">${head("Campus Zones &amp; Events")}<div class="zgrid">${zoneBig()}</div></section>
${guest()}
${glance()}

<section class="wrap days" aria-labelledby="daysh"><h2 id="daysh">${COUNT_TITLE}</h2>
  <div class="wrist"><p>VIT-AP campus, Amaravati</p><ul class="coins">${DAYLIST.map(([d, w]) => `<li><b>${d}</b><span>${w}</span></li>`).join("")}</ul><a class="clasp" href="/passes">Get passes</a></div>
  <p class="dline">One registration, for VIT-AP students and guests from other colleges. Sports begin in the weeks before. <a href="/schedule">Open the schedule</a></p></section>

${!SCHEDULE.length ? "" : `<section class="wrap" id="schedule">${head("Three days on campus")}
  <div class="tabs" role="tablist" aria-label="Festival day">${SCHEDULE.map((d, i) => `<button role="tab" id="t${i}" aria-controls="slots" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-day="${i}">${d.day}<i>${d.date}</i></button>`).join("")}</div>
  <div id="slots" role="tabpanel" aria-labelledby="t0"></div>${SCHEDULE_NOTE ? `<p class="note">${SCHEDULE_NOTE}</p>` : ""}</section>`}

<section class="legacy" id="legacy"><div class="wrap story"><header><div class="emblem" role="img" aria-label="2027, with a golden armillary sphere turning in place of the zero"><div class="y27" aria-hidden="true"><img src="/art/gold_2.webp" alt="" width="400" height="660" loading="lazy" decoding="async"><i><img src="/art/gold_0.webp" alt="" width="660" height="660" loading="lazy" decoding="async"><canvas id="emblem"></canvas></i><img src="/art/gold_2.webp" alt="" width="400" height="660" loading="lazy" decoding="async"><img src="/art/gold_7.webp" alt="" width="400" height="660" loading="lazy" decoding="async"></div></div>
  <div><h2>The VITopia story</h2><p>VIT-AP sits on 200 acres in Amaravati, with more than 21,000 students. For three days in February the whole campus turns into this.</p>${HISTORY.length ? "<p class=\"pick\">Pick a year to see who came and what happened.</p>" : ""}</div></header>
  ${HISTORY.length ? editions("hed") : ""}</div></section>

<section class="host"><div class="wrap">${head("Hosted at <span class=\"nw\">VIT-AP</span>, Amaravati")}
  <div class="post"><a class="pcard" href="/campus"><img src="/art/campus-card.webp" alt="The Central Block of VIT-AP, drawn in 3D" width="1200" height="675" loading="lazy" decoding="async"><b>${UNI.motto}</b><span>Walk the campus in 3D</span></a>
  <ul class="stamps">${UNI.stats.map(([n, p, a, , d]) => `<li><div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><b data-to="${n}" data-plus="${p}">${n}${p}</b><span>${a}</span></div></li>`).join("")}</ul></div>
  <div class="pmore"><details><summary>More about VIT-AP</summary><div><p>${UNI.about}</p><p><b>Vision</b> ${UNI.vision}</p><p><b>Eight schools</b> ${UNI.schools.join(", ")}</p><p><b>In numbers</b> ${UNI.stats.map(([n, p, a, b]) => `${n}${p} ${a} ${b}`).join("; ")}</p></div></details>${out(UNI.site, "Visit vitap.ac.in")}</div></div></section>
` + touch();
var bill = () => `<ol class="bill soon">${SHOWS.map((s, i) => `<li style="--i:${i}"><span>${s.day}<i>${s.date}, ${s.time}</i></span><div class="q" aria-hidden="true">?</div><h3>${s.name}</h3><p>${s.genre}</p></li>`).join("")}</ol><p class="note">${SHOWS_NOTE}</p>`;
var cta = (title, text, btns) => `<section class="cta"><div class="wrap"><h2>${title}</h2><p>${text}</p><div class="btns">${btns}</div></div></section>`;
var onward = (k) => `<section class="wrap onward">${head("Next zone")}<div class="zgrid two">${zoneCards(k)}</div></section>`;
var out = (href, label, cls = "") => `<a class="btn ${cls}" href="${href}" target="_blank" rel="noopener">${label}</a>`;
var sports = () => zoneHero("sports", `<div class="btns"><a class="btn" href="#book">Book sports passes</a>${out(LINKS.rules, "Rule book (PDF)", "ghost")}</div>`) + sportsTop() + explorer("sports", "Every sport") + bookingSection() + cta("Bring your college", "Pick an event, fill a squad and register through the VIT-AP events portal.", "<a class=\"btn\" href=\"#book\">Book passes</a><a class=\"btn ghost\" href=\"/contact\">Ask the sports desk</a>") + onward("sports");
var stage = () => zoneHero("stage", "<div class=\"btns\"><a class=\"btn\" href=\"/passes\">Register to perform</a><a class=\"btn ghost\" href=\"#nights\">See the pro-shows</a></div>") + stages() + `<section class="shows" id="nights"><div class="wrap">${head("After dark")}${bill()}</div></section><section class="wrap lineups" id="lineups">${head("Who played before")}${editions("sed")}</section>` + onward("stage");
var vasudaikam = () => zoneHero("vasudaikam", `<div class="btns"><a class="btn" href="mailto:${CULTURAL_MAIL}?subject=${encodeURIComponent("Vasudaikam 2027: our state contingent")}">Enter your state</a><a class="btn ghost" href="#parade">Walk the rally</a></div>`) + rallyPage() + vasuMore() + onward("vasudaikam");
var passes = () => `<section class="hero zhero"><div class="htext"><h1>Passes</h1><p>Register on the VIT-AP events portal, then make a pass to share.</p></div></section>
<section class="wrap doors"><a href="${LINKS.internal}" target="_blank" rel="noopener"><h2>VIT-AP students</h2><p>For everyone enrolled on the Amaravati campus.</p><b>Open the portal</b></a>
  <a href="${LINKS.external}" target="_blank" rel="noopener"><h2>Other colleges</h2><p>Register as an external participant.</p><b>Open the portal</b></a></section>
<section class="wrap">${head("How registration works")}<ol class="howto">${STEPS.map(([t, x]) => `<li><b>${t}</b><span>${x}</span></li>`).join("")}</ol>
  <p class="note">This website never takes payments and never asks for your university login.</p></section>
<section class="wrap maker"><div><h2>Make your pass</h2><p>It is drawn on this device and nothing is sent anywhere. It is a keepsake: entry is by portal registration.</p>
  <form id="pass"><label for="pn">Name</label><input id="pn" name="name" maxlength="26" autocomplete="name" placeholder="Ananya Reddy">
  <fieldset><legend>Pass</legend>${Object.keys(TRACKS).map((t, i) => `<label class="chip"><input type="radio" name="track" value="${t}" ${i ? "" : "checked"}><span>${t}</span></label>`).join("")}</fieldset>
  <button class="btn">Download pass</button></form></div><div class="tilt"><canvas id="passcv" width="800" height="1180" role="img" aria-label="Preview of your pass"></canvas></div></section>`;
var tee = (c, i) => `<svg viewBox="0 0 400 400" aria-hidden="true"><path d="M128 48 60 84 24 168l58 24 14-26v196h208V166l14 26 58-24-36-84-68-36c-14 24-40 36-72 36s-58-12-72-36Z" fill="${c}" stroke="#070d15" stroke-width="6" stroke-linejoin="round"/><path d="M128 48c14 24 40 36 72 36s58-12 72-36" fill="none" stroke="#070d15" stroke-opacity=".5" stroke-width="10"/><image href="/art/${i ? "logo" : "mark"}.webp" x="${i ? 112 : 122}" y="138" width="${i ? 176 : 156}" height="90"/></svg>`;
var merch = () => `<section class="hero zhero"><div class="htext"><h1>Merchandise</h1><p>Festival T-shirts, sold through the VIT-AP events portal.</p></div></section>
<section class="wrap tees">${TEES.map((t, i) => `<article>${tee(t.base, i)}<div><h2>${t.title}</h2><p>${t.text}</p><p><b>${t.price}</b> in sizes S to XXL</p>${out(LINKS.shop, "Buy on the portal")}</div></article>`).join("")}</section>
<p class="wrap note">Prices are from the 2026 collection. The shirts shown are illustrations, not final designs.</p>`;
var ini = (n) => n.replace(/^(Dr|Mr|Ms|Mrs|Miss)\.?\s+/i, "").split(/\s+/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).slice(-2).join("");
var hero = (h, p, btns = "") => `<section class="hero zhero"><div class="htext"><h1>${h}</h1><p>${p}</p>${btns ? `<div class="btns">${btns}</div>` : ""}</div></section>`;
var card = ([n, r, m]) => `<li class="person"><i aria-hidden="true">${ini(n)}</i><b>${n}</b><span>${r}</span>${m ? `<a href="mailto:${m}">${m}</a>` : ""}</li>`;
var touch = () => `<section class="touch" id="contact"><div class="wrap">${head("Get in touch")}<p class="tline">${CONVENOR.tagline}</p>
  <dl>${CONVENOR.name ? `<div><dt>${CONVENOR.role}</dt><dd>${CONVENOR.name}</dd></div>` : ""}<div><dt>Enquiries</dt><dd><a href="mailto:${CONVENOR.mail}">${CONVENOR.mail}</a></dd></div></dl><p><a class="btn" href="mailto:${CONVENOR.mail}">Write to us</a></p></div></section>`;
var team = () => hero("The team", "The people behind VITopia.", "<a class=\"btn\" href=\"#join\">Join a student team</a><a class=\"btn ghost\" href=\"#contact\">Get in touch</a>") + `<section class="wrap crew"><p class="lede2">VITopia 2027 is organised by faculty coordinators, working with student teams on every desk to bring three days of sport, music and culture to the VIT-AP campus.</p>
    <div><h2>Convenor</h2><div class="conv"><i aria-hidden="true">${ini(CONVENOR.name)}</i><div><span>${CONVENOR.role}</span><b>${CONVENOR.name}</b><a href="mailto:${CONVENOR.mail}">Enquiries · ${CONVENOR.mail}</a></div></div></div></section><section class="wrap crew"><div><h2>Core committee</h2><ul class="people2">${CORE.filter((p) => p[0] !== CONVENOR.name).map(card).join("")}</ul></div>
    <p class="note">Co-convenors as listed for 2027; to be confirmed by the festival office.</p></section><section class="wrap crew">${PEOPLE.map((g) => ({
	...g,
	list: g.list.filter((p) => p[2] !== CONVENOR.mail)
})).filter((g) => g.list.length).map((g) => `<div><h2>${g.group === "Convenors" ? "Coordinators" : g.group}</h2><ul class="people2">${g.list.map(card).join("")}</ul></div>`).join("")}
    <p class="note">Faculty roles are the 2026 list. The 2027 committee will be confirmed by the festival office.</p></section><section class="wrap">${head("Student teams")}<ul class="desks">${DESKS.map(([n, t]) => `<li><b>${n}</b><span>${t}</span><i>2027 team announced soon</i></li>`).join("")}</ul></section><section class="wrap maker msg" id="join"><div><h2>Join a student team</h2><p>VIT-AP students: tell us which desk you want and what you can do. This opens your email app with the message filled in.</p></div>
    <form id="joinf" data-mail="${CONVENOR_MAIL}"><label for="jd">Desk</label><select id="jd" name="desk">${DESKS.map(([n]) => `<option>${n}</option>`).join("")}</select>
    <label for="jn">Name and registration number</label><input id="jn" name="who" required autocomplete="name"><label for="jb">What you can do</label><textarea id="jb" name="body" rows="4" required></textarea><button class="btn">Write the email</button></form></section>` + touch();
var nEvents = () => COUNTS.sports[0] + COUNTS.stage[0];
var esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;"
})[c]);
var partnerTrain = () => {
	const cars = (SPONSORS.length ? SPONSORS : OPEN_SLOTS.map((tier) => ({
		tier,
		open: true
	}))).map((s, i) => {
		const body = s.logo ? `<img src="${esc(s.logo)}" alt="${esc(s.name)}" loading="lazy">` : `<b>${esc(s.open ? "Your brand here" : s.name)}</b>`;
		const href = s.open ? "#partner" : s.url;
		return `<li class="car${s.open ? " open" : ""}" style="--i:${i}">${href ? `<a href="${esc(href)}"${s.open ? "" : " target=\"_blank\" rel=\"noopener\""}>` : "<div>"}<span>${esc(s.tier || "Partner")}</span>${body}${href ? "</a>" : "</div>"}<i class="wl"></i><i class="wr"></i></li>`;
	}).join("");
	const engine = "<li class=\"engine\" aria-hidden=\"true\"><div><span>VITopia</span><b>Express</b></div><i class=\"wl\"></i><i class=\"wr\"></i></li>";
	const set = (hidden) => `<ul class="cars"${hidden ? " aria-hidden=\"true\" inert" : " aria-label=\"Partners\""}>${engine}${cars}</ul>`;
	return `<section class="trainsec" aria-labelledby="trainh"><div class="wrap">${head(`<span id="trainh">${SPONSORS.length ? "Our partners" : "2027 partners"}</span>`)}</div>
  <div class="train"><div class="track">${set(false)}${set(true)}</div><div class="rail" aria-hidden="true"></div></div>
  <p class="wrap note">${SPONSORS.length ? "Thank you to every partner of VITopia 2027." : "Every carriage is a partner slot for 2027. Tap one to claim it. Partners will be announced here."}</p></section>`;
};
var sponsors = () => hero("Sponsorship &amp; Partners", "Put your brand in front of a campus of 21,000+ students for three days in February.", "<a class=\"btn\" href=\"#partner\">Partner with us</a><a class=\"btn ghost\" href=\"#tiers\">See the tiers</a>") + `<section class="wrap">${head("Why VITopia")}<ul class="nums uni">${[
	[
		21e3,
		"+",
		"students",
		"on the VIT-AP campus"
	],
	[
		DAYS,
		"",
		"days",
		DATES
	],
	[
		nEvents(),
		"+",
		"events",
		"sports and stage"
	],
	[
		SHOWS.length,
		"",
		"pro-show nights",
		"the biggest crowds of the year"
	],
	[
		3,
		"",
		"zones",
		"Sports Arena, Dance &amp; Stage, Vasudaikam"
	],
	[
		200,
		"",
		"acres",
		"of campus in Amaravati"
	]
].map(([n, p, a, b]) => `<li><b data-to="${n}" data-plus="${p}">${n.toLocaleString("en-IN")}${p}</b><span>${a}</span><i>${b}</i></li>`).join("")}</ul></section><section class="wrap" id="tiers">${head("Ways to partner")}<div class="tiers">${TIERS.map(([t, s, l], i) => `<article style="--i:${i}"><h3>${t}</h3><p>${s}</p><ul>${l.map((x) => `<li>${x}</li>`).join("")}</ul></article>`).join("")}</div>
    <p class="note">Every package is shaped with you. Ask for the deck with audience details and prices.</p></section>` + partnerTrain() + `<section class="wrap maker msg" id="partner"><div><h2>Partner with VITopia</h2><p>Tell us about your brand and what you have in mind. This opens your email app with the message filled in, addressed to the festival convenor.</p><p class="pmail">Partnership enquiries<a href="mailto:${SPONSOR_MAIL}">${SPONSOR_MAIL}</a></p></div>
    <form id="partnerf" data-mail="${SPONSOR_MAIL}"><label for="po">Organisation</label><input id="po" name="org" required autocomplete="organization"><label for="pt">Interested in</label><select id="pt" name="tier">${TIERS.map(([t]) => `<option>${t}</option>`).join("")}<option>Not sure yet</option></select>
    <label for="pb">Message</label><textarea id="pb" name="body" rows="4" required></textarea><button class="btn">Write the email</button></form></section>` + touch();
var accommodation = () => hero("Accommodation", "Stay on campus in the VIT-AP hostels for the festival. Two kinds of room, booked through the hospitality desk.", "<a class=\"btn\" href=\"#rooms\">See the rooms</a><a class=\"btn ghost\" href=\"#stay\">How to book</a>") + `<section class="wrap" id="rooms">${head("Pick your room")}<div class="rooms">${ROOMS.map((r, i) => `<article class="${i ? "ac" : "nonac"}"><span class="kind">${i ? "AC" : "Non-AC"}</span><h3>${r.name}</h3><p class="price"><b>${rupees(r.price)}</b><i>per person, per day</i></p><ul>${r.perks.map((x) => `<li>${x}</li>`).join("")}</ul><a class="btn${i ? "" : " ghost"}" href="#stay">Book ${i ? "AC" : "non-AC"}</a></article>`).join("")}</div>
    <p class="note">${ROOMS_NOTE}</p></section><section class="wrap" id="stay">${head("How to book")}<ol class="howto"><li><b>Register</b><span>Register for your events on the VIT-AP events portal first.</span></li><li><b>Write to the desk</b><span>Mail the accommodation desk with your name, college, days of stay and AC or non-AC.</span></li><li><b>Pay and check in</b><span>Pay as the desk tells you, then check in at the hostel office with your college ID.</span></li></ol>
    <ul class="people2">${PEOPLE.find((g) => g.group === "Stay and travel").list.map(card).join("")}</ul></section><section class="wrap" id="travel">${head("Getting here")}<ol class="howto plain">${TRAVEL.map(([t, x]) => `<li><b>${t}</b><span>${x}</span></li>`).join("")}</ol>
    <p class="btns">${out(LINKS.map, "Open in Google Maps")}</p></section>` + touch();
var contact = () => `<section class="hero zhero"><div class="htext"><h1>Contact</h1><p>Write to the desk you need. Festival questions go to the convenor.</p></div></section>
<section class="wrap people">${PEOPLE.map((g) => `<div><h2>${g.group}</h2><ul>${g.list.map(([n, r, m]) => `<li><b>${n}</b><span>${r}</span><a href="mailto:${m}">${m}</a></li>`).join("")}</ul></div>`).join("")}</section>
<section class="wrap maker msg"><div><h2>Send a message</h2><p>This opens your email app with the message filled in.</p></div><form id="mail"><label for="ms">Subject</label><select id="ms" name="subject"><option>General question</option><option>Registration issue</option><option>Sponsorship</option><option>Technical support</option></select><label for="mb">Message</label><textarea id="mb" name="body" rows="5" required></textarea><button class="btn">Write the email</button></form></section>`;
var campus = () => `<section class="campus"><canvas id="campus" role="img" aria-label="A 3D model of the whole VIT-AP campus in morning sun, built from map data. Drag to look around."></canvas>
  <p class="cload" role="status">Loading the campus</p><div class="ctext"><h1>The campus in 3D</h1><p><span class="nw">Drag to look around.</span> <span class="nw">Pick a place to fly there.</span></p></div>
  ${[
	"sports",
	"stage",
	"vasudaikam"
].map((k) => `<a class="flag" href="${Z[k].path}" data-flag="${k}" style="--ac:${Z[k].accent}">${Z[k].name}</a>`).join("")}
  <div class="stops"><div role="group" aria-label="Fly to">${Object.entries(STOPS).map(([k, n]) => `<button type="button" data-stop="${k}" aria-pressed="${k === "overview"}">${n}</button>`).join("")}</div><div class="cside"><div><button type="button" class="cwalk" data-walk><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5.2a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4M8 22l2.5-6L9 12.5V8.5l4-1.5 2 3.5 3 1M12.5 14l2.5 3 1 5M9 8.5 6.500 10 6 13"/></svg>Walk the campus</button></div><div role="group" aria-label="Zoom"><button type="button" data-zoom=".75" aria-label="Zoom in">+</button><button type="button" data-zoom="1.33" aria-label="Zoom out">−</button></div></div></div></section>
<p class="wrap note cfact" aria-live="polite">${keep(PLACES.overview)}</p>
<p class="wrap note camp">Modelled in Blender from OpenStreetMap footprints, roads and courts (© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, ODbL) and checked against Google Earth imagery. Heights follow mapped floor counts; where none is mapped they are estimated. The stage, crowd, rally, gate and cars are illustrative. People: Microsoft Rocketbox. Trees: EZ-Tree. Sky and ground textures: Poly Haven. <a href="${LINKS.map}" target="_blank" rel="noopener">Directions on Google Maps</a></p>`;
var PAGES = {
	home,
	campus,
	sports,
	stage,
	vasudaikam,
	passes,
	merch,
	contact,
	team,
	sponsors,
	accommodation,
	...NEWPAGES
};
export { PAGES, PLACES, applyData };
