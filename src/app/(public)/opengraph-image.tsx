import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getSite } from "@/lib/content/site";
import { resolveColors } from "@/lib/theme/config";
export const alt = "VITopia, the sports and cultural festival of VIT-AP University";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
const png = async (n: string) => `data:image/png;base64,${(await readFile(path.join(process.cwd(), "public", "brand", n))).toString("base64")}`;
export default async function Image() {
  const site = await getSite();
  const c = resolveColors(site.theme, site.config);
  const [logo, uni] = await Promise.all([png("vitopia-logo-2027.png"), png("vitap-university.png")]);
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: `linear-gradient(120deg, ${c.primary}, ${c.secondary} 55%, ${c.accent})` }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "#FFF8EA", borderRadius: 40, padding: "36px 70px" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} width={720} height={284} alt="" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={uni} width={360} height={96} alt="" style={{ marginTop: 26 }} />
      </div>
    </div>, size);
}
