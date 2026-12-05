"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  addBaseLayer,
  DEFAULT_MAP_CENTER,
  escapeHtml,
  fetchRoadRoute,
  labelIcon,
  loadLeaflet,
} from "@/lib/leafletMap";

type RouteStop = {
  stopName: string;
  order: number;
  coordinates: { latitude: number; longitude: number };
};

export default function RouteDetailMap({ stops }: { stops: RouteStop[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const orderedStops = useMemo(
    () =>
      stops
        .filter(
          (stop) =>
            Number.isFinite(stop.coordinates?.latitude) &&
            Number.isFinite(stop.coordinates?.longitude),
        )
        .sort((a, b) => a.order - b.order),
    [stops],
  );

  useEffect(() => {
    let disposed = false;
    let map: import("leaflet").Map | undefined;

    loadLeaflet().then(async (L) => {
      if (disposed || !containerRef.current) return;
      const path = orderedStops.map(
        (stop) => [stop.coordinates.latitude, stop.coordinates.longitude] as [number, number],
      );
      const m = L.map(containerRef.current).setView(path[0] || DEFAULT_MAP_CENTER, 13);
      map = m;
      addBaseLayer(L, m);

      orderedStops.forEach((stop, index) => {
        L.marker(path[index], { icon: labelIcon(L, String(stop.order), "#E63946") })
          .bindPopup(`<b>${escapeHtml(stop.stopName)}</b><br>Stop #${stop.order}`)
          .addTo(m);
      });
      if (path.length > 1) m.fitBounds(path, { padding: [40, 40] });

      const road = await fetchRoadRoute(path);
      if (disposed || road.length < 2) return;
      L.polyline(road, { color: "#1A3C5E", weight: 5, opacity: 0.85 }).addTo(m);
    });

    return () => {
      disposed = true;
      map?.remove();
    };
  }, [orderedStops]);

  return (
    <div className="relative z-0 h-96 w-full overflow-hidden rounded-xl">
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
