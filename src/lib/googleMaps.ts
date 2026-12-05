import { importLibrary, setOptions } from "@googlemaps/js-api-loader";

let configured = false;

declare global {
  interface Window {
    gm_authFailure?: () => void;
  }
}

export function loadGoogleMaps(): Promise<typeof google.maps> {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!apiKey || apiKey === "your_key_here") {
    return Promise.reject(
      new Error("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not configured."),
    );
  }

  if (!configured) {
    setOptions({
      key: apiKey,
      v: "weekly",
      authReferrerPolicy: "origin",
    });
    configured = true;
  }

  const authFailure = new Promise<never>((_, reject) => {
    window.gm_authFailure = () => {
      reject(
        new Error(
          "Google Maps rejected this API key. Check Maps JavaScript API, billing, and HTTP referrer restrictions in Google Cloud Console.",
        ),
      );
    };
  });

  const libraries = Promise.all([
    importLibrary("maps"),
    importLibrary("marker"),
  ]).then(() => google.maps);

  return Promise.race([libraries, authFailure]);
}
