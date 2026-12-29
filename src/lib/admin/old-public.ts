import { SQL } from "@/lib/database/query";
/** A picture still in the old public folder. Those on show move too: visitors get them from /media/<name>, which checks each time. One that a setting names by its old address stays. */
export const OLD_PUBLIC = SQL`bucket = 'media' and url not like '/art/%' and not exists (select from public.theme_settings s where position(media.url in s.config::text) > 0) and not exists (select from public.site_settings s where position(media.url in s.value::text) > 0)`;
