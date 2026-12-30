// Draws the visitor's pass on a canvas from the same artwork as the site.
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
let art;
const load = () => (art ??= Promise.all(['pB_2k', 'hero_ball2', 'hero_girl', 'hero_dancer2', 'logo'].map(n => img(`/art/${n}.webp`)).concat(document.fonts.load('700 40px "Roboto Condensed Variable"'))));
export const TRACKS = { 'All access': '#83ebe0', Sports: '#f7b13c', Stage: '#87afe3', Vasudaikam: '#ffbe3c' };
const hash = s => { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return (h ^ (h >>> 16)) >>> 0; };
export const passId = (name, track) => { const h = hash((name || 'guest').trim().toLowerCase() + '|' + track).toString(36).toUpperCase().padStart(7, '0'); return `VIT27-${h.slice(0, 4)}-${h.slice(4, 7)}`; };

export async function drawPass(cv, { name, track }) {
  const [bg, ball, girl, dancer, logo] = await load(), W = 800, H = 1180, x = cv.getContext('2d'), id = passId(name, track), c = TRACKS[track];
  const font = (w, s) => { x.font = `${w} ${s}px "Roboto Condensed Variable", sans-serif`; };
  cv.width = W; cv.height = H; x.clearRect(0, 0, W, H); x.save(); x.beginPath(); x.roundRect(0, 0, W, H, 44); x.clip();
  const k = bg.width / 2576, cx = { Sports: 640, Vasudaikam: 1990 }[track] ?? 1288;
  x.drawImage(bg, (cx - 330) * k, 170 * k, 660 * k, 660 * k, 0, 0, W, 800);
  const put = (im, h, px, py) => { const w = im.width * h / im.height; x.drawImage(im, px - w / 2, py - h, w, h); };
  // the blocky edition's background already has its people in it
  if (import.meta.env.VITE_SKIN) ; else if (track === 'Sports') put(ball, 610, 400, 830); else if (track === 'Stage') put(girl, 590, 400, 860); else if (track === 'Vasudaikam') put(dancer, 680, 420, 850);
  else { put(ball, 500, 165, 830); put(dancer, 590, 600, 840); put(girl, 510, 385, 860); }
  let g = x.createLinearGradient(0, 560, 0, 800); g.addColorStop(0, 'rgba(14, 22, 32,0)'); g.addColorStop(1, '#0e1620'); x.fillStyle = g; x.fillRect(0, 560, W, 241); x.fillStyle = '#0e1620'; x.fillRect(0, 800, W, H - 800);
  x.drawImage(logo, 150, 34, 500, 500 * logo.height / logo.width);
  x.fillStyle = '#fff8ea'; let fs = 84; const nm = (name || 'Your name').trim(); font(800, fs); while (x.measureText(nm).width > W - 112 && fs > 34) font(800, fs -= 2);
  x.fillText(nm, 56, 858);
  x.fillStyle = c; font(700, 40); x.fillText(`${track} pass`, 56, 914);
  x.fillStyle = '#c1cede'; font(500, 30); x.fillText('19–21 February 2027', 56, 972); x.fillText('VIT-AP, Amaravati', 56, 1010);
  // a bar pattern drawn from the pass number: decorative, not a scannable code
  let s = hash(id); for (let bx = 56; bx < W - 56;) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; const bw = 3 + (s >>> 16) % 9; if ((s >>> 20) & 1) { x.fillStyle = '#fff8ea'; x.fillRect(bx, 1052, Math.min(bw, W - 56 - bx), 50); } bx += bw + 2; }
  x.fillStyle = '#c1cede'; font(600, 26); x.fillText(id, 56, 1140); x.restore();
  g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#68e6da'); g.addColorStop(1, '#ffb53c'); x.strokeStyle = g; x.lineWidth = 8; x.beginPath(); x.roundRect(4, 4, W - 8, H - 8, 41); x.stroke();
  return id;
}
