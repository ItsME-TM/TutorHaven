import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: the graduation cap from app/icon.svg on the brand teal. */
export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0f766e",
      }}
    >
      <svg width="120" height="120" viewBox="0 0 64 64">
        <path
          fill="#fff"
          d="M32 14 6 26l26 12 20-9.2V42h4V26L32 14Zm-14 22.6V44c0 4.4 6.3 8 14 8s14-3.6 14-8v-7.4l-14 6.4-14-6.4Z"
        />
      </svg>
    </div>,
    size,
  );
}
