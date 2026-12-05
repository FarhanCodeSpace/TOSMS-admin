import type * as Leaflet from "leaflet";

export const DEFAULT_MAP_CENTER: [number, number] = [33.6844, 73.0479];

/** Leaflet touches `window`, so load it only in the browser (inside effects). */
export async function loadLeaflet(): Promise<typeof Leaflet> {
  return (await import("leaflet")).default;
}

// Free Carto Basemaps key (non-commercial tier). Without it tiles show an
// "API key required" watermark.
const CARTO_KEY = process.env.NEXT_PUBLIC_CARTO_KEY;

/** Free basemap: OpenStreetMap data, Carto tiles. */
export function addBaseLayer(L: typeof Leaflet, map: Leaflet.Map) {
  const keyQuery = CARTO_KEY ? `?key=${encodeURIComponent(CARTO_KEY)}` : "";
  L.tileLayer(`https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png${keyQuery}`, {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors &copy; CARTO",
  }).addTo(map);
}

/** Round coloured pin with a short label (stop number, driver initials). */
export function labelIcon(L: typeof Leaflet, text: string, bg = "#1A3C5E", size = 28) {
  return L.divIcon({
    className: "",
    html: `<div style="background:${bg};color:#fff;width:${size}px;height:${size}px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:600 12px/1 system-ui,sans-serif;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3)">${escapeHtml(text)}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// ponytail: public OSRM demo server — free, no key, fair-use only. Swap for
// OpenRouteService (free key) or self-hosted OSRM if usage grows.
const OSRM_URL = "https://router.project-osrm.org/route/v1/driving/";
const CACHE_PREFIX = "tosms.roadRoute.";

/**
 * Road-following path through `points` ([lat, lng], in order), via OSRM.
 * Cached in localStorage; falls back to the straight line on failure.
 */
export async function fetchRoadRoute(points: [number, number][]): Promise<[number, number][]> {
  if (points.length < 2) return points;
  const key = CACHE_PREFIX + points.map(([a, b]) => `${a.toFixed(5)},${b.toFixed(5)}`).join(";");

  const cached = localStorage.getItem(key);
  if (cached) return JSON.parse(cached);

  try {
    const coords = points.map(([lat, lng]) => `${lng},${lat}`).join(";");
    const res = await fetch(`${OSRM_URL}${coords}?overview=full&geometries=geojson`);
    const json = await res.json();
    const line: [number, number][] | undefined = json?.routes?.[0]?.geometry?.coordinates;
    if (!res.ok || !line?.length) return points;
    const route = line.map(([lng, lat]) => [lat, lng] as [number, number]);
    try {
      localStorage.setItem(key, JSON.stringify(route));
    } catch {
      // storage full — fine, just refetch next time
    }
    return route;
  } catch {
    return points;
  }
}
