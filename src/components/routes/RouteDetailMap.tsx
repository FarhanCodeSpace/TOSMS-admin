"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { loadGoogleMaps } from "@/lib/googleMaps";
import { DEFAULT_MAP_CENTER, STANDARD_MAP_OPTIONS } from "@/lib/mapConfig";

type RouteStop = {
  stopName: string;
  order: number;
  coordinates: { latitude: number; longitude: number };
};

export default function RouteDetailMap({ stops }: { stops: RouteStop[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [error, setError] = useState<string | null>(null);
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
    const markers: google.maps.Marker[] = [];
    let map: google.maps.Map | undefined;
    let line: google.maps.Polyline | undefined;

    loadGoogleMaps()
      .then((maps) => {
        if (disposed || !containerRef.current) return;
        const path = orderedStops.map((stop) => ({
          lat: stop.coordinates.latitude,
          lng: stop.coordinates.longitude,
        }));
        map = new maps.Map(containerRef.current, {
          ...STANDARD_MAP_OPTIONS,
          center: path[0] || DEFAULT_MAP_CENTER,
          zoom: 13,
        });
        const bounds = new maps.LatLngBounds();
        path.forEach((position, index) => {
          bounds.extend(position);
          markers.push(
            new maps.Marker({
              map,
              position,
              label: { text: String(orderedStops[index].order), color: "#fff" },
              title: orderedStops[index].stopName,
        }));
        });
        if (path.length > 1) {
          line = new maps.Polyline({
            map,
            path,
            strokeColor: "#1A3C5E",
            strokeOpacity: 0.85,
            strokeWeight: 4,
          });
        }
        if (path.length) map.fitBounds(bounds, 40);
      })
      .catch((reason: unknown) => {
        if (!disposed) {
          setError(reason instanceof Error ? reason.message : "Google Maps could not be loaded.");
        }
      });

    return () => {
      disposed = true;
      markers.forEach((marker) => marker.setMap(null));
      line?.setMap(null);
      map = undefined;
    };
  }, [orderedStops]);

  return (
    <div className="relative h-96 w-full overflow-hidden rounded-xl">
      <div ref={containerRef} className="h-full w-full" />
      {error ? <MapError message={error} /> : null}
    </div>
  );
}

function MapError({ message }: { message: string }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-slate-100 p-4 text-center text-sm text-red-600">
      {message}
    </div>
  );
}
