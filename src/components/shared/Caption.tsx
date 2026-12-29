/**
 * The words under a photograph, the same on every page (.pcap in shared.css): what it shows in the festival's lettering, then its day and
 * the photographer as small lit tags. "Darshan Raval, 23 Feb" with the year 2026 gives the title "Darshan Raval" and the tag "23 Feb 2026".
 */
export function Caption({ text, year, credit }: { text?: string | null; year?: number; credit?: string | null }) {
  const day = /^(.*?),\s*(\d{1,2} [A-Z][a-z]{2,8})$/.exec(text?.trim() ?? ""), title = day ? day[1] : text?.trim(), when = [day?.[2], year].filter(Boolean).join(" ");
  if (!title && !when && !credit) return null;
  return <figcaption className="pcap">{title && <b>{title}</b>}{(when || credit) && <span>{when && <i>{when}</i>}{credit && <small>Photo: {credit}</small>}</span>}</figcaption>;
}
