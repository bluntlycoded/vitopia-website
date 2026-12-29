import "server-only";
/**
 * Where people can report a weakness (RFC 9116). The address is the owner's decision, so it stands in SECURITY_CONTACT (mailto:... or https://...)
 * and never in the code. Without it, or once the date is over, the file does not exist: a contact nobody reads is worse than none.
 */
const EXPIRES = "2027-06-30T18:30:00.000Z"; // look at the contact again before this date, then move it on, by less than a year
export function disclosure(now = Date.now()): { contact: string; site: string } | null {
  const contact = process.env.SECURITY_CONTACT?.trim() ?? "", site = process.env.SITE_URL?.trim() ?? "";
  if (!/^(mailto:[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}|https:\/\/[^\s<>]+)$/i.test(contact) || !/^https?:\/\//.test(site) || now >= Date.parse(EXPIRES)) return null;
  return { contact, site: new URL(site).origin };
}
const text = (body: string | null) => new Response(body ?? "Not found", { status: body ? 200 : 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": body ? "public, max-age=3600" : "no-store" } });
export const securityTxt = (now?: number) => { const d = disclosure(now); return text(d && [`Contact: ${d.contact}`, `Expires: ${EXPIRES}`, "Preferred-Languages: en", `Canonical: ${d.site}/.well-known/security.txt`, `Policy: ${d.site}/.well-known/security-policy.txt`, ""].join("\n")); };
export const policyTxt = (now?: number) => { const d = disclosure(now); return text(d && `Reporting a weakness in the VITopia website

Write to: ${d.contact}

Please tell us
- the address of the page, what you did, and what happened;
- how we can see it for ourselves.

Please do not
- open, change, copy or delete information about other people. If you come across some, stop there and tell us;
- slow the website down, send floods of requests, or guess passwords;
- try to trick students, volunteers or staff, or send them messages;
- make the weakness public before we have had time to repair it.

Automated scanning, and any test of the sign-ins, the vote or the registrations, needs our written permission first.
We read every report. There is no reward programme.
`); };
