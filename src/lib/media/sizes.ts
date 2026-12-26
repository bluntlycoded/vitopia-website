/** Uploaded pictures live at /media/<name>.webp, which checks who may see them and makes the size asked for. Only these widths exist, so nobody can order endless versions. */
export const WIDTHS = [96, 160, 256, 384, 640, 828, 1200, 1920, 2400] as const;
export const isUpload = (url: string) => url.startsWith("/media/");
export const uploadAt = (url: string, width: number) => `${url}${url.includes("?") ? "&" : "?"}w=${WIDTHS.find((w) => w >= width) ?? 2400}`;
/** SQL: a picture still in the old public folder. Those on show move too: visitors get them from /media/<name>, which checks each time. One that a setting names by its old address stays. */
export const OLD_PUBLIC = "bucket = 'media' and url not like '/art/%' and not exists (select from public.theme_settings s where position(media.url in s.config::text) > 0) and not exists (select from public.site_settings s where position(media.url in s.value::text) > 0)";
