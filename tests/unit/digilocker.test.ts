import { createHash } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, it } from "vitest";
import { authorizeUrl, identify, newAttempt, readIdentity } from "@/lib/digilocker";
import { sizeHint } from "@/lib/sports/size";
// A stand-in that follows the published Requester API v1.12. It is not DigiLocker: only the real service can prove the real connection.
let base = "", asked: URLSearchParams | null = null; const reply = { digilockerid: "123e4567-e89b-12d3-a456-426655440000", name: "Sample Player", dob: "31122004", gender: "F", eaadhaar: "Y" };
const server = createServer((q, r) => { let b = ""; q.on("data", (d) => (b += d)); q.on("end", () => { asked = new URLSearchParams(b); r.writeHead(asked.get("code") === "good" ? 200 : 400, { "Content-Type": "application/json" }); r.end(JSON.stringify(asked.get("code") === "good" ? { access_token: "t", ...reply } : { error: "invalid_grant" })); }); });
beforeAll(() => new Promise<void>((ok) => server.listen(0, "127.0.0.1", () => { base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`; ok(); })));
afterAll(() => { server.close(); });
it("asks for sign-in only, with a proof key", () => {
  const a = newAttempt(), u = new URL(authorizeUrl({ id: "app", secret: "hidden", base: "https://dl.test/public" }, "https://site.test/cb", a));
  expect(u.pathname).toBe("/public/oauth2/1/authorize"); expect(u.searchParams.get("code_challenge")).toBe(createHash("sha256").update(a.verifier).digest("base64url")); expect(u.searchParams.get("state")).toBe(a.state);
  expect(u.toString()).not.toContain("hidden"); expect(u.toString()).not.toContain(a.verifier); expect(a.verifier.length).toBeGreaterThanOrEqual(43); expect(u.searchParams.has("req_doctype")).toBe(false);
});
it("swaps the code for an identity and keeps no DigiLocker ID", async () => {
  const app = { id: "app", secret: "s", base }, who = await identify(app, "https://site.test/cb", "good", "v");
  expect(who).toMatchObject({ name: "Sample Player", dob: "2004-12-31", gender: "female" }); expect(JSON.stringify(who)).not.toContain(reply.digilockerid); expect(asked!.get("code_verifier")).toBe("v");
  expect(await identify(app, "https://site.test/cb", "bad", "v")).toBeNull();
});
it("treats a broken reply as not verified", () => { for (const x of [{}, { ...reply, dob: "31022004" }, { ...reply, dob: "2004-12-31" }, { ...reply, gender: "" }, { ...reply, name: " " }, { ...reply, digilockerid: "" }]) expect(readIdentity(x)).toBeNull(); });
it("reads team sizes from the event page", () => { expect([sizeHint("solo", ""), sizeHint("team", "15 players"), sizeHint("team", "Pair"), sizeHint("team", "Relay team"), sizeHint("team", "8 to 12 players"), sizeHint("team", "")]).toEqual([[1, 1], [15, 15], [2, 2], [4, 4], [8, 12], [2, 15]]); });
