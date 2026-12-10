import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

/** Shared look for generated social share images (1200×630, light theme, matches globals.css). */
export const OG_SIZE = { width: 1200, height: 630 };

const COLORS = {
  background: "#f5efe6",
  card: "#fbf7f1",
  teal: "#0f766e",
  text: "#1e293b",
  muted: "#5b6576",
};

type OgCardProps = {
  eyebrow: string;
  title: string;
  subtitle?: string;
  badge?: string;
};

export function OgCard({ eyebrow, title, subtitle, badge }: OgCardProps) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: `radial-gradient(circle at 85% 0%, rgba(20,184,166,0.18), ${COLORS.background} 55%)`,
        color: COLORS.text,
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, color: COLORS.teal }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: "rgba(15,118,110,0.12)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 26,
            fontWeight: 700,
          }}
        >
          {site.name.charAt(0)}
        </div>
        {site.name}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ fontSize: 30, color: COLORS.muted }}>{eyebrow}</div>
        <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.1, maxWidth: 1000 }}>
          {title}
        </div>
        {subtitle && (
          <div style={{ fontSize: 32, color: COLORS.muted, maxWidth: 1000 }}>{subtitle}</div>
        )}
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 26,
          color: COLORS.muted,
        }}
      >
        <div>{site.url.replace(/^https?:\/\//, "")}</div>
        {badge && (
          <div
            style={{
              padding: "8px 20px",
              borderRadius: 999,
              border: `2px solid ${COLORS.teal}`,
              color: COLORS.teal,
            }}
          >
            {badge}
          </div>
        )}
      </div>
    </div>
  );
}

export const LANDING_IMAGE_ALT = "Tuition classes and tutors";

/** Share image for a landing page: "Maths tuition in Kandy · 12 tutors". */
export function landingImage({
  eyebrow,
  title,
  count,
}: {
  eyebrow: string;
  title: string;
  count: number;
}) {
  return new ImageResponse(
    <OgCard
      eyebrow={eyebrow}
      title={title}
      subtitle={
        count > 0
          ? `${count} ${count === 1 ? "tutor" : "tutors"} · call or WhatsApp directly`
          : "Call or WhatsApp tutors directly"
      }
      badge="Compare classes free"
    />,
    OG_SIZE,
  );
}
