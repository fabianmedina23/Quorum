"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin, Loader2 } from "lucide-react";
import type { ItineraryBlock } from "@/lib/types";

const MAPBOX_VERSION = "3.21.0";
const MAPBOX_CSS_ID = "mapbox-gl-css";
const MAPBOX_JS_ID = "mapbox-gl-js";

interface MapViewProps {
  destination: string;
  blocks: ItineraryBlock[];
  participantCount: number;
}

/** Strip verbose/alternative text Claude sometimes adds to location strings */
function cleanLocationQuery(raw: string): string {
  let q = raw.replace(/\s*\([^)]*\)/g, "").trim();
  q = q.split(/\s+or\s+/i)[0].trim();
  q = q.split(/\s*\/\s*/)[0].trim();
  if (q.length > 120) q = q.slice(0, 120).trim();
  return q;
}

async function geocodeLocation(
  query: string,
  proximity: [number, number] | null,
  token: string
): Promise<[number, number] | null> {
  try {
    const cleaned = cleanLocationQuery(query);
    if (!cleaned) return null;
    const encoded = encodeURIComponent(cleaned);
    const prox = proximity ? `&proximity=${proximity[0]},${proximity[1]}` : "";
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encoded}.json?access_token=${token}&limit=1${prox}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.features?.length > 0) {
      return data.features[0].center as [number, number];
    }
  } catch {
    // Geocoding failed silently
  }
  return null;
}

