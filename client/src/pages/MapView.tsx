import L from "leaflet";
import { ISSUE_TYPES, formatDate, getStatusBadgeClass } from "@/lib/civic";
import { trpc } from "@/lib/trpc";
import { motion } from "framer-motion";
import { Filter, Loader2, Map, X } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Link } from "wouter";
import { MapView as LeafletMapView } from "../components/Map";
import NavBar from "../components/NavBar";
import { Button } from "../components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";

type ComplaintRow = {
  complaint: {
    id: number;
    title: string;
    description: string;
    issueType: string;
    location: string;
    latitude: string | null;
    longitude: string | null;
    status: string;
    priority: string;
    createdAt: Date;
  };
  user: { id: number; name: string | null } | null;
};

// Default city coordinates (New Delhi)
const DEFAULT_CENTER = { lat: 28.6139, lng: 77.209 };

// Issue type emoji icons for map markers
const ISSUE_ICONS: Record<string, string> = {
  pothole: "🕳️",
  streetlight: "💡",
  garbage: "🗑️",
  water: "💧",
  fire: "🔥",
  tree: "🌳",
  construction: "🚧",
  other: "📋",
};

// Status colours used for marker rings
const statusColor = (status: string) => {
  if (status === "Open") return "#ef4444";
  if (status === "In Progress") return "#f59e0b";
  return "#22c55e";
};

export default function MapView() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintRow | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);

  const { data: complaints, isLoading } = trpc.complaints.list.useQuery({
    status: statusFilter !== "all" ? statusFilter : undefined,
    issueType: typeFilter !== "all" ? typeFilter : undefined,
    limit: 200,
  });

  /** Build a circular Leaflet DivIcon with emoji + status-coloured ring */
  const createIcon = (complaint: ComplaintRow["complaint"]) => {
    const color = statusColor(complaint.status);
    const icon = ISSUE_ICONS[complaint.issueType] ?? "📋";
    return L.divIcon({
      className: "", // prevent leaflet's default icon class
      iconSize: [36, 36],
      iconAnchor: [18, 18],
      popupAnchor: [0, -20],
      html: `<div style="
        width:36px; height:36px; border-radius:50%;
        background:${color}22; border:2px solid ${color};
        box-shadow:0 0 10px ${color}60;
        display:flex; align-items:center; justify-content:center;
        font-size:16px; cursor:pointer; transition:transform .2s;
      " onmouseenter="this.style.transform='scale(1.25)'"
         onmouseleave="this.style.transform='scale(1)'"
      >${icon}</div>`,
    });
  };

  /** Clear previous markers and place new ones */
  const placeMarkers = useCallback(
    (map: L.Map, rows: ComplaintRow[]) => {
      // remove old markers
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      rows.forEach((row) => {
        const lat = row.complaint.latitude ? parseFloat(row.complaint.latitude) : null;
        const lng = row.complaint.longitude ? parseFloat(row.complaint.longitude) : null;

        const position: L.LatLngExpression =
          lat && lng
            ? [lat, lng]
            : [
                DEFAULT_CENTER.lat + (Math.random() - 0.5) * 0.08,
                DEFAULT_CENTER.lng + (Math.random() - 0.5) * 0.08,
              ];

        const marker = L.marker(position, { icon: createIcon(row.complaint) })
          .addTo(map)
          .on("click", () => {
            setSelectedComplaint(row);
            map.flyTo(position, 15, { duration: 0.8 });
          });

        markersRef.current.push(marker);
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  /** Called once by <LeafletMapView> when the map is ready */
  const handleMapReady = useCallback(
    (map: L.Map) => {
      mapRef.current = map;
      if (complaints) placeMarkers(map, complaints);
    },
    [complaints, placeMarkers]
  );

  // Re-place markers whenever data or filters change
  if (mapRef.current && complaints) {
    placeMarkers(mapRef.current, complaints);
  }

  const badgeClass = selectedComplaint
    ? getStatusBadgeClass(selectedComplaint.complaint.status)
    : "";

  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <div className="pt-16 flex flex-col h-screen">
        {/* Toolbar */}
        <div className="bg-card border-b border-border px-4 py-3 flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Map className="w-4 h-4 text-primary" />
            <h1 className="font-display font-semibold text-sm">
              Live <span className="text-gradient-cyan">Map View</span>
            </h1>
          </div>
          <div className="flex items-center gap-2 ml-auto flex-wrap">
            {isLoading && <Loader2 className="w-4 h-4 animate-spin text-primary" />}
            <span className="text-xs text-muted-foreground">
              {complaints?.length ?? 0} complaints
            </span>

            <Select
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v)}
            >
              <SelectTrigger className="h-8 w-36 text-xs bg-background border-border">
                <Filter className="w-3 h-3 mr-1 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Open">Open</SelectItem>
                <SelectItem value="In Progress">In Progress</SelectItem>
                <SelectItem value="Resolved">Resolved</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={typeFilter}
              onValueChange={(v) => setTypeFilter(v)}
            >
              <SelectTrigger className="h-8 w-36 text-xs bg-background border-border">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                <SelectItem value="all">All Types</SelectItem>
                {ISSUE_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value} className="text-xs">
                    {t.icon} {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-3 text-xs text-muted-foreground ml-2">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Open
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> In Progress
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-green-500" /> Resolved
            </span>
          </div>
        </div>

        {/* Map + Detail Panel */}
        <div className="flex-1 relative overflow-hidden">
          <LeafletMapView
            className="w-full h-full"
            initialCenter={DEFAULT_CENTER}
            initialZoom={13}
            onMapReady={handleMapReady}
          />

          {/* Complaint detail panel */}
          {selectedComplaint && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="absolute top-4 right-4 w-80 bg-card border border-border rounded-xl shadow-2xl overflow-hidden"
              style={{ boxShadow: "0 0 30px oklch(0.72 0.18 195 / 0.15)" }}
            >
              <div className="flex items-center justify-between p-4 border-b border-border">
                <div className="flex items-center gap-2">
                  <span className="text-xl">
                    {ISSUE_TYPES.find(
                      (t) => t.value === selectedComplaint.complaint.issueType
                    )?.icon}
                  </span>
                  <span className="text-xs font-medium text-muted-foreground capitalize">
                    {ISSUE_TYPES.find(
                      (t) => t.value === selectedComplaint.complaint.issueType
                    )?.label}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${badgeClass}`}
                  >
                    {selectedComplaint.complaint.status}
                  </span>
                  <button
                    onClick={() => setSelectedComplaint(null)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-4">
                <h3 className="font-semibold text-foreground mb-1 text-sm">
                  {selectedComplaint.complaint.title}
                </h3>
                <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
                  {selectedComplaint.complaint.description}
                </p>

                <div className="space-y-1.5 text-xs text-muted-foreground mb-4">
                  <div className="flex items-center gap-1.5">
                    <Map className="w-3 h-3" />
                    {selectedComplaint.complaint.location}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className="capitalize font-medium"
                      style={{
                        color:
                          selectedComplaint.complaint.priority === "high"
                            ? "#ef4444"
                            : selectedComplaint.complaint.priority === "medium"
                              ? "#f59e0b"
                              : "#60a5fa",
                      }}
                    >
                      {selectedComplaint.complaint.priority} priority
                    </span>
                  </div>
                  <div>{formatDate(selectedComplaint.complaint.createdAt)}</div>
                </div>

                <Link href={`/complaints/${selectedComplaint.complaint.id}`}>
                  <Button
                    size="sm"
                    className="w-full bg-primary text-primary-foreground hover:bg-primary/90 text-xs"
                  >
                    View Full Details
                  </Button>
                </Link>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
