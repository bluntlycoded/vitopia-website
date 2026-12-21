/** One layout for the drawn title and the 3D title, in units where a capital is 1.7 tall and y goes up from the baseline. */
export const BOX = { word: { w: 7.4, x: -0.05 }, year: { w: 2.2, x: -0.05 }, top: 1.95, bottom: -0.62 } as const;
export const X = { V: 0, I: 1.36, T: 1.92, o: 3.24, p: 4.5, i: 5.68, a: 6.16, two: 0, seven: 1.1 } as const;
type P = readonly [number, number];
/** The 2 is a running track: a bend and a back straight, then the home straight. */
export const TRACK: P[] = [[0.17, 1.12], [0.2, 1.33], [0.33, 1.48], [0.5, 1.53], [0.68, 1.46], [0.78, 1.28], [0.74, 1.06], [0.6, 0.82], [0.42, 0.56], [0.24, 0.32], [0.15, 0.19]];
/** The 7 is a garland. */
export const GARLAND: P[] = [[0.1, 1.55], [0.27, 1.52], [0.44, 1.51], [0.61, 1.52], [0.79, 1.55], [0.72, 1.36], [0.65, 1.18], [0.58, 1.0], [0.51, 0.82], [0.45, 0.64], [0.4, 0.46], [0.36, 0.28], [0.33, 0.11]];
