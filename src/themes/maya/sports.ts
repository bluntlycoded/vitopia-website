/** Which opening animation an event gets. Only sports have one; an unlisted sport gets the torch run. */
export const SPORTS = ["cricket", "football", "volleyball", "basketball", "khokho", "kabaddi", "throwball", "badminton", "tabletennis", "tennis", "chess", "relay", "sprint", "longjump", "triplejump", "shotput", "discus", "lifting", "hockey", "handball", "karate", "taekwondo", "boxing", "yoga", "torch"] as const;
export type Sport = (typeof SPORTS)[number];
const BY_TITLE: [RegExp, Sport][] = [
  [/cricket/i, "cricket"], [/foot ?ball|futsal|soccer/i, "football"], [/volley/i, "volleyball"], [/basket/i, "basketball"], [/kho/i, "khokho"], [/kabaddi/i, "kabaddi"], [/throw ?ball/i, "throwball"],
  [/ball ?badminton/i, "tennis"] /* racquets and a yellow woollen ball, no shuttlecock */, [/badminton/i, "badminton"], [/table tennis|ping/i, "tabletennis"], [/tennis/i, "tennis"], [/chess/i, "chess"], [/relay/i, "relay"], [/triple jump/i, "triplejump"], [/jump/i, "longjump"],
  [/hockey/i, "hockey"], [/hand ?ball/i, "handball"], [/karate|judo/i, "karate"], [/taekwondo/i, "taekwondo"], [/box/i, "boxing"], [/yoga/i, "yoga"],
  [/shot ?put/i, "shotput"], [/discus|javelin|hammer/i, "discus"], [/lift|strength|weight/i, "lifting"], [/met(re|er)|sprint|\brun|marathon|\d ?m\b/i, "sprint"],
];
export const loaderFor = (title: string, grouping: string): Sport | undefined => (grouping === "sports" ? BY_TITLE.find(([r]) => r.test(title))?.[1] ?? "torch" : undefined);

/** The drawing on a cultural event's card. Something the list does not know gets the empty stage. */
export type Act = "classicaldance" | "westerndance" | "classicalgroup" | "westerngroup" | "classicalmusic" | "westernmusic" | "band" | "acappella" | "glamboys" | "glamgirls" | "designers" | "standup" | "nukkad" | "stage";
const ACT_BY_TITLE: [RegExp, Act][] = [
  [/cappella|choir/i, "acappella"], [/\bbands?\b/i, "band"], [/classical.*(group|crew)/i, "classicalgroup"], [/(western|street|hip).*(group|crew)/i, "westerngroup"], [/classical.*danc/i, "classicaldance"], [/danc/i, "westerndance"],
  [/classical.*(rhythm|music|sing|vocal)/i, "classicalmusic"], [/rhythm|music|sing|vocal|guitar/i, "westernmusic"], [/designer/i, "designers"], [/glam.*(girl|women)/i, "glamgirls"], [/glam|fashion|ramp/i, "glamboys"], [/stand.?up|comedy/i, "standup"], [/nukkad|natak|play|theatre|drama|mime|skit/i, "nukkad"],
];
export const artFor = (title: string, grouping: string): Sport | Act => loaderFor(title, grouping) ?? ACT_BY_TITLE.find(([r]) => r.test(title))?.[1] ?? "stage";
