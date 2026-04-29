import { useAuth } from "@/_core/hooks/useAuth";
import { getGoogleLoginUrl } from "@/const";
import { ISSUE_TYPES } from "@/lib/civic";
import { trpc } from "@/lib/trpc";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Map,
  PlusCircle,
  Shield,
  Zap,
} from "lucide-react";
import { Link } from "wouter";
import NavBar from "../components/NavBar";
import { Button } from "../components/ui/button";

// Floating marker positions for the 3D city scene
const CITY_MARKERS = [
  { type: "pothole", x: 18, y: 55, delay: 0, status: "Open" },
  { type: "streetlight", x: 35, y: 30, delay: 0.4, status: "In Progress" },
  { type: "garbage", x: 55, y: 65, delay: 0.8, status: "Open" },
  { type: "water", x: 70, y: 40, delay: 1.2, status: "Resolved" },
  { type: "fire", x: 82, y: 60, delay: 0.6, status: "In Progress" },
  { type: "tree", x: 45, y: 75, delay: 1.0, status: "Open" },
  { type: "construction", x: 25, y: 72, delay: 0.2, status: "Resolved" },
  { type: "other", x: 62, y: 25, delay: 1.4, status: "Open" },
];

function statusColor(status: string) {
  if (status === "Open") return "#ef4444";
  if (status === "In Progress") return "#f59e0b";
  return "#22c55e";
}

function CityScene() {
  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Grid background */}
      <div className="absolute inset-0 bg-grid opacity-60" />

      {/* Radial glow center */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 60% at 50% 50%, oklch(0.72 0.18 195 / 0.08) 0%, transparent 70%)",
        }}
      />

      {/* Isometric city grid lines */}
      <svg
        className="absolute inset-0 w-full h-full opacity-20"
        viewBox="0 0 800 500"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Isometric grid */}
        {Array.from({ length: 12 }).map((_, i) => (
          <line
            key={`h${i}`}
            x1={0}
            y1={i * 45}
            x2={800}
            y2={i * 45}
            stroke="oklch(0.72 0.18 195)"
            strokeWidth="0.5"
          />
        ))}
        {Array.from({ length: 18 }).map((_, i) => (
          <line
            key={`v${i}`}
            x1={i * 48}
            y1={0}
            x2={i * 48}
            y2={500}
            stroke="oklch(0.72 0.18 195)"
            strokeWidth="0.5"
          />
        ))}
        {/* City blocks */}
        {[
          [100, 80, 120, 100],
          [260, 60, 100, 120],
          [420, 90, 110, 90],
          [580, 70, 130, 110],
          [140, 230, 100, 80],
          [300, 210, 120, 100],
          [480, 240, 90, 80],
          [640, 220, 110, 90],
          [80, 360, 130, 80],
          [260, 340, 100, 90],
          [440, 360, 120, 80],
          [610, 350, 100, 90],
        ].map(([x, y, w, h], i) => (
          <rect
            key={i}
            x={x}
            y={y}
            width={w}
            height={h}
            fill="oklch(0.18 0.025 240)"
            stroke="oklch(0.72 0.18 195)"
            strokeWidth="1"
            rx="2"
          />
        ))}
        {/* Roads */}
        <rect x={0} y={185} width={800} height={30} fill="oklch(0.20 0.02 240)" stroke="none" />
        <rect x={0} y={310} width={800} height={30} fill="oklch(0.20 0.02 240)" stroke="none" />
        <rect x={220} y={0} width={30} height={500} fill="oklch(0.20 0.02 240)" stroke="none" />
        <rect x={390} y={0} width={30} height={500} fill="oklch(0.20 0.02 240)" stroke="none" />
        <rect x={560} y={0} width={30} height={500} fill="oklch(0.20 0.02 240)" stroke="none" />
        {/* Road dashes */}
        {Array.from({ length: 10 }).map((_, i) => (
          <rect
            key={i}
            x={i * 80 + 10}
            y={197}
            width={40}
            height={4}
            fill="oklch(0.75 0.18 70 / 0.5)"
            rx="2"
          />
        ))}
      </svg>

      {/* Floating issue markers */}
      {CITY_MARKERS.map((marker, i) => {
        const issueType = ISSUE_TYPES.find((t) => t.value === marker.type);
        const color = statusColor(marker.status);
        return (
          <motion.div
            key={i}
            className="absolute"
            style={{ left: `${marker.x}%`, top: `${marker.y}%` }}
            initial={{ opacity: 0, scale: 0, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: marker.delay, duration: 0.5, type: "spring" }}
          >
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 2.5 + marker.delay * 0.3, repeat: Infinity, ease: "easeInOut" }}
              className="relative cursor-pointer group"
            >
              {/* Pulse ring */}
              <motion.div
                className="absolute inset-0 rounded-full"
                style={{ backgroundColor: color }}
                animate={{ scale: [1, 1.8, 1], opacity: [0.6, 0, 0.6] }}
                transition={{ duration: 2, repeat: Infinity, delay: marker.delay }}
              />
              {/* Marker body */}
              <div
                className="relative w-9 h-9 rounded-full flex items-center justify-center text-base shadow-lg border-2 transition-transform group-hover:scale-110"
                style={{
                  backgroundColor: `${color}22`,
                  borderColor: color,
                  boxShadow: `0 0 12px ${color}60`,
                }}
              >
                <span>{issueType?.icon}</span>
              </div>
              {/* Tooltip */}
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                <div className="bg-card border border-border rounded-md px-2 py-1 text-xs whitespace-nowrap shadow-lg">
                  <span className="text-foreground font-medium">{issueType?.label}</span>
                  <span
                    className="ml-1.5 text-[10px] px-1 py-0.5 rounded"
                    style={{ backgroundColor: `${color}22`, color }}
                  >
                    {marker.status}
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        );
      })}
    </div>
  );
}

