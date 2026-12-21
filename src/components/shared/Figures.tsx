import type { CSSProperties } from "react";

type Part = [d: string, width: number, layer?: 1 | 2];
interface Pose { head: [number, number, number]; parts: Part[]; extra?: { d: string; layer: 1 | 2 }[]; dots?: [number, number, number, (1 | 2)?][] }
/** Original brush-stroke figures: each limb is one stroke of the brush. Layer 1 is the body, layer 2 the prop. */
const POSES = {
  runner: { head: [132, 36, 18], parts: [["M122 66 C116 90 106 110 98 132", 36], ["M120 76 L150 100 L176 82", 15], ["M112 78 L78 90 L66 122", 15], ["M100 134 L142 160 L126 212", 20], ["M94 134 L74 178 L24 184", 20], ["M126 212 L148 214", 13], ["M24 184 L16 168", 13]] },
  dancer: { head: [100, 40, 17], parts: [["M100 66 C98 88 100 104 100 124", 32], ["M90 74 L50 88 L30 52", 13], ["M110 74 L152 86 L176 54", 13], ["M92 132 L48 164 L76 222", 18], ["M108 132 L152 164 L124 222", 18], ["M76 222 L52 226", 11], ["M124 222 L148 226", 11], ["M30 52 L38 34", 8], ["M176 54 L168 34", 8]], extra: [{ d: "M78 126 L122 126 L150 176 Q100 206 50 176 Z", layer: 2 }], dots: [[100, 18, 9, 2]] },
  singer: { head: [112, 42, 19], parts: [["M106 70 C100 94 98 114 98 140", 38], ["M96 80 L58 66 L36 24", 15], ["M116 82 L146 92 L138 60", 15], ["M92 144 L76 190 L70 240", 21], ["M104 144 L128 188 L134 240", 21], ["M140 62 L132 48", 13, 2]], dots: [[130, 44, 9, 2]] },
  batter: { head: [84, 40, 18], parts: [["M88 68 C96 92 102 112 104 134", 36], ["M94 78 L130 92 L146 74", 15], ["M84 80 L112 102 L144 80", 15], ["M100 138 L72 176 L62 230", 20], ["M108 138 L142 172 L150 230", 20], ["M62 230 L42 232", 13], ["M150 230 L172 232", 13], ["M146 76 L186 26", 18, 2]], dots: [[186, 100, 10, 2]] },
  racquet: { head: [92, 52, 18], parts: [["M94 80 C96 102 98 118 96 142", 34], ["M100 88 L136 66 L150 30", 15], ["M86 90 L52 104 L38 80", 15], ["M92 146 L56 180 L34 224", 20], ["M102 146 L132 186 L124 238", 20]], extra: [{ d: "M150 30 m-20 -14 a22 28 24 1 0 44 -10 a22 28 24 1 0 -44 10 Z", layer: 2 }], dots: [[42, 40, 8, 2]] },
  lifter: { head: [100, 72, 18], parts: [["M100 100 C100 118 100 130 100 148", 42], ["M86 108 L58 84 L54 40", 16], ["M114 108 L142 84 L146 40", 16], ["M92 152 L60 184 L66 236", 22], ["M108 152 L140 184 L134 236", 22], ["M14 38 L186 38", 7, 2], ["M22 14 L22 62", 15, 2], ["M178 14 L178 62", 15, 2]] },
  guitarist: { head: [92, 40, 18], parts: [["M94 68 C98 92 98 112 100 138", 36], ["M82 80 L58 110 L90 132", 14], ["M108 78 L142 92 L164 70", 14], ["M94 142 L70 188 L66 240", 21], ["M106 142 L138 180 L160 232", 21], ["M96 128 L180 62", 9, 2]], extra: [{ d: "M70 108 q24 -16 40 4 q22 -4 18 20 q-8 28 -38 22 q-32 -4 -30 -26 q0 -14 10 -20Z", layer: 2 }] },
  walker: { head: [104, 34, 17], parts: [["M102 60 C98 84 100 106 98 128", 32], ["M92 70 L66 100 L84 126", 13], ["M112 70 L132 104 L128 140", 13], ["M94 132 L104 184 L82 238", 18], ["M104 132 L116 186 L128 240", 18]], extra: [{ d: "M84 62 Q110 74 122 62 L140 190 Q160 214 178 206 Q150 236 112 206 L88 128Z", layer: 2 }] },
  comic: { head: [82, 48, 19], parts: [["M82 76 C82 98 84 116 84 142", 38], ["M94 86 L122 100 L138 78", 15], ["M70 86 L40 78 L24 104", 15], ["M78 146 L68 192 L66 242", 21], ["M92 146 L104 192 L108 242", 21], ["M150 76 L150 240", 7, 2], ["M128 242 L172 242", 9, 2], ["M150 78 L132 60", 9, 2]], dots: [[128, 56, 10, 2]] },
  actor: { head: [96, 46, 18], parts: [["M96 74 C98 96 96 116 94 138", 36], ["M108 84 L142 66 L160 78", 15], ["M84 84 L52 62 L46 24", 15], ["M88 142 L58 178 L50 232", 21], ["M100 142 L132 180 L144 234", 21]], extra: [{ d: "M154 66 L196 44 L196 112 L154 90Z", layer: 2 }, { d: "M28 4 Q46 14 64 4 Q66 34 46 42 Q26 34 28 4Z", layer: 2 }] },
  kicker: { head: [84, 40, 18], parts: [["M88 68 C94 90 98 110 98 132", 36], ["M80 80 L46 94 L26 74", 15], ["M100 78 L134 90 L154 70", 15], ["M92 136 L76 182 L52 230", 21], ["M104 134 L146 156 L186 146", 21], ["M52 230 L32 230", 13]], dots: [[178, 196, 17, 2]] },
  shooter: { head: [100, 66, 18], parts: [["M100 94 C100 116 100 132 98 152", 36], ["M88 102 L66 76 L82 38", 15], ["M112 102 L136 78 L120 38", 15], ["M92 156 L72 196 L48 226", 20], ["M106 156 L128 194 L122 238", 20]], dots: [[101, 22, 20, 2]] },
  raider: { head: [140, 64, 18], parts: [["M128 88 C112 104 100 116 90 136", 38], ["M136 96 L170 104 L190 84", 15], ["M116 92 L84 78 L56 92", 15], ["M96 140 L142 166 L150 220", 21], ["M84 138 L48 180 L14 218", 21], ["M150 220 L172 222", 13]], extra: [{ d: "M8 232 L192 232 L192 240 L8 240Z", layer: 2 }] },
  jumper: { head: [128, 40, 18], parts: [["M120 66 C110 86 100 102 90 120", 36], ["M124 74 L158 56 L172 26", 15], ["M108 78 L76 60 L64 28", 15], ["M94 122 L136 132 L176 122", 20], ["M84 120 L52 146 L18 140", 20]], extra: [{ d: "M20 214 Q100 192 180 214 L180 226 Q100 206 20 226Z", layer: 2 }] },
  thrower: { head: [92, 46, 18], parts: [["M94 74 C98 96 102 116 102 138", 38], ["M104 84 L144 70 L172 40", 16], ["M84 86 L50 108 L28 92", 16], ["M96 142 L70 184 L36 214", 21], ["M108 142 L136 182 L134 236", 21]], dots: [[180, 26, 15, 2]] },
  knight: { head: [-50, -50, 1], parts: [], extra: [{ d: "M58 232 L148 232 L148 214 L136 204 C134 170 152 150 152 112 C152 66 122 38 92 32 L86 12 L70 36 C52 52 46 78 34 100 C28 112 38 126 52 122 L70 112 C84 112 92 106 96 98 C98 136 66 150 66 204 L58 214Z", layer: 1 }, { d: "M50 238 L156 238 L156 250 L50 250Z", layer: 2 }], dots: [[80, 66, 6, 2]] },
} satisfies Record<string, Pose>;
export type FigureName = keyof typeof POSES;
export const FIGURE_FOR: Record<string, FigureName> = {
  "team-sports": "batter", "racquet-and-board": "racquet", "track-and-field": "runner", strength: "lifter", "v-step-up": "dancer",
  "v-rhythm": "guitarist", "v-glam": "walker", "v-stand-up": "comic", "v-nukkad-natak": "actor", "non-prime": "actor", "pro-shows": "singer",
};
const BY_TITLE: [RegExp, FigureName][] = [[/cricket/i, "batter"], [/football/i, "kicker"], [/volleyball|basketball|throwball/i, "shooter"], [/kabaddi|kho/i, "raider"], [/jump/i, "jumper"], [/shot|discus/i, "thrower"], [/chess/i, "knight"], [/cappella/i, "singer"], [/classical dance/i, "dancer"]];
export const figureFor = (title: string, category: string): FigureName => BY_TITLE.find(([r]) => r.test(title))?.[1] ?? FIGURE_FOR[category] ?? "actor";
export function Figure({ name, className, style }: { name: FigureName; className?: string; style?: CSSProperties }) {
  const p: Pose = POSES[name];
  const layer = (n: 1 | 2) => (
    <g className={`fig-${n}`}>
      {n === 1 && <circle cx={p.head[0]} cy={p.head[1]} r={p.head[2]} />}
      {p.extra?.filter((e) => e.layer === n).map((e) => <path key={e.d} d={e.d} />)}
      {p.parts.filter((x) => (x[2] ?? 1) === n).map(([d, sw]) => <path key={d} d={d} className="limb" strokeWidth={sw} />)}
      {p.dots?.filter((x) => (x[3] ?? 1) === n).map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}
    </g>
  );
  return <svg viewBox="0 0 200 256" className={`figure ${className ?? ""}`} style={style} aria-hidden focusable="false">{layer(2)}{layer(1)}</svg>;
}
