"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ExpressionSpecification, GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { LocateFixed, MapPin, Maximize } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Level, MapPoint, Medium, Subject } from "@/lib/data/types";
import { MEDIUM_LABELS } from "@/lib/format";
import { distanceKm } from "@/lib/geo";
import { FALLBACK_STYLE_URL, MAP_STYLE_URL } from "@/lib/map-config";
import { tutorPath } from "@/lib/routes";
import { GLASS_CARD } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

const SRI_LANKA_CENTRE = { lat: 7.87, lng: 80.77 };
// The whole island (Point Pedro to Dondra Head), fitted into whatever size the map box is.
const SRI_LANKA_BOUNDS: [[number, number], [number, number]] = [
  [79.52, 5.85],
  [81.9, 9.85],
];
// Users can pan a little past the coast, but not drift off to India or the open sea.
const PAN_LIMIT: [[number, number], [number, number]] = [
  [77.0, 4.3],
  [84.4, 11.4],
];
const FIT_PADDING = 24;
const NEAR_ME_ZOOM = 11;
const LIST_LIMIT = 20;
const SOURCE_ID = "tutors";
// Copied into public/ by scripts/copy-maplibre-worker.mjs on npm install.
const WORKER_URL = "/vendor/maplibre-gl-worker.mjs";
const PROVINCES_URL = "/geo/sri-lanka-provinces.geojson";
// Hex versions of the --province-* tints in globals.css (MapLibre cannot read oklch).
const PROVINCE_TINTS: Record<string, string> = {
  northern: "#e4eaff",
  "north-central": "#f9eed1",
  "north-western": "#d7f4e0",
  eastern: "#cff5ec",
  central: "#eee6ff",
  western: "#ffe4d6",
  sabaragamuwa: "#e6f3d2",
  southern: "#d9eeff",
  uva: "#ffe2ec",
};
const PROVINCE_FILL_OPACITY = 0.6;
const WATER_COLOUR = "#dbeaf1"; // soft blue instead of the style's grey sea
const LAND_COLOUR = "#f5efe6"; // same soft linen as the page, instead of white land
const TEAL = "#0f766e";
const WHITE = "#ffffff";

type TutorMapProps = {
  points: MapPoint[];
  subjects: Subject[];
  levels: Level[];
};

type Filters = { subject: string; level: string; medium: string };
const NO_FILTERS: Filters = { subject: "", level: "", medium: "" };

function matches(point: MapPoint, filters: Filters): boolean {
  if (filters.subject && !point.subjectSlugs.includes(filters.subject)) return false;
  if (filters.level && !point.levelSlugs.includes(filters.level)) return false;
  if (filters.medium && !point.mediums.includes(filters.medium as Medium)) return false;
  return true;
}

function toGeoJson(points: MapPoint[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: points.map((point) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [point.lng, point.lat] },
      properties: { id: point.id },
    })),
  };
}

