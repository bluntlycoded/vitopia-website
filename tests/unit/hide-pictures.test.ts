// Moving an older picture to the private folder: the public copy may go only when the private one is there, the same, and in use.
import { beforeEach, expect, it, vi } from "vitest";
const boxes: Record<string, Map<string, Buffer>> = { media: new Map(), vault: new Map() }, steps: string[] = []; let bend = false, refuse = false;
vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({ backend: () => "supabase", env: {} }));
vi.mock("@/lib/auth/supabase", () => ({ supabaseAdmin: () => ({ storage: { from: (b: string) => ({
  download: async (k: string) => { const f = boxes[b]!.get(k); return f ? { data: new Blob([new Uint8Array(f)]), error: null } : { data: null, error: { name: "StorageApiError", message: "Object not found", status: 400 } }; },
  upload: async (k: string, f: Buffer) => { steps.push(`copy to ${b}`); if (refuse) return { error: { message: "full" } }; boxes[b]!.set(k, bend ? Buffer.from("half") : Buffer.from(f)); return { error: null }; },
  remove: async (ks: string[]) => { steps.push(`remove from ${b}`); for (const k of ks) boxes[b]!.delete(k); return { error: null }; },
}) } }) }));
import { hideImage } from "@/lib/admin/storage";
const keep = async () => { steps.push("database"); };
beforeEach(() => { boxes.media = new Map([["a.webp", Buffer.from("a whole picture")]]); boxes.vault = new Map(); steps.length = 0; bend = refuse = false; });
it("copies, checks, points the website at it, and only then removes the public one", async () => {
  expect(await hideImage("a.webp", keep)).toBe(true); expect(steps).toEqual(["copy to vault", "database", "remove from media"]); expect(boxes.vault!.get("a.webp")!.toString()).toBe("a whole picture"); expect(boxes.media!.size).toBe(0);
});
it("keeps the public one when anything goes wrong on the way", async () => {
  bend = true; await expect(hideImage("a.webp", keep)).rejects.toThrow(/does not match/); bend = false; refuse = true; await expect(hideImage("a.webp", keep)).rejects.toThrow("full"); refuse = false;
  await expect(hideImage("a.webp", async () => { throw new Error("database is away"); })).rejects.toThrow("away"); expect(boxes.media!.get("a.webp")!.toString()).toBe("a whole picture"); expect(steps).not.toContain("remove from media");
  expect(await hideImage("gone.webp", keep)).toBe(false); expect(await hideImage("../a.webp", keep)).toBe(false); expect(steps).not.toContain("database");
  expect(await hideImage("a.webp", keep)).toBe(true); // and it can simply be tried again
});
