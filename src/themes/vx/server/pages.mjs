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
			"of campus in Amaravati"
		],
		[
			8,
			"",
			"schools",
			"from engineering to law and business"
		],
		[
			70,
			"+",
			"clubs",
			"technical, cultural, regional and social"
		],
		[
			700,
			"+",
			"companies",
			"recruiting through the Career Development Centre"
		],
		[
			10,
			"",
			"storeys",
			"in the Central Block, 4,61,303 sq ft"
		],
		[
			6,
			"",
			"badminton courts",
			"among the indoor sports, with squash and rock climbing"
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
var SPONSOR_MAIL = CONVENOR_MAIL;
var ABOUT = ["VITopia is VIT-AP University’s annual international sports and cultural festival. Every February, colleges from across the country come to Amaravati to compete, perform and celebrate on one campus.", "Three days bring tournaments on the grounds and courts, dance and music battles on the main stage, Vasudaikam with its state contingents, and pro-shows after dark."];
var CONVENOR = {
	name: "Dr. Sambhudutta Nanda",
	role: "Convenor, VITopia 2027",
	mail: CONVENOR_MAIL,
	tagline: "See you on the VIT-AP campus in February."
};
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
var nightsOf = (h) => h.nights.map(([d, acts]) => `<div><h4>${d}</h4><ul>${acts.map(([n, r]) => `<li><b>${n}</b><span>${r}</span></li>`).join("")}</ul></div>`).join("");
var short = (h) => h.top.split(/\r?\n/).filter(Boolean).map((n) => `<i>${n}</i>`).join("");
var editions = (id = "ed") => `<div class="eds" data-eds>
  <div class="discs" role="tablist" aria-label="Past editions">${HISTORY.map((h, i) => `<button type="button" role="tab" id="${id}t${i}" aria-controls="${id}p" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-ed="${i}" style="--i:${i}"><b>${h.year}</b><span>${short(h)}</span></button>`).join("")}</div>
  <div class="edp" id="${id}p" role="tabpanel" aria-labelledby="${id}t0">${edPanel(0)}</div></div>`;
var edPanel = (i) => {
	const h = HISTORY[i];
	return `<p>${h.text}</p><div class="nights">${nightsOf(h)}</div><a class="edlink" href="${h.href}" target="_blank" rel="noopener">Visit the ${h.year} festival site <span aria-hidden="true">↗</span></a>`;
};
var glance = () => `<section class="glance" id="glance">
  <div class="wrap"><div class="rule"><h2>Sports</h2></div>
  <div class="scols">${SPORTS.map((g, i) => `<div data-rise style="--i:${i}"><h3>${g.title}</h3><ul>${g.rows.map((r) => `<li>${r[0]}</li>`).join("")}</ul></div>`).join("")}</div>
  <p class="more"><a class="btn" href="/sports">All sports</a></p>
  <div class="rule"><h2>Culturals</h2></div>
  <ul class="archs">${STAGE.map((g, i) => `<li data-rise style="--i:${i}"><a href="/stage"><span class="door">${fig(g.fig)}</span><h3>${g.title}</h3><p>${g.blurb}</p></a></li>`).join("")}</ul>
  <p class="more"><a class="btn" href="/stage">All cultural events</a></p></div></section>`;
// vendor/vitopia-home/src/pages.js
var Z = ZONES;
var FEST = () => [
	[
		DAYS,
		"days",
		DATES
	],
	[
		COUNTS.sports[0],
		"sports events",
		"team and solo",
		COUNTS.sports[1]
	],
	[
		COUNTS.stage[0],
		"stage events",
		"dance, music and more",
		COUNTS.stage[1]
	],
	[
		SHOWS.length,
		"pro-show nights",
		"artists revealing soon"
	],
	[
		3,
		"zones",
		"Sports Arena, Dance &amp; Stage, Vasudaikam"
	]
].filter((f) => f[0] > 0);
var EVENTS = () => MARQUEE ?? [...new Set([...SPORTS, ...STAGE].flatMap((g) => g.rows.map((r) => r[0])).concat(["Vasudaikam", "Pro-shows"]))];
var head = (t) => `<div class="rule"><h2>${t}</h2></div>`;
var zoneCards = (not) => Object.entries(Z).filter(([k, z]) => z.path && k !== not).map(([k, z]) => `
  <a class="zcard" href="${z.path}" data-zone="${k}" style="--ac:${z.accent}"><img src="/art/card${[
	"sports",
	"stage",
	"vasudaikam"
].indexOf(k)}.webp" alt="" width="1040" height="455" loading="lazy">
    <span><b>${z.card}</b><i>${z.sub}</i></span></a>`).join("");
var home = () => `
<section class="hero home" id="hero">
  <h1 class="title"><img src="/art/logo.webp" width="1600" height="597" alt="VITopia 2027, the annual festival of VIT-AP Amaravati"></h1>
  <a class="ball" href="/sports" data-zone="sports" aria-label="Sports Arena"></a>
  <a class="sign" href="/stage" data-zone="stage" data-sign="stage" aria-label="Main Stage: Dance and Music"></a>
  <a class="sign" href="/vasudaikam" data-zone="vasudaikam" data-sign="vasudaikam" aria-label="Vasudaikam"></a>
  ${VIDEOS.stage ? `<video class="stagevid" data-sign="screen" src="${VIDEOS.stage}" muted loop autoplay playsinline aria-hidden="true"></video>` : ""}
  ${[
	["sports", "Sports Arena"],
	["stage", "Dance &amp; Stage"],
	["vasudaikam", "Vasudaikam"]
].map(([k, n]) => `<a class="who" href="${Z[k].path}" data-zone="${k}" data-who="${k}" style="--ac:${Z[k].accent}"><span>${n}</span><b aria-hidden="true">→</b></a>`).join("")}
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
		50,
		49
	],
	[
		"vasudaikam",
		45,
		76
	]
].map(([k, x, y]) => `<i data-mark="${k}" style="left:${x}%;top:${y}%"></i>`).join("")}<em></em></a>
    <a class="go3d" href="/campus"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 7v10l9 5 9-5V7l-9-5Zm0 2.3L18.7 8 12 11.7 5.3 8 12 4.3ZM5 9.7l6 3.3v6.7l-6-3.3V9.7Zm8 10V13l6-3.3v6.7l-6 3.3Z"/></svg>Open in 3D</a>
  </aside>
  <aside class="hud launch"><p>Festival launch in:</p><b data-count="short" role="timer">--D : --H : --M</b><a class="btn ghost" href="#zones">Enter festival</a></aside>
</section>
<section class="wrap about" id="about" aria-labelledby="abouth">${head("<span id=\"abouth\">About VITopia</span>")}
  <div class="agrid"><div>${ABOUT.map((p) => `<p>${p}</p>`).join("")}<a class="btn ghost" href="#zones">Explore the zones</a></div>
  <div><h3>VITopia in numbers</h3><ul class="nums">${FEST().map(([n, a, b, p = ""]) => `<li><b data-to="${n}" data-plus="${p}">${n}${p}</b><span>${a}</span><i>${b}</i></li>`).join("")}</ul></div></div></section>
<div class="marquee loop" aria-hidden="true"><div>${EVENTS().map((e) => `<span>${e}</span>`).join("").repeat(2)}</div></div>
<section class="zones wrap" id="zones">${head("Campus Zones &amp; Events")}<div class="zgrid">${zoneCards()}</div></section>
<section class="guest"></section>
${glance()}

<section class="count wrap"><div><h2>${COUNT_TITLE}</h2><div class="digits">${DAYLIST.map(([d, w]) => `<div><b>${d}</b><span>${w}</span></div>`).join("")}</div></div>
  <div><p>${DATES}, on the VIT-AP campus in Amaravati. Register once as a VIT-AP student or as a guest from another college.</p><a class="btn" href="/passes">Get passes</a></div></section>

${!SCHEDULE.length ? "" : `<section class="wrap" id="schedule">${head("Three days on campus")}
  <div class="tabs" role="tablist" aria-label="Festival day">${SCHEDULE.map((d, i) => `<button role="tab" id="t${i}" aria-controls="slots" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-day="${i}">${d.day}<i>${d.date}</i></button>`).join("")}</div>
  <div id="slots" role="tabpanel" aria-labelledby="t0"></div>${SCHEDULE_NOTE ? `<p class="note">${SCHEDULE_NOTE}</p>` : ""}</section>`}

<section class="legacy" id="legacy"><div class="wrap lgrid"><div class="emblem" role="img" aria-label="2027, with a golden armillary sphere turning in place of the zero"><div class="y27" aria-hidden="true"><img src="/art/gold_2.webp" alt="" width="400" height="660" loading="lazy" decoding="async"><i><canvas id="emblem"></canvas></i><img src="/art/gold_2.webp" alt="" width="400" height="660" loading="lazy" decoding="async"><img src="/art/gold_7.webp" alt="" width="400" height="660" loading="lazy" decoding="async"></div></div>
  <div><h2>The VITopia story</h2><p>VIT-AP sits on 200 acres in Amaravati, with more than 21,000 students. For three days in February the whole campus turns into this.</p>
  ${HISTORY.length ? `<h3 class="edh">Previous editions</h3>${editions("hed")}` : ""}</div></div></section>

<section class="host"><div class="wrap">${head("Hosted at <span class=\"nw\">VIT-AP</span>, Amaravati")}
  <div class="hgrid"><div><p class="motto">${UNI.motto}</p><p>${UNI.about}</p><p class="vision"><b>Vision</b>${UNI.vision}</p>
    <div class="btns">${out(UNI.site, "Visit vitap.ac.in")}<a class="btn ghost" href="/campus">Walk the campus in 3D</a></div></div>
  <ul class="nums uni">${UNI.stats.map(([n, p, a, b]) => `<li><b data-to="${n}" data-plus="${p}">${n}${p}</b><span>${a}</span><i>${b}</i></li>`).join("")}</ul></div>
  <p class="schools"><b>Eight schools</b>${UNI.schools.join(" · ")}</p></div></section>

${cta("Partner with VITopia", "Three days, a whole campus and every college that comes to play. Put your brand at the centre of it.</p><p class=\"pmail\">Partnership enquiries<a href=\"mailto:" + SPONSOR_MAIL + "\">" + SPONSOR_MAIL + "</a>", "<a class=\"btn\" href=\"/sponsors\">Sponsors &amp; partners</a><a class=\"btn ghost\" href=\"/team\">Meet the team</a>")}
${!FAQ.length ? "" : `<section class="wrap faq" aria-labelledby="faqh">${head("<span id=\"faqh\">Questions, answered</span>")}
  <div>${FAQ.map(([q, a], i) => `<details${i ? "" : " open"}><summary><i>${String(i + 1).padStart(2, "0")}</i>${q}</summary><p>${a}</p></details>`).join("")}</div>
  <p class="note">Still stuck? <a href="/contact">Write to the right desk</a> or mail <a href="mailto:${CONVENOR_MAIL}">${CONVENOR_MAIL}</a>.</p></section>`}` + touch();
var cta = (title, text, btns) => `<section class="cta"><div class="wrap"><h2>${title}</h2><p>${text}</p><div class="btns">${btns}</div></div></section>`;
var out = (href, label, cls = "") => `<a class="btn ${cls}" href="${href}" target="_blank" rel="noopener">${label}</a>`;
var touch = () => `<section class="touch" id="contact"><div class="wrap tgrid"><div><h2>Get in touch</h2><p>${CONVENOR.tagline}</p><a class="btn" href="mailto:${CONVENOR.mail}">Write to us</a></div>
  <dl>${CONVENOR.name ? `<div><dt>${CONVENOR.role}</dt><dd>${CONVENOR.name}</dd></div>` : ""}<div><dt>Enquiries</dt><dd><a href="mailto:${CONVENOR.mail}">${CONVENOR.mail}</a></dd></div>
  <div><dt>Follow VITopia</dt><dd class="soc"><a href="${LINKS.instagram}" target="_blank" rel="noopener">Instagram</a><a href="${LINKS.facebook}" target="_blank" rel="noopener">Facebook</a><a href="${LINKS.linkedin}" target="_blank" rel="noopener">LinkedIn</a><a href="${LINKS.youtube}" target="_blank" rel="noopener">YouTube</a></dd></div></dl></div></section>`;
export { applyData, home };
