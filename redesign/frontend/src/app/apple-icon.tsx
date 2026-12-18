import { ImageResponse } from "next/og";
import logoPaths from "@/lib/logoPaths.json";

// iPhone home-screen icon: the same drawing as icon.svg, as a PNG (iOS ignores SVG icons).
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#9b3a6b" }}>
        <svg width="128" height="133" viewBox="0 0 500 520">
          {logoPaths.map(([d, fill]) => (
            <path key={d} d={d} fill={fill} />
          ))}
        </svg>
      </div>
    ),
    size,
  );
}
