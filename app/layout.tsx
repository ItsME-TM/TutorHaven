import type { Metadata, Viewport } from "next";
import { ParticleBackground } from "@/components/particle-background";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} – ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description: site.tagline,
  applicationName: site.name,
  openGraph: {
    siteName: site.name,
    locale: site.defaultLocale.replace("-", "_"),
    type: "website",
  },
  // X / Twitter falls back to the og:image tags for the picture.
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false, address: false, email: false },
};

// Matches the --background token so the mobile browser bar blends in.
export const viewport: Viewport = {
  themeColor: "#f5efe6",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={site.defaultLocale} className="h-full antialiased">
      <body className="relative isolate flex min-h-full flex-col">
        {/* Soft teal glow at the top of every page, behind the particles. */}
        <div
          aria-hidden
          className="pointer-events-none fixed inset-x-0 top-0 -z-20 h-[480px] bg-[radial-gradient(ellipse_at_top,oklch(0.85_0.07_186/0.28),transparent_65%)] print:hidden"
        />
        <ParticleBackground />
        {children}
      </body>
    </html>
  );
}
