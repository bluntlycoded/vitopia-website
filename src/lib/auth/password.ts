import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const derive = (pw: string, salt: Buffer, p: number) =>
  new Promise<Buffer>((ok, no) => scrypt(pw, salt, 64, { N: 16384, r: 8, p }, (e, k) => (e ? no(e) : ok(k))));
const WORK = 5; // the "p" of scrypt that goes with this N and r

/** "p5:salt:hash". Older ones have no first part and were made with p = 1. */
export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  return `p${WORK}:${salt.toString("hex")}:${(await derive(pw, salt, WORK)).toString("hex")}`;
}
/** No password matches this one, and checking it takes as long as any other. For an address that nobody has. */
export const NOBODY = `p${WORK}:${"0".repeat(32)}:${"0".repeat(128)}`;
export async function verifyPassword(pw: string, stored: string): Promise<boolean> {
  const m = /^(?:p(\d{1,2}):)?([0-9a-f]{32}):([0-9a-f]{128})$/.exec(stored);
  if (!m) return false;
  const expected = Buffer.from(m[3]!, "hex");
  return timingSafeEqual(expected, await derive(pw, Buffer.from(m[2]!, "hex"), Number(m[1] ?? 1)));
}