/** Load Mapbox GL JS + CSS from CDN, bypassing webpack worker bundling issues */
function loadMapboxCDN(): Promise<void> {
  return new Promise((resolve, reject) => {
    // CSS
    if (!document.getElementById(MAPBOX_CSS_ID)) {
      const link = document.createElement("link");
      link.id = MAPBOX_CSS_ID;
      link.rel = "stylesheet";
      link.href = `https://api.mapbox.com/mapbox-gl-js/v${MAPBOX_VERSION}/mapbox-gl.css`;
      document.head.appendChild(link);
    }

    // JS — if already loaded, resolve immediately
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((window as any).mapboxgl) {
      resolve();
      return;
    }

    if (document.getElementById(MAPBOX_JS_ID)) {
      // Script tag exists but window.mapboxgl not set yet — wait for it
      const existing = document.getElementById(MAPBOX_JS_ID) as HTMLScriptElement;
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", reject);
      return;
    }

    const script = document.createElement("script");
    script.id = MAPBOX_JS_ID;
    script.src = `https://api.mapbox.com/mapbox-gl-js/v${MAPBOX_VERSION}/mapbox-gl.js`;
    script.onload = () => resolve();
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

function createMarkerEl(label: string, isSplit: boolean): HTMLElement {
  const el = document.createElement("div");
  el.style.cssText = `
    width: 28px; height: 28px; border-radius: 50%;
    background-color: ${isSplit ? "#d97706" : "#e8563a"};
    border: 2px solid white;
    display: flex; align-items: center; justify-content: center;
    color: white; font-size: 11px; font-weight: 700;
    box-shadow: 0 2px 8px rgba(0,0,0,0.25);
    cursor: pointer;
    transition: transform 0.15s;
    font-family: inherit;
  `;
  el.textContent = label;
  el.addEventListener("mouseenter", () => { el.style.transform = "scale(1.2)"; });
  el.addEventListener("mouseleave", () => { el.style.transform = "scale(1)"; });
  return el;
}

export default function MapView({ destination, blocks, participantCount }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapRef = useRef<any>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "no-token" | "error">("loading");

  console.log("[MapView] render, status:", status, "destination:", destination);

  useEffect(() => {
    console.log("[MapView] useEffect fired");
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    if (!token) {
      setStatus("no-token");
      return;
    }
    const tok = token;

    let cancelled = false;

    async function initMap() {
      console.log("[MapView] initMap start");
      // Load Mapbox GL from CDN — avoids webpack worker bundling issues
      await loadMapboxCDN();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      console.log("[MapView] CDN loaded, window.mapboxgl:", !!(window as any).mapboxgl);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mapboxgl = (window as any).mapboxgl;
      if (!mapboxgl) throw new Error("mapboxgl not available after CDN load");

      mapboxgl.accessToken = tok;

      const center = await geocodeLocation(destination, null, tok);
      if (cancelled || !center || !containerRef.current) {
        if (!cancelled) setStatus("error");
        return;
      }

      console.log("[MapView] container size:", containerRef.current?.offsetWidth, "x", containerRef.current?.offsetHeight);
      const map = new mapboxgl.Map({
        container: containerRef.current,
        style: "mapbox://styles/mapbox/light-v11",
        center,
        zoom: 13,
        attributionControl: false,
      });

      mapRef.current = map;

      map.addControl(new mapboxgl.AttributionControl({ compact: true }));
      map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "bottom-right");

      // Geocode all block locations in parallel while map style loads
      const blockLocations = await Promise.all(
        blocks.map((b) =>
          geocodeLocation(`${b.location}, ${destination}`, center, tok)
        )
      );

      if (cancelled) {
        map.remove();
        return;
      }

      map.on("load", () => {
        if (cancelled) return;
        map.resize();

        const validCoords: [number, number][] = [];

        blocks.forEach((block, i) => {
          const coords = blockLocations[i];
          if (!coords) return;

          validCoords.push(coords);

          const el = createMarkerEl(String(i + 1), block.is_split);

          const attendeesStr =
            block.attendees === "all"
              ? `All ${participantCount}`
              : (block.attendees as string[]).join(", ");

          const popup = new mapboxgl.Popup({
            offset: 16,
            closeButton: false,
            className: "quorum-popup",
          }).setHTML(`
            <div style="font-family: inherit; padding: 2px 0;">
              <p style="font-weight: 600; font-size: 13px; margin: 0 0 2px 0; color: #1a1a1a;">${block.title}</p>
              <p style="font-size: 11px; color: #666; margin: 0 0 4px 0;">${block.location}</p>
              <div style="display:flex; gap: 6px; flex-wrap: wrap;">
                <span style="font-size: 10px; font-weight: 600; padding: 2px 7px; border-radius: 20px; background: ${block.is_split ? "#fef3c7" : "#fff0ed"}; color: ${block.is_split ? "#92400e" : "#c2410c"};">${attendeesStr}</span>
                <span style="font-size: 10px; color: #888;">${block.estimated_cost}</span>
              </div>
            </div>
          `);

          new mapboxgl.Marker({ element: el })
            .setLngLat(coords)
            .setPopup(popup)
            .addTo(map);
        });

        if (validCoords.length >= 2) {
          map.addSource("route", {
            type: "geojson",
            data: {
              type: "Feature",
              geometry: { type: "LineString", coordinates: validCoords },
              properties: {},
            },
          });

          map.addLayer({
            id: "route-line",
            type: "line",
            source: "route",
            layout: { "line-join": "round", "line-cap": "round" },
            paint: {
              "line-color": "#e8563a",
              "line-width": 2,
              "line-dasharray": [2, 3],
              "line-opacity": 0.6,
            },
          });

          const bounds = validCoords.reduce(
            (b, c) => b.extend(c),
            new mapboxgl.LngLatBounds(validCoords[0], validCoords[0])
          );
          map.fitBounds(bounds, { padding: 60, maxZoom: 15, duration: 500 });
        }

        setStatus("ready");
      });
    }

    initMap().catch((err) => {
      console.error("[MapView] error:", err);
      if (!cancelled) setStatus("error");
    });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destination, JSON.stringify(blocks.map((b) => b.location))]);

  if (status === "no-token") {
    return (
      <div className="h-[320px] rounded-2xl bg-muted/50 border border-border/60 flex flex-col items-center justify-center gap-3">
        <MapPin className="w-8 h-8 text-muted-foreground/40" />
        <div className="text-center">
          <p className="text-sm font-medium text-muted-foreground">Map unavailable</p>
          <p className="text-xs text-muted-foreground/70 mt-0.5">
            Add NEXT_PUBLIC_MAPBOX_TOKEN to .env.local
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative h-[320px] lg:h-[420px] rounded-2xl overflow-hidden border border-border/60 shadow-sm"
    >
      {status === "loading" && (
        <div className="absolute inset-0 z-10 bg-muted/80 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      )}
      {status === "error" && (
        <div className="absolute inset-0 z-10 bg-muted/50 flex flex-col items-center justify-center gap-2">
          <MapPin className="w-8 h-8 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">Could not load map</p>
        </div>
      )}
    </div>
  );
}
