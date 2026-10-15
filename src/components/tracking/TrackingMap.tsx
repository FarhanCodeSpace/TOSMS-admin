"use client";

import { useEffect, useRef, useState } from "react";
import type { ActiveTrackingRide } from "@/app/dashboard/tracking/page";
import { loadGoogleMaps } from "@/lib/googleMaps";
import { DEFAULT_MAP_CENTER, STANDARD_MAP_OPTIONS } from "@/lib/mapConfig";

type TrackingMapProps = {
  activeRides: ActiveTrackingRide[];
  selectedRideId?: string | null;
  focusedDriverId: string | null;
  onDriverSelect: (driverId: string) => void;
  isLoadingInitialData: boolean;
};

function asNumber(value: unknown) {
  return typeof value === "number" ? value : Number(value);
}

function validPosition(lat: number, lng: number) {
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export default function TrackingMap({
  activeRides,
  selectedRideId,
  focusedDriverId,
  onDriverSelect,
  isLoadingInitialData,
}: TrackingMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRefs = useRef<Record<string, google.maps.Marker>>({});
  const infoRefs = useRef<Record<string, google.maps.InfoWindow>>({});
  const overlaysRef = useRef<Array<google.maps.Marker | google.maps.Polyline>>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let disposed = false;
    loadGoogleMaps()
      .then((maps) => {
        if (disposed || !containerRef.current) return;
        mapRef.current = new maps.Map(containerRef.current, {
          ...STANDARD_MAP_OPTIONS,
          center: DEFAULT_MAP_CENTER,
          zoom: 11,
        });
        setReady(true);
      })
      .catch((reason: unknown) => {
        if (!disposed) {
          setError(reason instanceof Error ? reason.message : "Google Maps could not be loaded.");
        }
      });

    return () => {
      disposed = true;
      Object.values(markerRefs.current).forEach((marker) => marker.setMap(null));
      overlaysRef.current.forEach((overlay) => overlay.setMap(null));
      mapRef.current = null;
      markerRefs.current = {};
      infoRefs.current = {};
      overlaysRef.current = [];
      setReady(false);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    Object.values(markerRefs.current).forEach((marker) => marker.setMap(null));
    overlaysRef.current.forEach((overlay) => overlay.setMap(null));
    markerRefs.current = {};
    infoRefs.current = {};
    overlaysRef.current = [];

    const bounds = new google.maps.LatLngBounds();
    activeRides.forEach((ride) => {
      const lat = asNumber(ride.latitude);
      const lng = asNumber(ride.longitude);
      if (!validPosition(lat, lng)) return;

      const position = { lat, lng };
      bounds.extend(position);
      const marker = new google.maps.Marker({
        map,
        position,
        title: ride.driverName,
        label: { text: (ride.driverInitials || "DR").slice(0, 2), color: "#fff" },
        zIndex: 1000,
      });
      const infoWindow = new google.maps.InfoWindow({
        content: `<div style="font-size:12px;line-height:1.4"><strong>${escapeHtml(ride.driverName)}</strong><br>${escapeHtml(ride.routeName)}<br>Vehicle: ${escapeHtml(ride.vehiclePlate || "N/A")}<br>Speed: ${Math.max(0, Math.round(ride.speed ?? 0))} km/h</div>`,
      });
      marker.addListener("click", () => {
        infoWindow.open({ map, anchor: marker });
        onDriverSelect(ride.driverId);
      });
      markerRefs.current[ride.driverId] = marker;
      infoRefs.current[ride.driverId] = infoWindow;

      const stops = ride.routeStops
        ? [...ride.routeStops].sort((a, b) => a.order - b.order)
        : [];
      const path = stops
        .map((stop) => ({
          lat: asNumber(stop.coordinates.latitude),
          lng: asNumber(stop.coordinates.longitude),
        }))
        .filter((stop) => validPosition(stop.lat, stop.lng));
      path.forEach((stop) => bounds.extend(stop));
      if (path.length > 1) {
        overlaysRef.current.push(
          new google.maps.Polyline({
            map,
            path,
            strokeColor: "#1A3C5E",
            strokeOpacity: 0.8,
            strokeWeight: 4,
          }),
        );
      }
      path.forEach((stop, index) => {
        overlaysRef.current.push(
          new google.maps.Marker({
            map,
            position: stop,
            label: { text: String(index + 1), color: "#0f172a" },
          }),
        );
      });
    });

    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, 40);
    } else {
      map.setCenter(DEFAULT_MAP_CENTER);
      map.setZoom(11);
    }
  }, [activeRides, onDriverSelect, ready, selectedRideId]);

  useEffect(() => {
    const map = mapRef.current;
    const marker = focusedDriverId ? markerRefs.current[focusedDriverId] : undefined;
    if (!map || !marker) return;
    map.panTo(marker.getPosition()!);
    map.setZoom(14);
    infoRefs.current[focusedDriverId!]?.open({ map, anchor: marker });
  }, [focusedDriverId]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />
      {error ? (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100 p-4 text-center text-sm text-red-600">
          {error}
        </div>
      ) : null}
      {activeRides.length === 0 ? (
        <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-full border border-slate-200 bg-white/95 px-4 py-1.5 text-xs font-semibold text-slate-700 shadow">
          No active rides
        </div>
      ) : null}
      {isLoadingInitialData ? (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-white/55">
          <div className="w-60 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm">
            <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200" />
            <div className="mt-3 h-2.5 w-full animate-pulse rounded bg-slate-200" />
          </div>
        </div>
      ) : null}
    </div>
  );
}
