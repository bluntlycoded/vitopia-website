/** Where the visitor's light or dark choice is kept; the home page's own script (vendor/vitopia-home) uses the same name. */
export const MODE_KEY = "vitopia-theme";
export const LIGHT_BG = "#FBF5E8";
/** Runs before the page is painted, so a light-mode visitor never sees a dark flash. */
export const MODE_BOOT = `try{if(localStorage.getItem("${MODE_KEY}")==="light"){const r=document.documentElement;r.dataset.mode="light";r.classList.add("light")}}catch{}`;
