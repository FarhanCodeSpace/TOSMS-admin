"use client";

import { useEffect, useRef, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { COLLECTIONS } from "@/lib/collections";
import { useAuth } from "@/context/AuthContext";

type SosAlert = {
  id: string;
  routeIds: string[];
  raisedBy: string;
  raisedByName: string;
  raisedByRole: "student" | "driver";
  raisedByPhone?: string;
  location: { latitude: number; longitude: number } | null;
  createdAt?: Timestamp;
};

function timeAgo(ts?: Timestamp) {
  const ms = ts?.toMillis?.();
  if (!ms) return "just now";
  const min = Math.floor((Date.now() - ms) / 60000);
  return min < 1 ? "just now" : min < 60 ? `${min} min ago` : `${Math.floor(min / 60)} h ago`;
}

/** Short alarm tone with Web Audio — no sound file needed. */
function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.35, 0.7].forEach((t) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.value = 0.15;
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + t);
      osc.stop(ctx.currentTime + t + 0.2);
    });
  } catch {
    // Browser blocked audio before user interaction — banner still shows.
  }
}

/**
 * Live SOS alerts from students/drivers on any route. Pinned to the top of
 * every dashboard page until an admin (or the sender) marks it resolved.
 */
export default function SosAlertsBanner() {
  const { currentUser } = useAuth();
  const [alerts, setAlerts] = useState<SosAlert[]>([]);
  const [routeNames, setRouteNames] = useState<Record<string, string>>({});
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!currentUser) return;
    const q = query(collection(db, COLLECTIONS.SOS_ALERTS), where("status", "==", "active"));
    return onSnapshot(
      q,
      (snap) => {
        const next = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<SosAlert, "id">) }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        // Beep only for alerts that arrive while the page is open.
        if (seen.current && next.some((a) => !seen.current!.has(a.id))) beep();
        seen.current = new Set(next.map((a) => a.id));
        setAlerts(next);
      },
      (err) => {
        console.error("SOS alerts listener failed:", err.code, err.message);
        setAlerts([]);
      },
    );
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    return onSnapshot(collection(db, COLLECTIONS.ROUTES), (snap) =>
      setRouteNames(Object.fromEntries(snap.docs.map((d) => [d.id, (d.data().routeName as string) || d.id]))),
    );
  }, [currentUser]);

  const resolve = async (id: string) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, COLLECTIONS.SOS_ALERTS, id), {
        status: "resolved",
        resolvedAt: serverTimestamp(),
        resolvedBy: currentUser.uid,
        resolvedByName: currentUser.fullName || "Admin",
      });
    } catch {
      window.alert("Could not resolve the alert. Check your connection and try again.");
    }
  };

  if (alerts.length === 0) return null;

  return (
    <div className="sticky top-0 z-[60] space-y-2 bg-red-700 px-4 py-3 text-white shadow-lg md:px-6" role="alert">
      {alerts.map((a) => (
        <div key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="animate-pulse text-lg" aria-hidden>
            🚨
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              SOS from {a.raisedByName} ({a.raisedByRole})
            </p>
            <p className="text-sm text-red-100">
              {a.routeIds.map((r) => routeNames[r] || r).join(", ")} · {timeAgo(a.createdAt)}
              {a.raisedByPhone ? ` · ${a.raisedByPhone}` : ""}
            </p>
          </div>
          {a.location && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${a.location.latitude},${a.location.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-red-700 hover:bg-red-50"
            >
              View location
            </a>
          )}
          {a.raisedByPhone && (
            <a
              href={`tel:${a.raisedByPhone}`}
              className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-red-700 hover:bg-red-50"
            >
              Call
            </a>
          )}
          <button
            type="button"
            onClick={() => resolve(a.id)}
            className="rounded-full border border-white px-3 py-1 text-sm font-semibold hover:bg-white/10"
          >
            Mark resolved
          </button>
        </div>
      ))}
    </div>
  );
}
