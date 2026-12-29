/* The pictures of the first screen, in a file of their own so that the thread can ask for them while the 3D is still on its way (thread-worker.js).
   small: phones and small laptops, where the people stand less than 600 dots tall or wide: their copies are smaller (scripts/pictures-avif.mjs). */
import { castOf } from './people-looks.js';
export const PICTURES = (small, look = 1) => ({ cast: castOf(look).map(k => `hero_${k}${small ? '_m' : ''}`), wide: small ? 'night_2k' : 'night', up: 'night-up' });
export const HOW = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
