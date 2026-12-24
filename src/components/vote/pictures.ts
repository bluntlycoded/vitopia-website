/** Picture widths: on the rack, in a spotlight, and in the close view. */
export const RACK = 384, SPOT = 640, CLOSE = 1200;
export const pictureUrl = (url: string, w: number) => `/_next/image?url=${encodeURIComponent(url)}&w=${w}&q=${w > 700 ? 85 : 75}`;
