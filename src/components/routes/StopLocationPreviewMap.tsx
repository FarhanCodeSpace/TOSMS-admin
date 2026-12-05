"use client";

import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps } from "@/lib/googleMaps";
import { STANDARD_MAP_OPTIONS } from "@/lib/mapConfig";

export default function StopLocationPreviewMap({
  latitude,
  longitude,
}: {
  latitude: number;
  longitude: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let disposed = false;
    let map: google.maps.Map | undefined;
    let marker: google.maps.Marker | undefined;
    loadGoogleMaps()
      .then((maps) => {
        if (disposed || !containerRef.current) return;
        const position = { lat: latitude, lng: longitude };
        map = new maps.Map(containerRef.current, {
          ...STANDARD_MAP_OPTIONS,
          center: position,
          zoom: 14,
          disableDefaultUI: true,
          gestureHandling: "none",
        });
        marker = new maps.Marker({ map, position });
      })
      .catch((reason: unknown) => {
        if (!disposed) {
          setError(reason instanceof Error ? reason.message : "Google Maps could not be loaded.");
        }
      });

    return () => {
      disposed = true;
      marker?.setMap(null);
      map = undefined;
    };
  }, [latitude, longitude]);

  return (
    <div className="relative h-20 overflow-hidden rounded-lg border border-slate-200">
      <div ref={containerRef} className="h-full w-full" />
      {error ? (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100 p-2 text-center text-[10px] text-red-600">
          {error}
        </div>
      ) : null}
    </div>
  );
}
