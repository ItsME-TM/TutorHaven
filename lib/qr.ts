import "server-only";
import QRCode from "qrcode";

/**
 * QR code for a URL as an SVG string. Cached: the same URL always gives the same
 * picture, and Cache Components needs async work like this inside "use cache".
 * Black on white with a quiet zone so every phone camera can read it when printed.
 */
export async function qrSvg(url: string): Promise<string> {
  "use cache";
  return QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 2,
    color: { dark: "#000000", light: "#ffffff" },
  });
}
