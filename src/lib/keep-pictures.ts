/**
 * Pictures are only to be looked at: no menu to save one, no long press, no dragging one out. Links and texts keep their own menus.
 * It stops the ordinary ways of saving; a browser cannot stop a screenshot, or someone who reads the page's own files.
 * The home page (vendor/vitopia-home), the website around it and the voting page all use this one. Returns a function that ends it.
 */
export function keepPictures(doc: Document): () => void {
  const PICTURE = "img, picture, canvas, video, svg image";
  const isPicture = (e: Event) => {
    const t = e.target as Element | null; if (!t || t.nodeType !== 1 || t.closest("input, textarea, [contenteditable]")) return false;
    // the picture itself, what lies over it in the same link, button or figure, or a picture drawn as a background
    return t.matches(PICTURE) || !!t.closest("a, button, figure, li, summary")?.querySelector(PICTURE) || getComputedStyle(t).backgroundImage.includes("url(");
  };
  const stop = (e: Event) => { if (isPicture(e)) e.preventDefault(); };
  doc.addEventListener("contextmenu", stop); doc.addEventListener("dragstart", stop);
  return () => { doc.removeEventListener("contextmenu", stop); doc.removeEventListener("dragstart", stop); };
}
