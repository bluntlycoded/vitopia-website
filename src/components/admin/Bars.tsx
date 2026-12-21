"use client";
import { useState } from "react";
/** Daily totals: one series, one hue, no legend. The table underneath carries the same numbers. */
export function DailyBars({ data, unit }: { data: { day: string; label: string; n: number }[]; unit: string }) {
  const [on, setOn] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.n), 1), W = 720, H = 180, step = W / data.length;
  const top = [1, 2, 5].flatMap((m) => [1, 10, 100, 1000, 10000, 100000].map((p) => m * p)).sort((a, b) => a - b).find((t) => t >= max) ?? max;
  return <figure className="chart"><div className="plot"><svg viewBox={`0 -14 ${W + 44} ${H + 38}`} role="img" aria-label={`${unit} per day, highest ${max.toLocaleString("en-IN")}`}>
      {[0, 0.5, 1].map((t) => (top * t) % 1 === 0 && <g key={t}><line x1="0" x2={W} y1={H - H * t} y2={H - H * t} className="grid" /><text x={W + 8} y={H - H * t + 4}>{(top * t).toLocaleString("en-IN")}</text></g>)}
      {data.map((d, i) => { const h = (d.n / top) * H, w = Math.min(step - 2, 24), x = i * step + (step - w) / 2, r = Math.min(4, h); return <g key={d.day} onPointerEnter={() => setOn(i)} onPointerLeave={() => setOn(null)}><rect x={i * step} y="0" width={step} height={H} fill="transparent" />{h > 0 && <path className={on === i ? "bar on" : "bar"} d={`M${x} ${H} V${H - h + r} Q${x} ${H - h} ${x + r} ${H - h} H${x + w - r} Q${x + w} ${H - h} ${x + w} ${H - h + r} V${H}Z`} />}</g>; })}
      {data.map((d, i) => i % 7 === 0 && <text key={d.day} x={i * step} y={H + 18}>{d.label}</text>)}</svg>
    {on !== null && data[on] && <p className="tip" style={{ left: `${((on + 0.5) * step * 100) / (W + 44)}%` }}><b>{data[on].n.toLocaleString("en-IN")}</b> {data[on].label}</p>}</div>
    <details><summary>Show as a table</summary><table><thead><tr><th scope="col">Day</th><th scope="col">{unit}</th></tr></thead><tbody>{data.map((d) => <tr key={d.day}><td>{d.label}</td><td>{d.n}</td></tr>)}</tbody></table></details></figure>;
}