export function TutorMap({ points, subjects, levels }: TutorMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [centre, setCentre] = useState(SRI_LANKA_CENTRE);
  const [locating, setLocating] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visiblePoints = useMemo(
    () => points.filter((point) => matches(point, filters)),
    [points, filters],
  );

  // A filter can hide the selected tutor; then the card disappears too.
  const selectedPoint = visiblePoints.find((point) => point.id === selectedId) ?? null;

  // Closest pins to the middle of the map, so the list follows the user's panning.
  const nearestPoints = useMemo(
    () =>
      visiblePoints
        .map((point) => ({ point, distance: distanceKm(centre, point) }))
        .sort((first, second) => first.distance - second.distance)
        .slice(0, LIST_LIMIT),
    [visiblePoints, centre],
  );

  // Create the map once. maplibre-gl is imported here so it never runs on the server.
  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | null = null;

    async function createMap() {
      const maplibre = await import("maplibre-gl");
      if (cancelled || !containerRef.current) return;
      maplibre.setWorkerUrl(WORKER_URL);

      map = new maplibre.Map({
        container: containerRef.current,
        style: MAP_STYLE_URL,
        bounds: SRI_LANKA_BOUNDS,
        fitBoundsOptions: { padding: FIT_PADDING },
        maxBounds: PAN_LIMIT,
        attributionControl: { compact: true },
        // Page scroll / one-finger swipe keeps scrolling the page; Ctrl+scroll or two fingers move the map.
        cooperativeGestures: true,
      });
      mapRef.current = map;
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");

      let usedFallback = false;
      map.on("error", (event) => {
        // If the main style cannot load, try the fallback once before giving up.
        if (!map || map.isStyleLoaded() || usedFallback) return;
        console.warn("[TutorMap] style failed, using fallback", event.error?.message);
        usedFallback = true;
        map.setStyle(FALLBACK_STYLE_URL);
      });

      map.on("load", () => {
        if (!map) return;
        addProvinceLayers(map);
        addTutorLayers(map, setSelectedId);
        // The credit opens expanded on wide screens and hides the southern pins; start it as the ⓘ button.
        map
          .getContainer()
          .querySelector(".maplibregl-ctrl-attrib")
          ?.classList.remove("maplibregl-compact-show");
        setReady(true);
      });

      map.on("moveend", () => {
        if (!map) return;
        const { lat, lng } = map.getCenter();
        setCentre({ lat, lng });
      });
    }

    createMap().catch((error) => {
      console.error("[TutorMap] could not start", error);
      setFailed(true);
    });

    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  // Push filtered pins into the map whenever filters change.
  useEffect(() => {
    if (!ready || !mapRef.current) return;
    const source = mapRef.current.getSource<GeoJSONSource>(SOURCE_ID);
    source?.setData(toGeoJson(visiblePoints));
  }, [ready, visiblePoints]);

  function showWholeIsland() {
    mapRef.current?.fitBounds(SRI_LANKA_BOUNDS, { padding: FIT_PADDING });
  }

  function flyTo(lat: number, lng: number, zoom = NEAR_ME_ZOOM) {
    mapRef.current?.flyTo({ center: [lng, lat], zoom, essential: true });
  }

  function showNearMe() {
    if (!navigator.geolocation) return;
    setLocating(true);
    // The position stays in the browser: used once to move the map, never sent or stored.
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        flyTo(position.coords.latitude, position.coords.longitude);
      },
      () => setLocating(false),
      { enableHighAccuracy: false, timeout: 10000 },
    );
  }

  function updateFilter(key: keyof Filters, value: string) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="flex flex-col gap-3">
        <div className={cn("flex flex-wrap items-end gap-3 p-3", GLASS_CARD)}>
          <FilterSelect
            label="Subject"
            value={filters.subject}
            onChange={(value) => updateFilter("subject", value)}
            options={subjects.map((subject) => ({ value: subject.slug, label: subject.nameEn }))}
          />
          <FilterSelect
            label="Grade / exam"
            value={filters.level}
            onChange={(value) => updateFilter("level", value)}
            options={levels.map((level) => ({ value: level.slug, label: level.nameEn }))}
          />
          <FilterSelect
            label="Medium"
            value={filters.medium}
            onChange={(value) => updateFilter("medium", value)}
            options={Object.entries(MEDIUM_LABELS).map(([value, label]) => ({ value, label }))}
          />
          <button
            type="button"
            onClick={showNearMe}
            disabled={!ready || locating}
            className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-9")}
          >
            <LocateFixed aria-hidden />
            {locating ? "Finding you…" : "Near me"}
          </button>
        </div>

        {/* Sri Lanka is tall and narrow, so the box is tall too (the map fits the island inside it). */}
        <div className="relative h-[70vh] max-h-[44rem] min-h-[28rem] overflow-hidden rounded-xl border">
          <div ref={containerRef} className="h-full w-full" aria-label="Map of tutors" />
          {ready && (
            <button
              type="button"
              onClick={showWholeIsland}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "absolute top-2.5 left-2.5 bg-background/85 backdrop-blur",
              )}
            >
              <Maximize aria-hidden />
              Whole island
            </button>
          )}
          {!ready && !failed && <Skeleton className="absolute inset-0 rounded-none" />}
          {failed && (
            <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-muted-foreground">
              The map could not load. The list of tutors still works.
            </p>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Pins show the tutor&apos;s town, not a home address, unless the tutor chose to show a
          class venue.
        </p>
      </div>

      <aside className={cn("flex max-h-[min(calc(70vh+4.5rem),48.5rem)] flex-col p-3", GLASS_CARD)}>
        <h2 className="px-1 pb-2 text-sm font-semibold">
          {visiblePoints.length} {visiblePoints.length === 1 ? "class" : "classes"} · closest first
        </h2>
        {selectedPoint && (
          <div className="mb-2 flex flex-col gap-1 rounded-lg border border-primary/40 bg-primary/10 p-3">
            <span className="text-xs text-primary">Selected on map</span>
            <Link
              href={tutorPath(selectedPoint.tutorSlug)}
              className="font-semibold hover:text-primary"
            >
              {selectedPoint.name}
            </Link>
            <p className="text-xs text-muted-foreground">{selectedPoint.headline}</p>
            <Link
              href={tutorPath(selectedPoint.tutorSlug)}
              className={cn(buttonVariants({ size: "sm" }), "mt-1 w-fit")}
            >
              View profile
            </Link>
          </div>
        )}
        <ul className="flex flex-col gap-1 overflow-y-auto">
          {nearestPoints.map(({ point, distance }) => (
            <li key={point.id}>
              <div className="flex items-start gap-2 rounded-lg p-2 transition-colors hover:bg-muted/60">
                <button
                  type="button"
                  onClick={() => flyTo(point.lat, point.lng, 13)}
                  className="mt-0.5 text-primary"
                  aria-label={`Show ${point.name} on the map`}
                >
                  <MapPin className="size-4" aria-hidden />
                </button>
                <div className="min-w-0 flex-1">
                  <Link
                    href={tutorPath(point.tutorSlug)}
                    className="block truncate font-medium hover:text-primary"
                  >
                    {point.name}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">
                    {point.subjectNames.join(", ")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {point.townName} · {Math.round(distance)} km
                  </p>
                </div>
              </div>
            </li>
          ))}
          {nearestPoints.length === 0 && (
            <li className="p-2 text-sm text-muted-foreground">No classes match these filters.</li>
          )}
        </ul>
      </aside>
    </div>
  );
}

type FilterSelectProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
};

