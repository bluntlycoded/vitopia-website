export const CAMPUS_DOMAINS = ["vitap.ac.in", "vitapstudent.ac.in"];
/** Exactly name@one-of-those: no subdomains, no look-alikes. */
export function isCampusEmail(email: string | null | undefined): boolean {
  const parts = (email ?? "").trim().toLowerCase().split("@");
  return parts.length === 2 && !!parts[0] && CAMPUS_DOMAINS.includes(parts[1]!);
}
