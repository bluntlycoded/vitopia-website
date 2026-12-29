/** Uploaded pictures live at /media/<name>.webp, which checks who may see them and makes the size asked for. Only these widths exist, so nobody can order endless versions. */
export const WIDTHS = [96, 160, 256, 384, 640, 828, 1200, 1920, 2400] as const;
export const isUpload = (url: string) => url.startsWith("/media/");
export const uploadAt = (url: string, width: number) => `${url}${url.includes("?") ? "&" : "?"}w=${WIDTHS.find((w) => w >= width) ?? 2400}`;
