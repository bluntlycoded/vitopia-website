import { formatIst } from "@/lib/time";

export interface Tally { design_id: string; number: number; firsts: number; seconds: number; thirds: number; points: number; title: string; reg_no: string | null }
/** Quotes a cell, and stops a name that starts like a formula from running as one in Excel or Google Sheets. */
const cell = (v: string | number) => { const s = typeof v === "string" && /^[\s]*[=+\-@\t\r]/.test(v) ? `'${v}` : String(v); return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
/** Rows arrive in the order of the results. Designs with the same points and places share a rank. */
export function resultsCsv(round: string, rows: Tally[], turnout: { voters: number; staff: number }, now: Date, duel = false): string {
  const same = (a: Tally, b: Tally) => a.points === b.points && a.firsts === b.firsts && a.seconds === b.seconds, ranks: number[] = [];
  rows.forEach((r, i) => ranks.push(i && same(r, rows[i - 1]!) ? ranks[i - 1]! : i + 1));
  const table: (string | number)[][] = [
    ["Rank", "Design number", "Name", "Registration number", ...(duel ? ["Votes", "Points"] : ["Points", "1st choice", "2nd choice", "3rd choice", "People who picked it"])],
    ...rows.map((r, i) => [r.points ? ranks[i]! : "", r.number, r.title, r.reg_no ?? "", ...(duel ? [r.firsts, r.points] : [r.points, r.firsts, r.seconds, r.thirds, r.firsts + r.seconds + r.thirds])]),
    [], ["Round", round], ["People who voted", turnout.voters], ["Student accounts", turnout.voters - turnout.staff], ["Staff accounts", turnout.staff], ["Downloaded (IST)", formatIst(now.toISOString(), "dateTime")]];
  return "\uFEFF" + table.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n"; // the first character tells Excel that this is UTF-8
}
