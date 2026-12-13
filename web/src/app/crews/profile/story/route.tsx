import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getBrand } from "@/lib/brand";
import { requireStep } from "@/lib/crews";
import { myStats } from "../stats";

const font = (file: string) => readFile(join(process.cwd(), "src/app/fonts", file));

// Your stats as a 1080×1920 Instagram story, in the app's colours. Shared from the profile (ShareStats).
export async function GET() {
  const me = await requireStep("profile");
  const [stats, brand, black, bold] = await Promise.all([
    myStats(me.id), getBrand(), font("HelveticaNowDisplay-Black.ttf"), font("HelveticaNowDisplay-Bold.ttf"),
  ]);
  const accent = brand.key === "squads" ? "#c6f432" : "#ff93d9"; // globals.css --color-pink per brand
  // From disk as a data URL: ImageResponse refuses to fetch localhost (SSRF protection).
  const [path, type] = brand.key === "squads" ? ["squads/logo.svg", "svg+xml"] : ["app/assets/logo.png", "png"];
  const logo = `data:image/${type};base64,${(await readFile(join(process.cwd(), "public", path))).toString("base64")}`;

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between",
      padding: "160px 96px", color: "#fff", fontFamily: "Helvetica",
      background: `radial-gradient(circle at 50% 0%, ${accent}55, #000 60%)` }}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <span style={{ fontSize: 44, fontWeight: 700, color: accent }}>Statisticile mele</span>
        <span style={{ fontSize: 120, fontWeight: 900, lineHeight: 1, marginTop: 16 }}>{me.first_name}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 48 }}>
        {stats.map(([n, l]) => (
          <div key={l} style={{ display: "flex", alignItems: "baseline", gap: 32 }}>
            <span style={{ fontSize: 260, fontWeight: 900, lineHeight: 1, color: accent }}>{n}</span>
            <span style={{ fontSize: 72, fontWeight: 700 }}>{l}</span>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <img src={logo} width={72} height={72} style={{ borderRadius: 18 }} alt="" />
        <span style={{ fontSize: 48, fontWeight: 700 }}>{brand.name}</span>
      </div>
    </div>,
    { width: 1080, height: 1920, fonts: [
      { name: "Helvetica", data: black, weight: 900, style: "normal" },
      { name: "Helvetica", data: bold, weight: 700, style: "normal" },
    ] },
  );
}
