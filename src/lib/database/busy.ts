/** The mark on an error that means only "the database has no room right now". Next.js passes it on to the browser, where the page then shows the counter (components/shared/Busy.tsx). */
export const BUSY = "vitopia-busy";
const NO_ANSWER = new Set(["CONNECT_TIMEOUT", "CONNECTION_CLOSED", "CONNECTION_DESTROYED", "CONNECTION_ENDED", "ECONNRESET", "ECONNREFUSED", "EPIPE", "ETIMEDOUT", "53300", "53200", "57P01", "57P03", "57P05"]);
/** No room, or a line that was cut: nothing was asked yet, so asking again is safe. */
export const noAnswer = (e: unknown) => NO_ANSWER.has(String((e as { code?: unknown } | null)?.code));

let trouble = 0;
/** True for a minute after the database had no room for this server. What can be left out is left out then, such as counting page views. */
export const struggling = () => Date.now() - trouble < 60_000;

/** Tries to begin again when the line fails before the work has started; never once it has. Gives up after three tries or six seconds. */
export async function patiently<T>(work: (started: () => void) => Promise<T>, pause = (n: number) => new Promise<void>((r) => setTimeout(r, 120 * n + Math.random() * 250))): Promise<T> {
  const since = Date.now();
  for (let n = 1; ; n++) {
    let begun = false;
    try { return await work(() => { begun = true; }); }
    catch (e) {
      if (!noAnswer(e)) throw e;
      if (begun || n === 3 || Date.now() - since > 6000) { trouble = Date.now(); throw Object.assign(e as Error, { digest: BUSY }); }
      await pause(n);
    }
  }
}
