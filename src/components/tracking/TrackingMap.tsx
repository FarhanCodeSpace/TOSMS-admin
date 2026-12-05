"use client";

import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import type { ActiveTrackingRide } from "@/app/dashboard/tracking/page";
import {
  addBaseLayer,
  DEFAULT_MAP_CENTER,
  escapeHtml,
  fetchRoadRoute,
  labelIcon,
  loadLeaflet,
} from "@/lib/leafletMap";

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

function popupHtml(ride: ActiveTrackingRide) {
  return `<div style="font-size:12px;line-height:1.4"><strong>${escapeHtml(ride.driverName)}</strong><br>${escapeHtml(ride.routeName)}<br>Vehicle: ${escapeHtml(ride.vehiclePlate || "N/A")}<br>Speed: ${Math.max(0, Math.round(ride.speed ?? 0))} km/h</div>`;
}

function stopPath(ride: ActiveTrackingRide): [number, number][] {
  return [...(ride.routeStops ?? [])]
    .sort((a, b) => a.order - b.order)
    .map((s) => [asNumber(s.coordinates.latitude), asNumber(s.coordinates.longitude)] as [number, number])
    .filter(([lat, lng]) => validPosition(lat, lng));
}

/**
 * Live map of all active rides. Leaflet + OpenStreetMap (free, no key).
 * Markers are moved in place on each location update; routes are only
 * redrawn when a ride's stops change, and the view only auto-fits when
 * the set of active rides changes — so the map doesn't jump around.
 */
export default function TrackingMap({
  activeRides,
  focusedDriverId,
  onDriverSelect,
  isLoadingInitialData,
}: TrackingMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const LRef = useRef<typeof Leaflet | null>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const driverMarkers = useRef<Record<string, Leaflet.Marker>>({});
  const routeLayers = useRef<Record<string, { key: string; layer: Leaflet.LayerGroup }>>({});
  const fittedKey = useRef<string>("");
  const onSelectRef = useRef(onDriverSelect);
  onSelectRef.current = onDriverSelect;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let disposed = false;
    loadLeaflet().then((L) => {
      if (disposed || !containerRef.current) return;
      LRef.current = L;
      mapRef.current = L.map(containerRef.current).setView(DEFAULT_MAP_CENTER, 11);
      addBaseLayer(L, mapRef.current);
      setReady(true);
    });
    return () => {
      disposed = true;
      mapRef.current?.remove();
      mapRef.current = null;
      driverMarkers.current = {};
      routeLayers.current = {};
      fittedKey.current = "";
    };
  }, []);

  useEffect(() => {
    const L = LRef.current;
    const map = mapRef.current;
    if (!ready || !L || !map) return;

    const liveRideIds = new Set(activeRides.map((r) => r.rideId));
    const liveDriverIds = new Set(activeRides.map((r) => r.driverId));

    // Remove rides/drivers that are no longer active.
    Object.entries(routeLayers.current).forEach(([rideId, { layer }]) => {
      if (!liveRideIds.has(rideId)) {
        layer.remove();
        delete routeLayers.current[rideId];
      }
    });
    Object.entries(driverMarkers.current).forEach(([driverId, marker]) => {
      if (!liveDriverIds.has(driverId)) {
        marker.remove();
        delete driverMarkers.current[driverId];
      }
    });

    const allPoints: [number, number][] = [];

    activeRides.forEach((ride) => {
      // Route + stops (redraw only if stops changed).
      const path = stopPath(ride);
      allPoints.push(...path);
      const key = JSON.stringify(path);
      if (routeLayers.current[ride.rideId]?.key !== key) {
        routeLayers.current[ride.rideId]?.layer.remove();
        const layer = L.layerGroup().addTo(map);
        routeLayers.current[ride.rideId] = { key, layer };
        path.forEach((p, i) => L.marker(p, { icon: labelIcon(L, String(i + 1), "#E63946", 24) }).addTo(layer));
        fetchRoadRoute(path).then((road) => {
          if (routeLayers.current[ride.rideId]?.layer === layer && road.length > 1) {
            L.polyline(road, { color: "#1A3C5E", weight: 4, opacity: 0.8 }).addTo(layer);
          }
        });
      }

      // Driver marker (move in place).
      const lat = asNumber(ride.latitude);
      const lng = asNumber(ride.longitude);
      if (!validPosition(lat, lng)) return;
      allPoints.push([lat, lng]);
      const existing = driverMarkers.current[ride.driverId];
      if (existing) {
        existing.setLatLng([lat, lng]);
        existing.setPopupContent(popupHtml(ride));
      } else {
        const marker = L.marker([lat, lng], {
          icon: labelIcon(L, (ride.driverInitials || "DR").slice(0, 2), "#1A3C5E", 34),
          zIndexOffset: 1000,
          title: ride.driverName,
        })
          .bindPopup(popupHtml(ride))
          .on("click", () => onSelectRef.current(ride.driverId))
          .addTo(map);
        driverMarkers.current[ride.driverId] = marker;
      }
    });

    // Auto-fit only when the set of active rides changes.
    const setKey = [...liveRideIds].sort().join(",");
    if (setKey !== fittedKey.current && allPoints.length) {
      fittedKey.current = setKey;
      if (allPoints.length > 1) map.fitBounds(allPoints, { padding: [40, 40], maxZoom: 15 });
      else map.setView(allPoints[0], 14);
    }
  }, [activeRides, ready]);

  useEffect(() => {
    const map = mapRef.current;
    const marker = focusedDriverId ? driverMarkers.current[focusedDriverId] : undefined;
    if (!map || !marker) return;
    map.setView(marker.getLatLng(), 14);
    marker.openPopup();
  }, [focusedDriverId]);

  return (
    <div className="relative z-0 h-full w-full">
      <div ref={containerRef} className="h-full w-full" />
      {activeRides.length === 0 ? (
        <div className="pointer-events-none absolute left-1/2 top-4 z-[1000] -translate-x-1/2 rounded-full border border-slate-200 bg-white/95 px-4 py-1.5 text-xs font-semibold text-slate-700 shadow">
          No active rides
        </div>
      ) : null}
      {isLoadingInitialData ? (
        <div className="pointer-events-none absolute inset-0 z-[1000] flex items-center justify-center bg-white/55">
          <div className="w-60 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm">
            <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200" />
            <div className="mt-3 h-2.5 w-full animate-pulse rounded bg-slate-200" />
          </div>
        </div>
      ) : null}
    </div>
  );
}
