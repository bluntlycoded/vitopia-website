"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { closeGoogleSession } from "@/lib/auth/google-session";
import { clientIp, DOWN, guard, limit } from "@/lib/auth/rate-limit";
import { getUser } from "@/lib/auth/session";
import { asUser } from "@/lib/database/client";
import { backend } from "@/lib/env";
import { asPublic } from "@/lib/database/client";
import { endSession, organiserSignIn } from "@/lib/auth/sign-in";
import { portalUrl } from "@/lib/portal";
import { SQL, type Query } from "@/lib/database/query";

export interface Reply { ok: boolean; message: string; fields?: Record<string, string>; code?: string; sent?: boolean }
const bad = (message: string, fields?: Record<string, string>): Reply => ({ ok: false, message, fields });
const TEN_MINUTES = 600;
/** These actions answer only on the portal's own address, never through the public website. */
const here = async () => !!portalUrl() && /^\/portal(\/|$)/.test((await headers()).get("x-vitopia-path") ?? ""); // set by the proxy
const ELSEWHERE = bad("Open the sports portal to do this.");
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const emailOf = (f: FormData) => z.email().max(200).safeParse(text(f, "email").toLowerCase());

/** The database makes every decision; this only passes on its answer in plain words. */
async function change(message: string, call: Query, params: unknown[] = []): Promise<Reply> {
  if (!(await here())) return ELSEWHERE;
  const user = await getUser();
  if (!user) return bad("You have been signed out. Reload the page and sign in again.");
  if (!(await limit(`sports:${user.id}`, 60, TEN_MINUTES))) return bad("That is a lot of changes. Wait a few minutes.");
  try { await asUser(user.id, (q) => q(SQL`select app.${call}`, params)); revalidatePath("/", "layout"); return { ok: true, message }; }
  catch (e) {
    const { code, message: why = "" } = e as { code?: string; message?: string };
    if (code === "22023") return bad(why);
    if (code === "42501") return bad("Only the captain can do that.");
    if (["23514", "22P02", "22007", "22008"].includes(code ?? "")) return bad("One of those details does not look right. Check them and try again.");
    console.error(e);
    return bad("That did not save. Try again.");
  }
}

/* ---------- sign in ---------- */
export async function sendCode(f: FormData): Promise<Reply> {
  if (!(await here())) return ELSEWHERE;
  const email = emailOf(f);
  if (!email.success) return bad("Enter your email address.", { email: "This address looks incomplete" });
  const may = await guard([`code-ip:${clientIp(await headers())}`, 200, TEN_MINUTES], [`code:${email.data}`, 4, TEN_MINUTES]);
  if (may !== "ok") return bad(may === "down" ? DOWN : "Too many codes. Wait ten minutes, then try again.");
  const [allowed] = await asPublic((sql) => sql<{ ok: boolean }>(SQL`select app.may_register($1) as ok`, [email.data]));
  if (!allowed?.ok) return bad("This email address is not approved for registration. Use your campus email, or ask the organisers to add yours.");
  if (backend() === "local") {
    const code = await (await import("@/lib/auth/local")).localSendCode(email.data);
    return code ? { ok: true, sent: true, message: "Enter the code below.", code } : bad("Organisers sign in with their password. Use another email address to play.");
  }
  return await (backend() === "aws" ? (await import("@/lib/auth/aws")).awsSendCode(email.data) : (await import("@/lib/auth/supabase")).supabaseSendCode(email.data)) ? { ok: true, sent: true, message: `We sent a code to ${email.data}.` } : bad("The code could not be sent. Wait a minute, then try again.");
}
export async function verifyCode(f: FormData): Promise<Reply> {
  if (!(await here())) return ELSEWHERE;
  const email = emailOf(f), code = text(f, "code").replace(/\s/g, "");
  if (!email.success || !/^\d{6,8}$/.test(code)) return bad("Enter the numbers from the email.");
  const may = await guard([`verify-ip:${clientIp(await headers())}`, 300, TEN_MINUTES], [`verify:${email.data}`, 10, TEN_MINUTES]);
  if (may !== "ok") return bad(may === "down" ? DOWN : "Too many tries. Wait ten minutes, then ask for a new code.");
  const ok = backend() === "local" ? await (await import("@/lib/auth/local")).localVerifyCode(email.data, code) : backend() === "aws" ? await (await import("@/lib/auth/aws")).awsVerifyCode(email.data, code) : await (await import("@/lib/auth/supabase")).supabaseVerifyCode(email.data, code);
  if (!ok) return bad("That code is wrong or has expired.");
  await closeGoogleSession(); // the account just signed in to is the one in use
  revalidatePath("/", "layout");
  return { ok: true, message: "Signed in." };
}
export async function leave(): Promise<Reply> {
  await endSession();
  revalidatePath("/", "layout");
  return { ok: true, message: "Signed out." };
}

