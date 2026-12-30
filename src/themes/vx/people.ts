/**
 * The three people in front of the painting on the home page. Change this number to change them; nothing else has to be built or edited.
 * 1 Night lights, 2 Neon outlines, 3 Dance-floor silhouettes, 4 Two-colour poster, 5 Laser sweep,
 * 6 Comic dots, 7 Hologram, 8 Gold ink, 9 Two people (the dancer is left out), 10 Nobody.
 * Night lights again, standing elsewhere: 11 Open middle, 12 Dancer in the middle, 13 Front row, 14 Small group on the lawn, 15 All to the right
 */
export const PEOPLE: number = 1;
/** Browsers keep a picture for a day under its name, so the still of look 1 has a new name since its hands were redrawn. */
const FILE = PEOPLE === 1 ? "1b" : String(PEOPLE);
/** The still painting, for the moment before the 3D and for devices without it, shows the same look. */
export const stills = (html: string) => html.replaceAll("/art/night-wide.", `/art/people/${FILE}-wide.`).replaceAll("/art/night-tall.", `/art/people/${FILE}-tall.`);
