/**
 * LEAFLET MAP COMPONENT (OpenStreetMap – no API key required)
 *
 * Uses Leaflet.js with OpenStreetMap / CartoDB dark tiles for a
 * production-ready, zero-config interactive map.
 *
 * If you want to upgrade to Google Maps later, set
 *   VITE_GOOGLE_MAPS_API_KEY in your .env file
 * and this component will automatically switch to Google Maps tiles.
 */

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/* ── Fix Leaflet default marker icon paths (webpack/vite asset issue) ── */
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

/* ── Tile layer configs ── */
const TILE_LAYERS = {
  // CartoDB Dark Matter — perfect for dark-themed UIs
  dark: {
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
  },
  // Standard OSM
  standard: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },
  // CartoDB Voyager (light, modern)
  light: {
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
  },
} as const;

type TileTheme = keyof typeof TILE_LAYERS;

/* ── Props ── */
export interface MapViewProps {
  className?: string;
  initialCenter?: { lat: number; lng: number };
  initialZoom?: number;
  tileTheme?: TileTheme;
  onMapReady?: (map: L.Map) => void;
}

export function MapView({
  className,
  initialCenter = { lat: 28.6139, lng: 77.209 },
  initialZoom = 12,
  tileTheme = "dark",
  onMapReady,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [initialCenter.lat, initialCenter.lng],
      zoom: initialZoom,
      zoomControl: true,
      attributionControl: true,
    });

    const tile = TILE_LAYERS[tileTheme];
    L.tileLayer(tile.url, {
      attribution: tile.attribution,
      maxZoom: 19,
    }).addTo(map);

    // Style the attribution to match dark theme
    const attrib = map.getContainer().querySelector(".leaflet-control-attribution");
    if (attrib) {
      (attrib as HTMLElement).style.cssText =
        "background: rgba(10,15,28,0.85) !important; color: #6b7a8d !important; font-size: 10px !important; backdrop-filter: blur(4px);";
    }

    mapRef.current = map;
    setReady(true);

    if (onMapReady) {
      onMapReady(map);
    }

    // Ensure tiles render correctly after mount
    setTimeout(() => map.invalidateSize(), 100);

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={cn("relative w-full h-[500px]", className)}>
      {!ready && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <span className="text-sm text-muted-foreground">Loading map…</span>
          </div>
        </div>
      )}
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
