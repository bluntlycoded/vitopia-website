"use client";
import { Monitor, Smartphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
/** The real site in a scaled frame, so what you see here is what visitors get. */
export function ThemeFrame({ slug, name, stamp, path = "" }: { slug: string; name: string; stamp: string; path?: string }) {
  const [phone, setPhone] = useState(false), [scale, setScale] = useState(0.3);
  const box = useRef<HTMLDivElement>(null);
  const [w, h] = phone ? [390, 780] : [1360, 850];
  useEffect(() => { const el = box.current!; const ro = new ResizeObserver(() => setScale(phone ? Math.min(el.clientWidth / w, el.clientHeight / h) : el.clientWidth / w)); ro.observe(el); return () => ro.disconnect(); }, [phone, w, h]);
  return <div className="frame"><div className="viewport" ref={box} data-phone={phone}><iframe name="theme-thumb" key={stamp + phone} title={`${name} preview, ${phone ? "phone" : "computer"}`} src={`/preview/${slug}${path}`} loading="lazy" tabIndex={-1} style={{ width: w, height: h, transform: `scale(${scale})` }} /></div>
    <div className="seg" role="group" aria-label={`${name} preview size`}><button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}><Monitor size={16} aria-hidden />Computer</button><button type="button" aria-pressed={phone} onClick={() => setPhone(true)}><Smartphone size={16} aria-hidden />Phone</button></div></div>;
}
