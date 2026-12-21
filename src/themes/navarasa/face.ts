import type { Rasa } from "@/types/content";
interface Look { up: number; low: number; px: number; py: number; pr: number; brow: [number, number, number]; mouth: string; lips?: string; teeth?: string; extra?: "tear" | "fangs" | "moustache" | "spark" | "tongue" }
/** Nine expressions as numbers, so lids and brows can move from one emotion to the next. */
export const LOOKS: Record<Rasa, Look> = {
  shringara: { up: 21, low: 12, px: 9, py: 0, pr: 9, brow: [-42, -70, -46], mouth: "M-25 66 Q0 86 25 66 Q12 70 0 66 Q-12 70 -25 66Z" },
  hasya: { up: 17, low: -4, px: 0, py: -3, pr: 8, brow: [-48, -74, -46], mouth: "M-42 56 Q0 68 42 56 Q30 102 0 102 Q-30 102 -42 56Z", teeth: "M-35 61 Q0 71 35 61 L31 72 Q0 81 -31 72Z" },
  karuna: { up: 13, low: 11, px: 0, py: 4, pr: 9, brow: [-60, -54, -30], mouth: "M-22 80 Q0 60 22 80 Q0 72 -22 80Z", extra: "tear" },
  raudra: { up: 27, low: 19, px: 0, py: 0, pr: 7, brow: [-24, -42, -72], mouth: "M-34 62 Q0 54 34 62 L30 88 Q0 78 -30 88Z", teeth: "M-28 65 Q0 59 28 65 L25 80 Q0 73 -25 80Z", extra: "fangs" },
  veera: { up: 21, low: 12, px: 0, py: -1, pr: 9, brow: [-38, -58, -60], mouth: "M-26 72 Q0 68 26 72 Q0 82 -26 72Z", extra: "moustache" },
  bhayanaka: { up: 32, low: 25, px: 0, py: 0, pr: 5, brow: [-66, -78, -50], mouth: "M-15 64 Q0 54 15 64 Q19 92 0 94 Q-19 92 -15 64Z" },
  bibhatsa: { up: 9, low: 5, px: -8, py: 2, pr: 7, brow: [-26, -38, -46], mouth: "M-30 78 Q-10 56 6 70 Q18 80 30 64 Q22 88 4 82 Q-10 72 -30 78Z", extra: "tongue" },
  adbhuta: { up: 32, low: 20, px: 0, py: -4, pr: 12, brow: [-70, -96, -66], mouth: "M-11 68 Q0 58 11 68 Q13 86 0 87 Q-13 86 -11 68Z", extra: "spark" },
  shanta: { up: -8, low: 10, px: 0, py: 0, pr: 0, brow: [-42, -62, -44], mouth: "M-21 68 Q0 80 21 68 Q10 71 0 68 Q-10 71 -21 68Z" },
};
export const lid = (l: Look) => `M12 -6 Q42 ${-6 - l.up} 80 -14 Q48 ${-6 + l.low} 12 -6Z`;
export const brow = (l: Look) => `M10 ${l.brow[0]} Q42 ${l.brow[1]} 86 ${l.brow[2]}`;
/** One emblem per rasa on a 48 unit grid. */
export const SYMBOLS: Record<Rasa, string> = {
  shringara: "M24 6 C32 14 32 26 24 36 C16 26 16 14 24 6Z M8 16 C18 18 23 26 24 36 C14 36 8 28 8 16Z M40 16 C30 18 25 26 24 36 C34 36 40 28 40 16Z M10 40 Q24 46 38 40 Q24 36 10 40Z",
  hasya: "M24 12 a12 12 0 1 0 .1 0Z M24 2 L27 9 H21Z M24 46 L27 39 H21Z M2 24 L9 21 V27Z M46 24 L39 21 V27Z M8 8 L15 11 L11 15Z M40 8 L33 11 L37 15Z M8 40 L15 37 L11 33Z M40 40 L33 37 L37 33Z",
  karuna: "M24 4 C34 18 38 26 38 32 A14 13 0 0 1 10 32 C10 26 14 18 24 4Z M18 32 a6 6 0 0 0 6 7 a10 10 0 0 1 -6 -7Z",
  raudra: "M24 2 C28 14 40 18 38 32 C37 42 30 46 24 46 C17 46 10 42 10 32 C10 24 16 22 16 14 C20 16 22 20 22 24 C26 18 26 10 24 2Z",
  veera: "M22 4 H26 L28 30 H20Z M12 30 H36 V34 H12Z M21 34 H27 V43 H21Z M24 42 a4 4 0 1 0 .1 0Z",
  bhayanaka: "M2 24 Q24 2 46 24 Q24 46 2 24Z M24 15 a9 9 0 1 1 -.1 0Z M24 21 a3 3 0 1 0 .1 0Z",
  bibhatsa: "M8 10 C20 2 30 10 22 18 C12 28 38 24 38 34 C38 46 14 46 10 36 L16 34 C20 40 32 40 32 34 C32 28 8 32 14 18 C18 12 14 12 10 16Z M8 6 L2 12 L10 16Z",
  adbhuta: "M24 1 L28 18 L45 10 L32 23 L47 30 L30 29 L31 46 L22 32 L10 44 L16 28 L1 26 L17 21 L8 7 L21 17Z",
  shanta: "M24 4 C40 12 42 26 25 36 L26 46 H22 L23 36 C6 26 8 12 24 4Z M24 10 V32 M24 18 L32 14 M24 18 L16 14 M24 25 L33 21 M24 25 L15 21",
};
