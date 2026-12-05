"use client";

import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps } from "@/lib/googleMaps";
import { DEFAULT_MAP_CENTER, STANDARD_MAP_OPTIONS } from "@/lib/mapConfig";

type TrackingPoint = {
  id: string;
  latitude: number;
  longitude: number;
  label?: string;
};

export default function TrackingMap({
  points,
  center = [DEFAULT_MAP_CENTER.lat, DEFAULT_MAP_CENTER.lng],
  zoom = 12,
}: {
  points: TrackingPoint[];
  center?: [number, number];
  zoom?: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let disposed = false;
    let map: google.maps.Map | undefined;
    const markers: google.maps.Marker[] = [];
    loadGoogleMaps()
      .then((maps) => {
        if (disposed || !containerRef.current) return;
        const mapCenter = points[0]
          ? { lat: points[0].latitude, lng: points[0].longitude }
          : { lat: center[0], lng: center[1] };
        map = new maps.Map(containerRef.current, {
          ...STANDARD_MAP_OPTIONS,
          center: mapCenter,
          zoom,
        });
        points.forEach((point) => {
          const marker = new maps.Marker({
            map,
            position: { lat: point.latitude, lng: point.longitude },
            title: point.label || "Tracking point",
          });
          const infoWindow = new maps.InfoWindow({
            content: point.label || "Tracking point",
          });
          marker.addListener("click", () => infoWindow.open({ map, anchor: marker }));
          markers.push(marker);
        });
      })
      .catch((reason: unknown) => {
        if (!disposed) {
          setError(reason instanceof Error ? reason.message : "Google Maps could not be loaded.");
        }
      });
    return () => {
      disposed = true;
      markers.forEach((marker) => marker.setMap(null));
      map = undefined;
    };
  }, [center, points, zoom]);

  return (
    <div className="relative h-80 w-full overflow-hidden rounded-xl border border-slate-200">
      <div ref={containerRef} className="h-full w-full" />
      {error ? (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100 p-4 text-center text-sm text-red-600">
          {error}
        </div>
      ) : null}
    </div>
  );
}
