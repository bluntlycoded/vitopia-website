import { expect, it, vi } from "vitest";

/** The resizer makes a folder for its copies at the first request, whether it is on or off. Amplify does not allow that, and the error stopped the live server 30 times on 1 and 2 January 2027. */
it("keeps no copies of resized pictures on disk where the resizer is switched off", async () => {
  vi.stubEnv("VITOPIA_BACKEND", "aws"); vi.resetModules();
  const config = (await import("../../next.config")).default as { images: { unoptimized: boolean; maximumDiskCacheSize?: number } };
  expect(config.images.unoptimized).toBe(true); expect(config.images.maximumDiskCacheSize).toBe(0);
  vi.unstubAllEnvs();
});
