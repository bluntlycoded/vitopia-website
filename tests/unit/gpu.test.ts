import { describe, expect, it } from "vitest";
import { gpuFrom } from "@/lib/gpu";

describe("how much 3D a device can take", () => {
  it("knows when no graphics chip is in use", () => {
    for (const n of ["ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)", "ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0)", "llvmpipe (LLVM 15.0.7, 256 bits)"]) expect(gpuFrom(n)).toBe("none");
  });
  it("knows the chips of cheap phones and older laptops", () => {
    for (const n of ["ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00003EA0) Direct3D11 vs_5_0 ps_5_0, D3D11)", "ANGLE (Intel, Intel(R) HD Graphics 4000 (0x00000166) Direct3D11)", "Adreno (TM) 506", "Adreno (TM) 610", "Mali-G52 MC2", "Mali-T830", "PowerVR Rogue GE8320", "ANGLE (NVIDIA, NVIDIA GeForce GT 710 (0x0000128B) Direct3D11)", "ANGLE (AMD, AMD Radeon HD 7500M (0x00006840) Direct3D11)", "ANGLE (AMD, AMD Radeon(TM) Graphics (0x000013C0) Direct3D11 vs_5_0 ps_5_0, D3D11)", "ANGLE (AMD, AMD Radeon(TM) Vega 8 Graphics (0x000015D8) Direct3D11)"]) expect(gpuFrom(n), n).toBe("weak");
  });
  it("leaves good chips alone", () => {
    for (const n of ["ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU (0x000028E0) Direct3D11 vs_5_0 ps_5_0, D3D11)", "ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x000046A6) Direct3D11)", "ANGLE (AMD, AMD Radeon RX 6600 (0x000073FF) Direct3D11)", "ANGLE (AMD, AMD Radeon 780M Graphics (0x000015BF) Direct3D11)", "Adreno (TM) 740", "Adreno (TM) 650", "Mali-G78", "Mali-G710", "Apple GPU", "ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)"]) expect(gpuFrom(n), n).toBe("fine");
  });
});