function StatCard({
  icon,
  value,
  label,
  color,
}: {
  icon: React.ReactNode;
  value: string | number;
  label: string;
  color: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-border rounded-xl p-5 flex items-center gap-4"
    >
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center"
        style={{ backgroundColor: `${color}22`, border: `1px solid ${color}44` }}
      >
        <div style={{ color }}>{icon}</div>
      </div>
      <div>
        <p className="text-2xl font-display font-bold text-foreground">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </motion.div>
  );
}

export default function Home() {
  const { isAuthenticated } = useAuth();
  const { data: recentComplaints } = trpc.complaints.recent.useQuery();

  return (
    <div className="min-h-screen bg-background">
      <NavBar />

      {/* Hero Section */}
      <section className="relative min-h-screen flex flex-col pt-16 overflow-hidden">
        {/* Background glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 80% 50% at 50% -10%, oklch(0.72 0.18 195 / 0.12) 0%, transparent 60%)",
          }}
        />

        <div className="container flex-1 flex flex-col lg:flex-row items-center gap-12 py-16">
          {/* Left: Hero text */}
          <div className="flex-1 max-w-xl">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/30 text-primary text-xs font-medium mb-6">
                <Zap className="w-3 h-3" />
                Smart City Service Platform
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold leading-tight mb-6">
                Report City Issues,{" "}
                <span className="text-gradient-cyan">Track Progress</span>{" "}
                in Real Time
              </h1>

              <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
                CityFix connects citizens with city departments to resolve infrastructure
                problems faster. Submit complaints, monitor status updates, and see your
                city improve.
              </p>

              <div className="flex flex-wrap gap-3">
                <Link href="/submit">
                  <Button
                    size="lg"
                    className="bg-primary text-primary-foreground hover:bg-primary/90 glow-cyan gap-2"
                  >
                    <PlusCircle className="w-4 h-4" />
                    Report an Issue
                  </Button>
                </Link>
                <Link href="/complaints">
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-border text-foreground hover:bg-accent gap-2"
                  >
                    <Clock className="w-4 h-4" />
                    Track Complaints
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </div>

              {/* Quick stats */}
              <div className="flex items-center gap-6 mt-10 pt-8 border-t border-border">
                <div>
                  <p className="text-2xl font-display font-bold text-gradient-cyan">2.4k+</p>
                  <p className="text-xs text-muted-foreground">Issues Reported</p>
                </div>
                <div className="w-px h-10 bg-border" />
                <div>
                  <p className="text-2xl font-display font-bold text-gradient-amber">89%</p>
                  <p className="text-xs text-muted-foreground">Resolution Rate</p>
                </div>
                <div className="w-px h-10 bg-border" />
                <div>
                  <p className="text-2xl font-display font-bold" style={{ color: "oklch(0.65 0.18 145)" }}>
                    48h
                  </p>
                  <p className="text-xs text-muted-foreground">Avg Response</p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right: 3D City Scene */}
          <motion.div
            className="flex-1 w-full max-w-2xl"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <div className="relative rounded-2xl border border-border overflow-hidden bg-card/50 shadow-2xl"
              style={{ height: "420px", boxShadow: "0 0 60px oklch(0.72 0.18 195 / 0.15)" }}
            >
              {/* Scene header */}
              <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-4 py-2.5 bg-card/80 backdrop-blur border-b border-border">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-red-500" />
                  <div className="w-2 h-2 rounded-full bg-amber-500" />
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="ml-2 text-xs text-muted-foreground font-mono">
                    city-overview.live
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-red-500" /> Open
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-amber-500" /> In Progress
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-green-500" /> Resolved
                  </span>
                </div>
              </div>
              <div className="absolute inset-0 pt-10">
                <CityScene />
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Issue Categories */}
      <section className="py-20 border-t border-border">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-display font-bold mb-3">
              What Can You <span className="text-gradient-cyan">Report?</span>
            </h2>
            <p className="text-muted-foreground max-w-lg mx-auto">
              From potholes to broken streetlights — report any city infrastructure issue
              and our departments will handle it.
            </p>
          </motion.div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {ISSUE_TYPES.map((type, i) => (
              <motion.div
                key={type.value}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.07 }}
              >
                <Link href={`/submit?type=${type.value}`}>
                  <div
                    className="group bg-card border border-border rounded-xl p-5 text-center cursor-pointer hover:border-primary/50 hover:bg-accent transition-all"
                    style={{ "--hover-color": type.color } as React.CSSProperties}
                  >
                    <div
                      className="w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center text-2xl transition-transform group-hover:scale-110"
                      style={{
                        backgroundColor: `${type.color}22`,
                        border: `1px solid ${type.color}44`,
                      }}
                    >
                      {type.icon}
                    </div>
                    <p className="text-sm font-medium text-foreground">{type.label}</p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 border-t border-border bg-card/30">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-display font-bold mb-3">
              How <span className="text-gradient-amber">CityFix</span> Works
            </h2>
            <p className="text-muted-foreground max-w-lg mx-auto">
              Three simple steps to get your city issue resolved.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: "01",
                icon: <PlusCircle className="w-6 h-6" />,
                title: "Submit a Report",
                desc: "Describe the issue, add a photo, and pin the location on the map.",
                color: "oklch(0.72 0.18 195)",
              },
              {
                step: "02",
                icon: <Shield className="w-6 h-6" />,
                title: "Department Assigned",
                desc: "Our system routes your complaint to the right city department automatically.",
                color: "oklch(0.75 0.18 70)",
              },
              {
                step: "03",
                icon: <CheckCircle2 className="w-6 h-6" />,
                title: "Issue Resolved",
                desc: "Track real-time progress and receive notifications when your issue is fixed.",
                color: "oklch(0.65 0.18 145)",
              },
            ].map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="relative bg-card border border-border rounded-xl p-6"
              >
                <div
                  className="text-5xl font-display font-bold mb-4 opacity-20"
                  style={{ color: step.color }}
                >
                  {step.step}
                </div>
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                  style={{ backgroundColor: `${step.color}22`, border: `1px solid ${step.color}44` }}
                >
                  <div style={{ color: step.color }}>{step.icon}</div>
                </div>
                <h3 className="text-lg font-display font-semibold mb-2">{step.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Complaints */}
      {recentComplaints && recentComplaints.length > 0 && (
        <section className="py-20 border-t border-border">
          <div className="container">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-display font-bold">
                Recent <span className="text-gradient-cyan">Reports</span>
              </h2>
              <Link href="/complaints">
                <Button variant="outline" size="sm" className="gap-1.5 border-border">
                  View All <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentComplaints.slice(0, 6).map((c) => {
                const issueType = ISSUE_TYPES.find((t) => t.value === c.issueType);
                const statusColor =
                  c.status === "Open"
                    ? "badge-open"
                    : c.status === "In Progress"
                    ? "badge-progress"
                    : "badge-resolved";
                return (
                  <Link key={c.id} href={`/complaints/${c.id}`}>
                    <div className="bg-card border border-border rounded-xl p-4 hover:border-primary/40 hover:bg-accent/50 transition-all cursor-pointer group">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{issueType?.icon}</span>
                          <span className="text-xs text-muted-foreground capitalize">
                            {issueType?.label}
                          </span>
                        </div>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor}`}>
                          {c.status}
                        </span>
                      </div>
                      <h4 className="font-medium text-foreground text-sm mb-1 line-clamp-1 group-hover:text-primary transition-colors">
                        {c.title}
                      </h4>
                      <p className="text-xs text-muted-foreground line-clamp-2">{c.description}</p>
                      <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                        <Map className="w-3 h-3" />
                        {c.location}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="py-20 border-t border-border">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative rounded-2xl border border-primary/30 bg-card/50 p-10 text-center overflow-hidden"
            style={{ boxShadow: "0 0 40px oklch(0.72 0.18 195 / 0.1)" }}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "radial-gradient(ellipse 60% 60% at 50% 50%, oklch(0.72 0.18 195 / 0.06) 0%, transparent 70%)",
              }}
            />
            <BarChart3 className="w-10 h-10 text-primary mx-auto mb-4" />
            <h2 className="text-3xl font-display font-bold mb-3">
              Make Your Voice <span className="text-gradient-cyan">Heard</span>
            </h2>
            <p className="text-muted-foreground max-w-md mx-auto mb-8">
              Join thousands of citizens who are actively improving their city.
              Every report counts.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {isAuthenticated ? (
                <Link href="/submit">
                  <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 glow-cyan gap-2">
                    <PlusCircle className="w-4 h-4" />
                    Report an Issue Now
                  </Button>
                </Link>
              ) : (
                <Button
                  size="lg"
                  onClick={() => (window.location.href = getGoogleLoginUrl())}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 glow-cyan gap-2"
                >
                  Sign in with Google
                  <ArrowRight className="w-4 h-4" />
                </Button>
              )}
              <Link href="/map">
                <Button size="lg" variant="outline" className="border-border gap-2">
                  <Map className="w-4 h-4" />
                  View Live Map
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-primary" />
            <span className="text-sm font-display font-semibold">
              City<span className="text-gradient-cyan">Fix</span>
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            © 2025 CityFix — Smart Civic Complaint Management
          </p>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <Link href="/complaints">Complaints</Link>
            <Link href="/map">Map</Link>
            <Link href="/submit">Report</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