// No redirect() in these: the server would fetch the next page from its own address, which is the public website.
export async function staffSignIn(_: Reply | null, f: FormData): Promise<Reply> {
  if (!(await here())) return ELSEWHERE;
  const wrong = await organiserSignIn(f, "sports");
  if (wrong) return bad(wrong);
  return { ok: true, message: "Signed in." };
}
export async function staffSignOut() { await endSession(); }

/* ---------- my details ---------- */
const phone = z.string().transform((v) => v.replace(/[\s-]/g, "")).pipe(z.string().regex(/^\+?\d{10,13}$/, "Enter a 10-digit phone number"));
const details = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80), phone,
  dob: z.iso.date("Enter your date of birth"), gender: z.enum(["male", "female", "other"], "Choose one"), side: z.enum(["men", "women"], "Choose one"),
  campus: z.uuid("Choose your campus"), number: z.string().trim().min(2, "Enter the number on your college ID card").max(40),
  guardianName: z.string().trim().max(80), guardianPhone: z.union([z.literal(""), phone]), guardian: z.boolean(), agree: z.literal(true, "We need your agreement to register you"),
});
const NOWHERE = "00000000-0000-4000-8000-000000000000"; // stands in while the database adds the new university
export async function saveDetails(f: FormData): Promise<Reply> {
  const gender = text(f, "gender"), other = text(f, "campus") === "other", college = text(f, "college").slice(0, 130);
  if (other && college.length < 4) return bad("Some details need attention.", { college: "Type the full name of your university" });
  const p = details.safeParse({ name: text(f, "name"), phone: text(f, "phone"), dob: text(f, "dob"), gender, side: gender === "male" ? "men" : gender === "female" ? "women" : text(f, "side"), campus: other ? NOWHERE : text(f, "campus"), number: text(f, "number"), guardianName: text(f, "guardianName"), guardianPhone: text(f, "guardianPhone"), guardian: f.get("guardian") === "on", agree: f.get("agree") === "on" });
  if (!p.success) return bad("Some details need attention.", Object.fromEntries(p.error.issues.map((i) => [String(i.path[0] ?? ""), i.message]).reverse()));
  const d = p.data;
  return change("Your details are saved.", SQL`save_member($1,$2,$3::date,$4,$5,case when $11 = '' then nullif($6,'')::uuid else app.add_my_campus($11) end,$7,$8,$9,$10)`, [d.name, d.phone, d.dob, d.gender, d.side, other ? "" : d.campus, d.number, d.guardianName, d.guardianPhone, d.guardian, other ? college : ""]);
}
export async function removeDetails(): Promise<Reply> { return change("Your details are deleted.", SQL`delete_member()`); }

/* ---------- entries ---------- */
export async function enterSport(f: FormData): Promise<Reply> { return change(text(f, "name") ? "Your team is ready. Share its code with your players." : "Your entry is sent to the coordinator.", SQL`enter_sport($1::uuid,$2,$3)`, [text(f, "event"), text(f, "name"), text(f, "payment").slice(0, 80)]); }
export async function joinTeam(f: FormData): Promise<Reply> {
  const user = await getUser();
  if (user && !(await limit(`join:${user.id}`, 10, TEN_MINUTES))) return bad("Too many tries. Check the code with your captain and wait a few minutes.");
  return change("You are in the team.", SQL`join_team($1)`, [text(f, "code").slice(0, 40)]);
}
export async function answerInvite(entry: string, accept: boolean): Promise<Reply> { return change(accept ? "You are in the team." : "Invitation declined.", SQL`answer_invite($1::uuid,$2)`, [entry, accept === true]); }
export async function invitePlayer(entry: string, f: FormData): Promise<Reply> {
  const email = emailOf(f);
  return email.success ? change("If that person has registered from your campus and side, your invitation is now on their page.", SQL`invite_to_team($1::uuid,$2)`, [entry, email.data]) : bad("That email address looks incomplete.");
}
export async function removePlayer(entry: string, member: string): Promise<Reply> { return change("Removed from the team.", SQL`remove_from_team($1::uuid,$2::uuid)`, [entry, member]); }
export async function leaveTeam(entry: string): Promise<Reply> { const user = await getUser(); return change("You have left the team.", SQL`remove_from_team($1::uuid,$2::uuid)`, [entry, user?.id ?? null]); }
export async function submitTeam(entry: string, f: FormData): Promise<Reply> { return change("Your team is sent to the coordinator.", SQL`submit_team($1::uuid,$2)`, [entry, text(f, "payment").slice(0, 80)]); }
export async function withdrawEntry(entry: string): Promise<Reply> { return change("Entry withdrawn.", SQL`withdraw_entry($1::uuid)`, [entry]); }
