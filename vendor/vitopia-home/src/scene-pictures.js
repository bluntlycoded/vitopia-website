/* The pictures of the first screen, in a file of their own so that the thread can ask for them while the 3D is still on its way (thread-worker.js).
   small: phones and small laptops, where the people stand less than 600 dots tall or wide: their copies are smaller (scripts/pictures-avif.mjs). */
import { castOf } from './people-looks.js';
// browsers keep a picture for a day under its name: a redrawn one gets a new name, so that nobody sees the old one in the new scene
const FILE = { ball: 'hero_ball2', girl: 'hero_girl', dancer: 'hero_dancer2' };
export const PICTURES = (small, look = 1) => ({ cast: castOf(look).map(k => `${FILE[k]}${small ? '_m' : ''}`), wide: small ? 'night_2k' : 'night', up: 'night-up' });
export const HOW = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
