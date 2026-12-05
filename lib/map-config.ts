/**
 * Map tile settings shared by the server page (preconnect) and the client map.
 * Kept out of the "use client" file: a value exported from a client module
 * becomes a client reference on the server, not a plain string.
 */

// OpenFreeMap: free vector tiles, no API key. Positron is a calm light style that matches the theme.
export const MAP_TILE_ORIGIN = "https://tiles.openfreemap.org";
export const MAP_STYLE_URL = `${MAP_TILE_ORIGIN}/styles/positron`;
export const FALLBACK_STYLE_URL = `${MAP_TILE_ORIGIN}/styles/bright`;
