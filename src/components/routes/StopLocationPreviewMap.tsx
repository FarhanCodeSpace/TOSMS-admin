"use client";

import { useEffect, useRef } from "react";
import { addBaseLayer, labelIcon, loadLeaflet } from "@/lib/leafletMap";

export default function StopLocationPreviewMap({
  latitude,
  longitude,
}: {
  latitude: number;
  longitude: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let disposed = false;
    let map: import("leaflet").Map | undefined;

    loadLeaflet().then((L) => {
      if (disposed || !containerRef.current) return;
      map = L.map(containerRef.current, {
        zoomControl: false,
        attributionControl: false,
        dragging: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        touchZoom: false,
        boxZoom: false,
        keyboard: false,
      }).setView([latitude, longitude], 14);
      addBaseLayer(L, map);
      L.marker([latitude, longitude], { icon: labelIcon(L, "", "#E63946", 18) }).addTo(map);
    });

    return () => {
      disposed = true;
      map?.remove();
    };
  }, [latitude, longitude]);

  return (
    <div className="relative z-0 h-20 overflow-hidden rounded-lg border border-slate-200">
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