function FilterSelect({ label, value, onChange, options }: FilterSelectProps) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 max-w-44 rounded-lg border border-input bg-background/60 px-2 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <option value="">Any</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * Very light province tints under the roads and labels, so the nine provinces are easy
 * to tell apart without hiding the base map. Shapes: scripts/build-sri-lanka-shapes.mjs.
 */
function addProvinceLayers(map: MapLibreMap) {
  const firstLabelLayer = map.getStyle().layers.find((layer) => layer.type === "symbol");
  const tintByProvince: unknown[] = ["match", ["get", "slug"]];
  for (const [slug, colour] of Object.entries(PROVINCE_TINTS)) {
    tintByProvince.push(slug, colour);
  }
  tintByProvince.push("#ffffff");

  // Water layers in the OpenFreeMap styles are fills with "water" in their id.
  for (const layer of map.getStyle().layers) {
    if (layer.type === "background") {
      map.setPaintProperty(layer.id, "background-color", LAND_COLOUR);
    }
    if (layer.type === "fill" && layer.id.includes("water")) {
      map.setPaintProperty(layer.id, "fill-color", WATER_COLOUR);
    }
  }

  map.addSource("provinces", { type: "geojson", data: PROVINCES_URL });
  map.addLayer(
    {
      id: "province-fill",
      type: "fill",
      source: "provinces",
      paint: {
        "fill-color": tintByProvince as ExpressionSpecification,
        "fill-opacity": PROVINCE_FILL_OPACITY,
      },
    },
    firstLabelLayer?.id,
  );
  map.addLayer(
    {
      id: "province-border",
      type: "line",
      source: "provinces",
      paint: { "line-color": "#94a3b8", "line-width": 0.8, "line-opacity": 0.7 },
    },
    firstLabelLayer?.id,
  );
}

/** Clustered pin layers. Clicking a cluster zooms in; clicking a pin selects that tutor. */
function addTutorLayers(map: MapLibreMap, onPinClick: (id: string) => void) {
  map.addSource(SOURCE_ID, {
    type: "geojson",
    data: { type: "FeatureCollection", features: [] },
    cluster: true,
    clusterRadius: 45,
    clusterMaxZoom: 13,
  });

  map.addLayer({
    id: "clusters",
    type: "circle",
    source: SOURCE_ID,
    filter: ["has", "point_count"],
    paint: {
      "circle-color": TEAL,
      "circle-opacity": 0.85,
      "circle-radius": ["step", ["get", "point_count"], 16, 5, 20, 15, 26],
      "circle-stroke-width": 3,
      "circle-stroke-color": "rgba(15,118,110,0.25)",
    },
  });
  map.addLayer({
    id: "cluster-count",
    type: "symbol",
    source: SOURCE_ID,
    filter: ["has", "point_count"],
    layout: {
      "text-field": ["get", "point_count_abbreviated"],
      // A font OpenFreeMap hosts; MapLibre's default font is not on its server.
      "text-font": ["Noto Sans Bold"],
      "text-size": 13,
    },
    paint: { "text-color": WHITE },
  });
  map.addLayer({
    id: "pins",
    type: "circle",
    source: SOURCE_ID,
    filter: ["!", ["has", "point_count"]],
    paint: {
      "circle-color": TEAL,
      "circle-radius": 7,
      "circle-stroke-width": 2,
      "circle-stroke-color": WHITE,
    },
  });

  map.on("click", "clusters", async (event) => {
    const feature = event.features?.[0];
    if (!feature || feature.geometry.type !== "Point") return;
    const source = map.getSource<GeoJSONSource>(SOURCE_ID);
    if (!source) return;
    const zoom = await source.getClusterExpansionZoom(feature.properties.cluster_id);
    map.easeTo({ center: feature.geometry.coordinates as [number, number], zoom });
  });

  map.on("click", "pins", (event) => {
    const id = event.features?.[0]?.properties.id;
    if (typeof id === "string") onPinClick(id);
  });

  for (const layer of ["clusters", "pins"]) {
    map.on("mouseenter", layer, () => (map.getCanvas().style.cursor = "pointer"));
    map.on("mouseleave", layer, () => (map.getCanvas().style.cursor = ""));
  }
}
