// Turns geoBoundaries Sri Lanka GeoJSON (CC BY 4.0, https://www.geoboundaries.org)
// into small SVG paths for components/district-map.tsx.
//
// Usage: node scripts/build-sri-lanka-shapes.mjs <ADM1.geojson> <ADM2.geojson>
// Download the "_simplified" files for LKA ADM1 (provinces) and ADM2 (districts) first.
// Writes lib/sri-lanka-shapes.ts (SVG paths for the district map) and
// public/geo/sri-lanka-provinces.geojson (lat/lng shapes for the /map province tints). Rerun only if the boundaries or the projection change.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

// Same projection as components/district-map.tsx (keep in sync).
const MIN_LNG = 79.6;
const MAX_LAT = 9.9;
const PIXELS_PER_DEGREE = 127;

// Points closer than this (in SVG pixels) to a simplified line are dropped.
const SIMPLIFY_TOLERANCE = 0.9;
// Tiny islets smaller than this (square SVG pixels) are left out.
const MIN_RING_AREA = 4;

const [provincesFile, districtsFile] = process.argv.slice(2);
if (!provincesFile || !districtsFile) {
  console.error("Usage: node scripts/build-sri-lanka-shapes.mjs <ADM1.geojson> <ADM2.geojson>");
  process.exit(1);
}

function unproject([x, y]) {
  return [
    Number((MIN_LNG + x / PIXELS_PER_DEGREE).toFixed(4)),
    Number((MAX_LAT - y / PIXELS_PER_DEGREE).toFixed(4)),
  ];
}

function project([lng, lat]) {
  return [(lng - MIN_LNG) * PIXELS_PER_DEGREE, (MAX_LAT - lat) * PIXELS_PER_DEGREE];
}

function distanceToSegment(point, start, end) {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(point[0] - start[0], point[1] - start[1]);
  const along = Math.max(
    0,
    Math.min(1, ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) / lengthSquared),
  );
  return Math.hypot(point[0] - (start[0] + along * dx), point[1] - (start[1] + along * dy));
}

// Douglas–Peucker line simplification.
function simplify(points) {
  if (points.length < 3) return points;
  let farthestIndex = 0;
  let farthestDistance = 0;
  for (let index = 1; index < points.length - 1; index++) {
    const distance = distanceToSegment(points[index], points[0], points[points.length - 1]);
    if (distance > farthestDistance) {
      farthestDistance = distance;
      farthestIndex = index;
    }
  }
  if (farthestDistance <= SIMPLIFY_TOLERANCE) return [points[0], points[points.length - 1]];
  const left = simplify(points.slice(0, farthestIndex + 1));
  const right = simplify(points.slice(farthestIndex));
  return [...left.slice(0, -1), ...right];
}

function ringArea(points) {
  let area = 0;
  for (let index = 0; index < points.length; index++) {
    const [x1, y1] = points[index];
    const [x2, y2] = points[(index + 1) % points.length];
    area += x1 * y2 - x2 * y1;
  }
  return Math.abs(area / 2);
}

function featureToPath(feature) {
  const { type, coordinates } = feature.geometry;
  const polygons = type === "Polygon" ? [coordinates] : coordinates;
  const parts = [];
  for (const polygon of polygons) {
    for (const ring of polygon) {
      const projected = simplify(ring.map(project));
      if (projected.length < 4 || ringArea(projected) < MIN_RING_AREA) continue;
      const commands = projected.map(
        ([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`,
      );
      parts.push(commands.join("") + "Z");
    }
  }
  return parts.join("");
}

/** The same simplified rings, back in lng/lat for MapLibre. */
function featureToGeoJson(feature, slug) {
  const { type, coordinates } = feature.geometry;
  const polygons = type === "Polygon" ? [coordinates] : coordinates;
  const simplified = [];
  for (const polygon of polygons) {
    const rings = [];
    for (const ring of polygon) {
      const projected = simplify(ring.map(project));
      if (projected.length < 4 || ringArea(projected) < MIN_RING_AREA) continue;
      rings.push(projected.map(unproject));
    }
    if (rings.length > 0) simplified.push(rings);
  }
  return {
    type: "Feature",
    properties: { slug },
    geometry: { type: "MultiPolygon", coordinates: simplified },
  };
}

function slugFromName(name, suffix) {
  return name
    .replace(suffix, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z]+/g, "-");
}

function buildShapes(file, suffix) {
  const collection = JSON.parse(readFileSync(file, "utf8"));
  const shapes = {};
  for (const feature of collection.features) {
    shapes[slugFromName(feature.properties.shapeName, suffix)] = featureToPath(feature);
  }
  return shapes;
}

const provinces = buildShapes(provincesFile, "Province");

const provinceCollection = JSON.parse(readFileSync(provincesFile, "utf8"));
const provinceGeoJson = {
  type: "FeatureCollection",
  features: provinceCollection.features.map((feature) =>
    featureToGeoJson(feature, slugFromName(feature.properties.shapeName, "Province")),
  ),
};
mkdirSync(new URL("../public/geo/", import.meta.url), { recursive: true });
const geoJsonText = JSON.stringify(provinceGeoJson);
writeFileSync(new URL("../public/geo/sri-lanka-provinces.geojson", import.meta.url), geoJsonText);
console.log(
  `Wrote public/geo/sri-lanka-provinces.geojson: ${(geoJsonText.length / 1024).toFixed(1)} KB`,
);
const districts = buildShapes(districtsFile, "District");

const output = `// Generated by scripts/build-sri-lanka-shapes.mjs. Do not edit by hand.
// Boundaries: geoBoundaries (CC BY 4.0), https://www.geoboundaries.org
// SVG paths in the projection of components/district-map.tsx.

/** Province outlines, keyed by slug (e.g. "north-central"). */
export const PROVINCE_PATHS: Record<string, string> = ${JSON.stringify(provinces, null, 2)};

/** District shapes, keyed by district slug (matches supabase/seed/districts.csv). */
export const DISTRICT_PATHS: Record<string, string> = ${JSON.stringify(districts, null, 2)};
`;

writeFileSync(new URL("../lib/sri-lanka-shapes.ts", import.meta.url), output);
console.log(
  `Wrote lib/sri-lanka-shapes.ts: ${Object.keys(provinces).length} provinces, ${Object.keys(districts).length} districts, ${(output.length / 1024).toFixed(1)} KB`,
);
