"use client";
import { AnimatePresence, motion } from "motion/react";
import { ExternalLink, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useRef, useState, useTransition, type ReactNode } from "react";
import type { Result } from "@/app/admin/actions";
import { asksFirst, canView, type Role } from "@/lib/auth/permissions";
import { ADMIN_NAV } from "./nav";

export function Sidebar({ role, portal, waiting }: { role: Role; portal: string | null; waiting: number }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return <><button type="button" className="b nav-toggle" aria-expanded={open} aria-controls="adm-nav" onClick={() => setOpen(!open)}>{open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}Sections</button>
    <nav id="adm-nav" aria-label="Admin sections" data-open={open}>{ADMIN_NAV.map((g) => { const items = g.items.filter((i) => (!i.area || canView(role, i.area)) && (!i.portal || portal)); return items.length > 0 && <div key={g.title}>{g.title && <h2>{g.title}</h2>}{items.map((i) => i.portal ? <a key={i.href} href={portal + i.href} target="_blank" rel="noopener" onClick={() => setOpen(false)}>{i.label} <ExternalLink size={14} aria-label="(opens the sports portal)" /></a> : <Link key={i.href} href={i.href} onClick={() => setOpen(false)} aria-current={path === i.href || (i.href !== "/vitapadmins" && path.startsWith(i.href + "/")) ? "page" : undefined}>{i.area === "approvals" ? <>{asksFirst(role) ? "My requests" : i.label}{waiting > 0 && <span className="count">{waiting}<span className="sr-only"> waiting</span></span>}</> : i.label}</Link>)}</div>; })}</nav></>;
}

const LookCtx = createContext(false);
/** True for a Viewer, who sees every page and gets nothing to press or fill in. The server refuses their changes as well. */
export const useViewOnly = () => useContext(LookCtx);
export const ViewOnly = ({ on, children }: { on: boolean; children: ReactNode }) => <LookCtx.Provider value={on}>{children}</LookCtx.Provider>;

const AskCtx = createContext(false);
/** True for everyone whose changes wait for a Super Admin. */
export const useAsks = () => useContext(AskCtx);
export const Asks = ({ on, children }: { on: boolean; children: ReactNode }) => <AskCtx.Provider value={on}>{children}</AskCtx.Provider>;

const ToastCtx = createContext<(r: Result) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [t, setT] = useState<(Result & { key: number }) | null>(null);
  const timer = useRef(0);
  const show = useCallback((r: Result) => { clearTimeout(timer.current); setT({ ...r, key: Date.now() }); timer.current = window.setTimeout(() => setT(null), r.ok ? 5000 : 9000); }, []);
  return <ToastCtx.Provider value={show}>{children}<div className="toasts" role="status" aria-live="polite"><AnimatePresence>{t && <motion.p key={t.key} className={t.ok ? "good" : "bad"} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{t.message}</motion.p>}</AnimatePresence></div></ToastCtx.Provider>;
}

/** Runs a server action, reports the result and refreshes the page. Anything hard to undo asks first. A Viewer does not get the button. */
export function ActionButton({ run, children, confirm, className = "", then, disabled }: { run: () => Promise<Result>; children: ReactNode; confirm?: { title: string; body: string; yes: string }; className?: string; then?: string; disabled?: boolean }) {
  const [busy, start] = useTransition();
  const toast = useToast(), router = useRouter(), dialog = useRef<HTMLDialogElement>(null), look = useViewOnly(), asks = useAsks();
  const go = () => start(async () => {
    dialog.current?.close();
    try { const r = await run(); toast(r); if (r.ok) { if (then) router.push(then); router.refresh(); } } catch { toast({ ok: false, message: "The server did not answer. Try again." }); }
  });
  if (look) return null;
  return <><button type="button" className={`b ${className}`} disabled={busy || disabled} onClick={() => (confirm ? dialog.current?.showModal() : go())}>{children}</button>
    {confirm && <dialog ref={dialog} className="ask"><h2>{confirm.title}</h2><p>{confirm.body}{asks && " A Super Admin has to approve this first."}</p><div className="row"><button type="button" className="b" onClick={() => dialog.current?.close()}>Cancel</button><button type="button" className={`b ${className.includes("danger") ? "danger" : "main"}`} onClick={go}>{confirm.yes}</button></div></dialog>}</>;
}
