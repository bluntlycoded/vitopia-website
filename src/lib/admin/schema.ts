import { z } from "zod";
import { istToUtc } from "@/lib/time";
import { isSafeLink, parsePortalUrl } from "@/lib/validation/portal-url";
import { REGISTRATION_FIELDS, type Field } from "./resources";

export type FormValues = Record<string, string | boolean>;
const uuid = z.uuid("Choose one from the list");
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const slugify = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);

function fieldSchema(f: Field): z.ZodType {
  const need = `${f.label} is needed`;
  switch (f.type) {
    case "bool": return z.boolean();
    case "select": return z.enum(f.options!.map((o) => o.value) as [string, ...string[]], "Choose one from the list");
    case "ref": case "media": return f.required ? z.string().min(1, need).pipe(uuid) : z.union([z.literal("").transform(() => null), uuid]);
    case "number": return z.string().trim().refine((v) => (v === "" ? !f.required : /^-?\d+$/.test(v)), f.required ? need : "Use a whole number").transform((v) => (v === "" ? (f.name === "sort" ? 0 : null) : Number(v)))
      .refine((v) => v === null || (v >= (f.min ?? 0) && v <= (f.max ?? 99999)), `Use a number from ${f.min ?? 0} to ${f.max ?? 99999}`);
    case "datetime": return z.string().refine((v) => (v === "" ? !f.required : istToUtc(v) !== null), f.required ? need : "That date does not exist").transform((v) => (v === "" ? null : istToUtc(v)));
    case "slug": return z.string().trim().min(1, need).max(f.max ?? 100).regex(SLUG, "Use lowercase letters, numbers and single hyphens");
    case "link": return z.string().trim().max(f.max ?? 500, "That link is too long").refine(isSafeLink, "Use an https:// link or a path on this site");
    case "email": return z.union([z.literal(""), z.email("That email address looks incomplete")]);
    default: { const s = z.string().trim().max(f.max ?? 500, `Keep this under ${f.max ?? 500} characters`); return f.required ? s.min(f.min ?? 1, need) : s; }
  }
}
/** One schema, used by the form in the browser and again on the server. */
export function schemaFor(fields: Field[]) {
  const has = (n: string) => fields.some((f) => f.name === n);
  return z.object(Object.fromEntries(fields.map((f) => [f.name, fieldSchema(f)]))).superRefine((v, ctx) => {
    const x = v as Record<string, unknown>;
    if (has("ends_at") && x.starts_at && x.ends_at && String(x.ends_at) < String(x.starts_at)) ctx.addIssue({ code: "custom", path: ["ends_at"], message: "This is before the start" });
    if (has("dates_confirmed") && x.dates_confirmed && !x.starts_at) ctx.addIssue({ code: "custom", path: ["starts_at"], message: "Add the first day before confirming the dates" });
    if (has("dates_tentative") && x.dates_tentative && !x.dates_confirmed && !x.starts_at) ctx.addIssue({ code: "custom", path: ["starts_at"], message: "Add the first day before showing the dates" });
  });
}
export const registrationSchema = schemaFor(REGISTRATION_FIELDS).superRefine((v, ctx) => {
  const x = v as Record<string, unknown>;
  if (x.url && !parsePortalUrl(String(x.url))) ctx.addIssue({ code: "custom", path: ["url"], message: "Registration links must be on https://events.vitap.ac.in" });
  if (x.opens_at && x.closes_at && String(x.closes_at) <= String(x.opens_at)) ctx.addIssue({ code: "custom", path: ["closes_at"], message: "This is before registration opens" });
  if (x.status === "scheduled" && !x.opens_at) ctx.addIssue({ code: "custom", path: ["opens_at"], message: "Add the opening time" });
});
export const emptyValues = (fields: Field[], over: FormValues = {}): FormValues => Object.fromEntries(fields.map((f) => [f.name, over[f.name] ?? f.initial ?? (f.type === "bool" ? false : f.type === "select" ? f.options![0]!.value : "")]));
