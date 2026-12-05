import type { District } from "@/lib/data/types";
import { districtPath } from "@/lib/routes";
import { DISTRICT_PATHS, PROVINCE_PATHS } from "@/lib/sri-lanka-shapes";
import { cn } from "@/lib/utils";

/**
 * Sri Lanka district map: server-rendered SVG, no JavaScript.
 * Districts are real boundary shapes (geoBoundaries, CC BY 4.0) tinted by province.
 * Each district with tutors is a real <a href> link Google can crawl, with a teal
 * marker showing the tutor count. Shapes come from scripts/build-sri-lanka-shapes.mjs.
 */

// Map bounds (degrees) and SVG scale. Near the equator, plain lat/lng scaling is accurate enough.
// Keep in sync with scripts/build-sri-lanka-shapes.mjs.
const MIN_LNG = 79.6;
const MAX_LAT = 9.9;
const PIXELS_PER_DEGREE = 127;
const VIEW_WIDTH = 300;
const VIEW_HEIGHT = 515;

export function projectToMap(lat: number, lng: number) {
  return {
    x: (lng - MIN_LNG) * PIXELS_PER_DEGREE,
    y: (MAX_LAT - lat) * PIXELS_PER_DEGREE,
  };
}

/** "North Central" -> "north-central", matching the shape and colour names. */
function provinceSlug(province: string): string {
  return province.trim().toLowerCase().replace(/\s+/g, "-");
}

function provinceTint(province: string): string {
  return `var(--province-${provinceSlug(province)})`;
}

// Lighter to deeper teal as the tutor count grows (theme --chart-1..5).
function fillForCount(count: number, maxCount: number): string {
  const step = Math.min(5, Math.max(1, Math.ceil((count / maxCount) * 5)));
  return `var(--chart-${step})`;
}

const BASE_RADIUS = 5;
const EXTRA_RADIUS = 7;

type DistrictMapProps = {
  districts: District[];
  countBySlug: Map<string, number>;
  className?: string;
  /** Show district names next to districts that have tutors. */
  showLabels?: boolean;
};

export function DistrictMap({
  districts,
  countBySlug,
  className,
  showLabels = true,
}: DistrictMapProps) {
  const maxCount = Math.max(1, ...countBySlug.values());
  const provinces = [...new Set(districts.map((district) => district.province))].sort();

  return (
    <figure className={cn("w-full", className)}>
      <svg
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        role="img"
        aria-labelledby="district-map-title"
        className="h-auto w-full overflow-visible"
      >
        <title id="district-map-title">Map of Sri Lanka districts with tutor counts</title>

        {/* District shapes, tinted by province, with thin white district lines. */}
        {districts.map((district) => {
          const shape = DISTRICT_PATHS[district.slug];
          if (!shape) return null;
          const count = countBySlug.get(district.slug) ?? 0;
          const area = (
            <path
              d={shape}
              style={{ fill: provinceTint(district.province) }}
              className="stroke-white transition-[filter] duration-200 group-hover:brightness-95"
              strokeWidth={0.8}
              strokeLinejoin="round"
            />
          );
          if (count === 0) {
            return (
              <g key={district.id}>
                <title>{`${district.nameEn}: no tutors yet`}</title>
                {area}
              </g>
            );
          }
          return (
            <a
              key={district.id}
              href={districtPath(district.slug)}
              aria-label={`${district.nameEn}: ${count} ${count === 1 ? "tutor" : "tutors"}`}
              className="group"
            >
              {area}
            </a>
          );
        })}

        {/* Province borders on top, slightly darker so the nine provinces read clearly. */}
        {Object.entries(PROVINCE_PATHS).map(([slug, shape]) => (
          <path
            key={slug}
            d={shape}
            className="pointer-events-none fill-none stroke-slate-400/60"
            strokeWidth={0.9}
            strokeLinejoin="round"
          />
        ))}

        {/* Tutor-count markers. */}
        {districts.map((district) => {
          const count = countBySlug.get(district.slug) ?? 0;
          if (count === 0) return null;
          const { x, y } = projectToMap(district.lat, district.lng);
          const radius = BASE_RADIUS + EXTRA_RADIUS * Math.sqrt(count / maxCount);
          return (
            <a
              key={district.id}
              href={districtPath(district.slug)}
              aria-label={`${district.nameEn}: ${count} ${count === 1 ? "tutor" : "tutors"}`}
              className="group"
            >
              {/* Soft "radar" ring; turned off for reduced-motion users by globals.css. */}
              <circle
                cx={x}
                cy={y}
                r={radius}
                className="origin-center animate-ping fill-primary/20 [animation-duration:3s] [transform-box:fill-box]"
              />
              <circle
                cx={x}
                cy={y}
                r={radius}
                style={{ fill: fillForCount(count, maxCount) }}
                className="stroke-white transition-all duration-200 group-hover:fill-primary!"
                strokeWidth={1.5}
              />
              <text
                x={x}
                y={y + 3}
                textAnchor="middle"
                className="pointer-events-none fill-white text-[8px] font-bold"
              >
                {count}
              </text>
              {showLabels && (
                <text
                  x={x + radius + 3}
                  y={y + 3}
                  // White halo keeps the name readable over any tint or border.
                  className="pointer-events-none fill-foreground stroke-white text-[9px] font-medium transition-colors [paint-order:stroke] group-hover:fill-primary"
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                >
                  {district.nameEn}
                </text>
              )}
            </a>
          );
        })}
      </svg>
      <figcaption className="mt-3 flex flex-col gap-2 text-xs text-muted-foreground">
        <span>Tap a district to see its tutors. Bigger, deeper circles mean more tutors.</span>
        <ul className="flex flex-wrap gap-x-3 gap-y-1" aria-label="Provinces">
          {provinces.map((province) => (
            <li key={province} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="size-2.5 rounded-sm border border-slate-400/40"
                style={{ background: provinceTint(province) }}
              />
              {province}
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}
