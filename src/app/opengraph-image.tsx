import { ImageResponse } from "next/og";
import { site } from "@/config/site";

// The preview card shown when a page is shared (WhatsApp, Instagram, X, iMessage…). Pages with
// their own photo (each style) use that instead.
export const alt = `${site.name}: braids in ${site.areaLabel}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#231815", color: "#fbf7f3" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 64, height: 64, borderRadius: 999, background: "#bf4848", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36 }}>F</div>
          <div style={{ fontSize: 34, letterSpacing: 1 }}>{site.name}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 26, letterSpacing: 6, textTransform: "uppercase", color: "#f3dcc8" }}>{`Braiding studio in ${site.areaLabel}`}</div>
          <div style={{ fontSize: 76, lineHeight: 1.05, maxWidth: 980 }}>Knotless, box & Fulani braids, priced before you sit down.</div>
        </div>
        <div style={{ display: "flex", gap: 32, fontSize: 28, color: "#f2d5d0" }}>
          <span>Studio or home service</span>
          <span>·</span>
          <span>Book online in minutes</span>
        </div>
      </div>
    ),
    size,
  );
}
