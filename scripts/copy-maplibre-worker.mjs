// Copies MapLibre's web worker into public/ so the browser can load it.
// MapLibre looks for the worker next to its own bundled file, which Turbopack
// does not copy, so components/tutor-map.tsx points setWorkerUrl() here instead.
// Runs automatically after `npm install` (see "postinstall" in package.json).
import { copyFileSync, mkdirSync } from "node:fs";

const SOURCE = "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs";
const TARGET_DIR = "public/vendor";

mkdirSync(TARGET_DIR, { recursive: true });
copyFileSync(SOURCE, `${TARGET_DIR}/maplibre-gl-worker.mjs`);
console.log(`Copied MapLibre worker to ${TARGET_DIR}/`);
