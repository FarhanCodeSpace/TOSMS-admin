"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import { doc, onSnapshot, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { COLLECTIONS } from "@/lib/collections";

// ─── Types ────────────────────────────────────────────────────────────────────

/** Firestore document shape written by the mobile `useVehicleTracker` hook. */
interface LiveLocationDoc {
  driverId: string;
  rideId: string;
  location: {
    latitude: number;
    longitude: number;
  };
  heading: number;
  speed: number; // km/h
  updatedAt: Timestamp;
}

export interface VehicleTrackingMapProps {
  /** Firestore document ID inside `liveLocations` collection. */
  rideId: string;
  /** Display name for the driver. */
  driverName: string;
  /** Display name for the vehicle / route. */
  vehicleName?: string;
  /** Vehicle type for icon styling. */
  vehicleType?: "van" | "bus" | "coaster";
  /** Initial map center (defaults to Islamabad). */
  initialCenter?: [number, number];
  /** Initial zoom level. */
  initialZoom?: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_CENTER: [number, number] = [33.6844, 73.0479]; // Islamabad
const DEFAULT_ZOOM = 15;

/** Minimum metres before a new reverse-geocode call is allowed. */
const GEOCODE_MIN_DISTANCE_M = 100;
/** Minimum milliseconds between reverse-geocode calls. */
const GEOCODE_THROTTLE_MS = 50_000; // ~50 seconds

/** Haversine distance in metres between two lat/lng points. */
function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6_371_000; // Earth's radius in metres
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Vehicle Marker CSS (injected once) ───────────────────────────────────────

const MARKER_CSS_ID = "tosms-vehicle-marker-css";

function injectMarkerCSS() {
  if (typeof document === "undefined") return;
  if (document.getElementById(MARKER_CSS_ID)) return;

  const style = document.createElement("style");
  style.id = MARKER_CSS_ID;
  style.textContent = `
    .tosms-vehicle-marker {
      transition: transform 1.8s linear !important;
      will-change: transform;
    }
    .tosms-vehicle-marker .vehicle-icon-inner {
      transition: transform 0.3s ease;
      will-change: transform;
    }
  `;
  document.head.appendChild(style);
}

// ─── Custom Vehicle Icon Factory ──────────────────────────────────────────────

function getVehicleEmoji(type?: "van" | "bus" | "coaster"): string {
  switch (type) {
    case "van":
      return "🚐";
    case "coaster":
      return "🚎";
    case "bus":
    default:
      return "🚌";
  }
}

function getVehicleAccent(type?: "van" | "bus" | "coaster") {
  switch (type) {
    case "van":
      return { main: "#059669", glow: "rgba(5,150,105,0.25)" };
    case "coaster":
      return { main: "#7c3aed", glow: "rgba(124,58,237,0.25)" };
    case "bus":
    default:
      return { main: "#2563eb", glow: "rgba(37,99,235,0.25)" };
  }
}

function createVehicleDivIcon(
  heading: number,
  vehicleType?: "van" | "bus" | "coaster",
): L.DivIcon {
  const emoji = getVehicleEmoji(vehicleType);
  const { main, glow } = getVehicleAccent(vehicleType);

  return L.divIcon({
    className: "tosms-vehicle-marker",
    html: `
      <div class="vehicle-icon-inner" style="
        display:flex;
        align-items:center;
        justify-content:center;
        width:52px;
        height:52px;
        border-radius:50%;
        background:radial-gradient(circle at 35% 30%, #1e293b, #0f172a 70%);
        border:2.5px solid ${main};
        box-shadow:
          0 0 0 6px ${glow},
          0 8px 24px rgba(0,0,0,0.35);
        transform: rotate(${heading}deg);
        position:relative;
      ">
        <span style="font-size:22px;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.3));">
          ${emoji}
        </span>
        <!-- Heading direction arrow -->
        <svg
          width="14" height="14"
          viewBox="0 0 24 24"
          fill="${main}"
          style="
            position:absolute;
            top:-8px;
            left:50%;
            transform:translateX(-50%);
            filter:drop-shadow(0 1px 2px rgba(0,0,0,0.25));
          "
        >
          <polygon points="12,2 20,14 12,10 4,14" />
        </svg>
        <!-- Pulsing ring (live indicator) -->
        <span style="
          position:absolute;
          inset:-8px;
          border-radius:50%;
          border:2px solid ${main};
          opacity:0.4;
          animation:tosms-pulse 2s ease-out infinite;
        "></span>
      </div>
    `,
    iconSize: [52, 52],
    iconAnchor: [26, 26],
    popupAnchor: [0, -30],
  });
}

// Inject pulse animation
function injectPulseAnimation() {
  if (typeof document === "undefined") return;
  const id = "tosms-pulse-keyframes";
  if (document.getElementById(id)) return;
  const style = document.createElement("style");
  style.id = id;
  style.textContent = `
    @keyframes tosms-pulse {
      0% { transform: scale(1); opacity: 0.4; }
      70% { transform: scale(1.5); opacity: 0; }
      100% { transform: scale(1.5); opacity: 0; }
    }
  `;
  document.head.appendChild(style);
}

// ─── Map Controller (Camera Follow) ──────────────────────────────────────────

interface MapControllerProps {
  position: [number, number] | null;
}

function MapController({ position }: MapControllerProps) {
  const map = useMap();

  useEffect(() => {
    if (!position) return;
    map.panTo(position, { animate: true, duration: 1.5 });
  }, [map, position]);

  return null;
}

// ─── Connection Status Logic ──────────────────────────────────────────────────

function getConnectionStatus(updatedAt: Timestamp | null): {
  isLive: boolean;
  label: string;
  secondsAgo: number;
} {
  if (!updatedAt) return { isLive: false, label: "Waiting…", secondsAgo: -1 };

  const secondsAgo = Math.max(
    0,
    Math.floor((Date.now() - updatedAt.toDate().getTime()) / 1000),
  );

  if (secondsAgo <= 30) {
    return { isLive: true, label: "Live", secondsAgo };
  }
  return {
    isLive: false,
    label: `Offline (${secondsAgo}s ago)`,
    secondsAgo,
  };
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function VehicleTrackingMap({
  rideId,
  driverName,
  vehicleName,
  vehicleType,
  initialCenter,
  initialZoom,
}: VehicleTrackingMapProps) {
  // ── State ──
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [heading, setHeading] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [updatedAt, setUpdatedAt] = useState<Timestamp | null>(null);
  const [address, setAddress] = useState<string>("Resolving address…");
  const [isFirstLoad, setIsFirstLoad] = useState(true);

  // ── Refs for throttled geocoding ──
  const lastGeocodedPos = useRef<{ lat: number; lng: number } | null>(null);
  const lastGeocodedTime = useRef<number>(0);
  const geocodeAbortRef = useRef<AbortController | null>(null);

  // ── Tick for live status refresh ──
  const [, setTick] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 5_000);
    return () => clearInterval(interval);
  }, []);

  // ── Inject CSS once ──
  useEffect(() => {
    injectMarkerCSS();
    injectPulseAnimation();
  }, []);

  // ── Connection status (recomputed every tick) ──
  const connectionStatus = useMemo(
    () => getConnectionStatus(updatedAt),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [updatedAt, /* tick dependency is implicit via setTick forcing re-render */],
  );

  // ── Reverse Geocoding (throttled + distance-gated) ──
  const reverseGeocode = useCallback(
    async (lat: number, lng: number) => {
      const now = Date.now();

      // Check distance gate
      if (lastGeocodedPos.current) {
        const dist = haversineDistance(
          lastGeocodedPos.current.lat,
          lastGeocodedPos.current.lng,
          lat,
          lng,
        );
        if (dist < GEOCODE_MIN_DISTANCE_M && now - lastGeocodedTime.current < GEOCODE_THROTTLE_MS) {
          return; // Skip — hasn't moved enough AND hasn't been long enough
        }
      }

      // Check time throttle
      if (now - lastGeocodedTime.current < GEOCODE_THROTTLE_MS) {
        return;
      }

      // Abort previous in-flight request
      geocodeAbortRef.current?.abort();
      const controller = new AbortController();
      geocodeAbortRef.current = controller;

      try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`;
        const res = await fetch(url, {
          signal: controller.signal,
          headers: {
            "Accept-Language": "en",
          },
        });

        if (!res.ok) throw new Error(`Geocode HTTP ${res.status}`);

        const data = await res.json();
        const displayName =
          data.address?.road ||
          data.address?.suburb ||
          data.display_name?.split(",").slice(0, 3).join(", ") ||
          "Unknown location";

        setAddress(displayName);
        lastGeocodedPos.current = { lat, lng };
        lastGeocodedTime.current = now;
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        console.warn("[VehicleTrackingMap] Geocode failed:", err);
      }
    },
    [],
  );

  // ── Firestore Real-Time Listener ──
  useEffect(() => {
    if (!rideId) return;

    const docRef = doc(db, COLLECTIONS.LIVE_LOCATIONS, rideId);

    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (!snapshot.exists()) return;

        const data = snapshot.data() as LiveLocationDoc;
        const lat = data.location?.latitude;
        const lng = data.location?.longitude;

        if (
          typeof lat !== "number" ||
          typeof lng !== "number" ||
          !Number.isFinite(lat) ||
          !Number.isFinite(lng)
        ) {
          return;
        }

        setPosition([lat, lng]);
        setHeading(data.heading ?? 0);
        setSpeed(data.speed ?? 0);
        setUpdatedAt(data.updatedAt ?? null);
        setIsFirstLoad(false);

        // Fire reverse geocode (internally throttled)
        reverseGeocode(lat, lng);
      },
      (error) => {
        console.error("[VehicleTrackingMap] Firestore listener error:", error);
      },
    );

    return () => {
      unsubscribe();
      geocodeAbortRef.current?.abort();
    };
  }, [rideId, reverseGeocode]);

  // ── Dynamic Leaflet Icon ──
  const vehicleIcon = useMemo(
    () => createVehicleDivIcon(heading, vehicleType),
    [heading, vehicleType],
  );

  // ── Map center (first load uses initialCenter or DEFAULT, then follows vehicle) ──
  const mapCenter = position ?? initialCenter ?? DEFAULT_CENTER;

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 shadow-lg">
      {/* ─── Loading Skeleton ─── */}
      {isFirstLoad && (
        <div className="absolute inset-0 z-[500] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4">
            <div className="relative h-16 w-16">
              <div className="absolute inset-0 rounded-full border-4 border-slate-600" />
              <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-blue-500" />
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold text-white">
                Connecting to vehicle…
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Waiting for GPS signal from {driverName}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ─── The Leaflet Map ─── */}
      <MapContainer
        center={mapCenter}
        zoom={initialZoom ?? DEFAULT_ZOOM}
        scrollWheelZoom
        zoomControl
        attributionControl
        className="h-full w-full"
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Camera follow controller */}
        <MapController position={position} />

        {/* Vehicle marker */}
        {position && (
          <Marker position={position} icon={vehicleIcon}>
            <Popup>
              <div className="min-w-[180px]">
                <p className="text-sm font-bold text-slate-900">{driverName}</p>
                {vehicleName && (
                  <p className="text-xs text-slate-600">{vehicleName}</p>
                )}
                <p className="mt-1 text-xs text-slate-500">
                  Speed: {Math.round(speed)} km/h
                </p>
                <p className="text-xs text-slate-500">
                  Heading: {Math.round(heading)}°
                </p>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>

      {/* ─── Floating Overlay Card ─── */}
      <div
        className="
          pointer-events-auto absolute bottom-4 left-4 z-[450]
          w-[320px] overflow-hidden rounded-2xl
          border border-white/20
          bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95
          shadow-2xl shadow-black/30
          backdrop-blur-xl
          transition-all duration-300
        "
      >
        {/* Header strip */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-3">
            {/* Vehicle type icon */}
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl text-lg"
              style={{
                background: `linear-gradient(135deg, ${getVehicleAccent(vehicleType).main}33, ${getVehicleAccent(vehicleType).main}11)`,
                border: `1px solid ${getVehicleAccent(vehicleType).main}44`,
              }}
            >
              {getVehicleEmoji(vehicleType)}
            </div>
            <div>
              <p className="text-sm font-bold text-white leading-tight">
                {driverName}
              </p>
              {vehicleName && (
                <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                  {vehicleName}
                </p>
              )}
            </div>
          </div>

          {/* Connection badge */}
          <div
            className={`
              flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold
              ${
                connectionStatus.isLive
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25"
                  : "bg-slate-600/30 text-slate-400 border border-slate-500/25"
              }
            `}
          >
            <span
              className={`
                inline-block h-2 w-2 rounded-full
                ${
                  connectionStatus.isLive
                    ? "bg-emerald-400 animate-pulse"
                    : "bg-slate-500"
                }
              `}
            />
            {connectionStatus.label}
          </div>
        </div>

        {/* Metrics row */}
        <div className="grid grid-cols-2 gap-px bg-white/5">
          {/* Speed */}
          <div className="flex flex-col items-center py-3 px-3">
            <span className="text-[10px] uppercase tracking-wider text-slate-500 font-medium">
              Speed
            </span>
            <span className="mt-0.5 text-xl font-black text-white tabular-nums">
              {Math.round(speed)}
            </span>
            <span className="text-[10px] text-slate-500 -mt-0.5">km/h</span>
          </div>
          {/* Heading */}
          <div className="flex flex-col items-center py-3 px-3 border-l border-white/5">
            <span className="text-[10px] uppercase tracking-wider text-slate-500 font-medium">
              Heading
            </span>
            <span className="mt-0.5 text-xl font-black text-white tabular-nums">
              {Math.round(heading)}°
            </span>
            <span className="text-[10px] text-slate-500 -mt-0.5">
              {getCompassDirection(heading)}
            </span>
          </div>
        </div>

        {/* Address bar */}
        <div className="border-t border-white/5 px-4 py-2.5">
          <div className="flex items-start gap-2">
            <svg
              className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-slate-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            <p className="text-[11px] leading-snug text-slate-400 line-clamp-2">
              {address}
            </p>
          </div>
        </div>

        {/* Coordinates footer */}
        {position && (
          <div className="border-t border-white/5 px-4 py-2 flex items-center justify-between">
            <span className="text-[10px] text-slate-600 font-mono tabular-nums">
              {position[0].toFixed(6)}, {position[1].toFixed(6)}
            </span>
            {updatedAt && (
              <span className="text-[10px] text-slate-600">
                {updatedAt.toDate().toLocaleTimeString("en-PK", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getCompassDirection(deg: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const index = Math.round(((deg % 360) + 360) % 360 / 45) % 8;
  return dirs[index];
}
