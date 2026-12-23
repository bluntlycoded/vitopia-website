"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { scanTicket, undoScan, type Scan } from "@/app/admin/actions";
import { formatIst } from "@/lib/time";
import { ActionButton } from "./Chrome";

type Read = (v: HTMLVideoElement) => Promise<string | null>;
// A ticket is read again only after it has been out of view for three seconds. Otherwise one left in front
// of the camera would be scanned over and over, or checked straight back in after an undo.
/** Uses the phone's own reader where there is one, and a small bundled one elsewhere (iPhone, most computers). */
async function reader(): Promise<Read> {
  const Native = (window as unknown as { BarcodeDetector?: { new (o: object): { detect(v: HTMLVideoElement): Promise<{ rawValue: string }[]> }; getSupportedFormats(): Promise<string[]> } }).BarcodeDetector;
  if (Native && (await Native.getSupportedFormats().catch(() => [] as string[])).includes("qr_code")) { const d = new Native({ formats: ["qr_code"] }); return async (v) => (await d.detect(v))[0]?.rawValue ?? null; }
  const { default: jsQR } = await import("jsqr"), canvas = document.createElement("canvas"), ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  return async (v) => { const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight)); canvas.width = v.videoWidth * k; canvas.height = v.videoHeight * k; ctx.drawImage(v, 0, 0, canvas.width, canvas.height); return jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)?.data ?? null; };
}
const TITLE = { valid: "Valid", used: "Already used", invalid: "Not valid" };
export function Scanner() {
  const video = useRef<HTMLVideoElement>(null), last = useRef({ code: "", at: 0 }), [on, setOn] = useState(false), [busy, setBusy] = useState(false), [problem, setProblem] = useState(""), [scan, setScan] = useState<Scan | null>(null);
  const check = useCallback(async (code: string) => {
    setBusy(true); setProblem("");
    const r = await scanTicket(code).catch(() => null);
    setBusy(false);
    if (r) { setScan(r); navigator.vibrate?.(r.result === "valid" ? 80 : [80, 60, 80]); } else setProblem("No answer from the server, so this ticket has not been checked. Take it away from the camera for three seconds, then show it again.");
  }, []);
  const looking = on && !scan && !busy;
  useEffect(() => {
    if (!on) return;
    let stream: MediaStream | null = null, stop = false; const el = video.current;
    (async () => {
      try {
        if (!navigator.mediaDevices) throw new Error("none");
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false });
        if (stop) return stream.getTracks().forEach((t) => t.stop());
        if (el) { el.srcObject = stream; await el.play(); }
      } catch (e) { if (!stop) { setOn(false); setProblem((e as Error).name === "NotAllowedError" ? "The camera is blocked. Allow it in your browser’s settings for this site, or type the code." : "No camera could be started. Type the code instead."); } }
    })();
    return () => { stop = true; stream?.getTracks().forEach((t) => t.stop()); if (el) el.srcObject = null; };
  }, [on]);
  useEffect(() => {
    if (!looking) return;
    let stop = false, timer = 0;
    (async () => { const read = await reader(); const tick = async () => { const v = video.current; if (stop) return; const code = v && v.readyState >= 2 && v.videoWidth ? await read(v).catch(() => null) : null; if (stop) return; const again = code === last.current.code && Date.now() - last.current.at < 3000; if (code) last.current = { code, at: Date.now() }; if (code && !again) void check(code); else timer = window.setTimeout(tick, 150); }; void tick(); })();
    return () => { stop = true; clearTimeout(timer); };
  }, [looking, check]);
  const typed = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const form = e.currentTarget, code = String(new FormData(form).get("code")); form.reset(); setScan(null); void check(code); };
  return <div className="scan">
    <div className="scan-cam" data-on={on}><video ref={video} playsInline muted aria-label="Camera view" />{!on && <button type="button" className="b main" onClick={() => { setScan(null); setProblem(""); setOn(true); }}>Start the camera</button>}
      {scan && <section className="scan-result" data-result={scan.result} role="alert"><h2>{TITLE[scan.result]}</h2><p>{scan.message}</p>{scan.name && <dl><div><dt>Player</dt><dd>{scan.name}</dd></div><div><dt>Sport</dt><dd>{scan.sport}</dd></div>{scan.team && <div><dt>Team</dt><dd>{scan.team}</dd></div>}<div><dt>Campus</dt><dd>{scan.campus}</dd></div><div><dt>College ID</dt><dd>{scan.college_number}</dd></div>{scan.result === "used" && scan.used_at && <div><dt>Used</dt><dd>{formatIst(scan.used_at, "dateTime")}{scan.used_by && `, by ${scan.used_by}`}</dd></div>}</dl>}
        <div className="row"><button type="button" className="b" onClick={() => setScan(null)} autoFocus>Scan the next ticket</button>{scan.ticket && scan.result !== "invalid" && <ActionButton run={async () => { const r = await undoScan(scan.ticket!); if (r.ok) setScan(null); return r; }} confirm={{ title: "Undo this check-in?", body: "The ticket can then be used again.", yes: "Undo" }}>Undo check-in</ActionButton>}</div></section>}</div>
    {on && <button type="button" className="b" onClick={() => setOn(false)}>Stop the camera</button>}
    {busy && <p role="status">Checking</p>}{problem && <p className="note bad" role="alert">{problem}</p>}
    <form className="tools" onSubmit={typed}><label>Or type the code under the QR<input name="code" required autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="XXXX-XXXX-XXXX-XXXX" maxLength={40} /></label><button className="b" disabled={busy}>Check code</button></form>
  </div>;
}
