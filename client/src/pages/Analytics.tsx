import { useAuth } from "@/_core/hooks/useAuth";
import { ISSUE_TYPES } from "@/lib/civic";
import { trpc } from "@/lib/trpc";
import { motion } from "framer-motion";
import { BarChart3, CheckCircle2, Clock, Loader2, PlusCircle, Shield, TrendingUp } from "lucide-react";
import { Link } from "wouter";
import NavBar from "../components/NavBar";
import { Button } from "../components/ui/button";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const CHART_COLORS = [
  "#22d3ee", "#f59e0b", "#22c55e", "#ef4444",
  "#a78bfa", "#fb923c", "#34d399", "#60a5fa",
];

function StatCard({
  icon, value, label, sub, color,
}: {
  icon: React.ReactNode; value: number | string; label: string; sub?: string; color: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-border rounded-xl p-5"
    >
      <div className="flex items-center justify-between mb-3">
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: `${color}22`, border: `1px solid ${color}44` }}
        >
          <div style={{ color }}>{icon}</div>
        </div>
      </div>
      <p className="text-3xl font-display font-bold text-foreground">{value}</p>
      <p className="text-sm text-muted-foreground mt-1">{label}</p>
      {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
    </motion.div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border border-border rounded-lg p-3 shadow-lg text-xs">
        <p className="font-semibold text-foreground mb-1">{label}</p>
        {payload.map((p: any, i: number) => (
          <p key={i} style={{ color: p.color ?? p.stroke }}>
            {p.name}: {typeof p.value === "number" ? p.value.toFixed(1) : p.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Analytics() {
  const { user, loading } = useAuth();
  const { data: analytics, isLoading } = trpc.analytics.summary.useQuery();
  const { data: trendData } = trpc.analytics.resolutionTrend.useQuery();

  if (loading || isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (user?.role !== "admin") {
    return (
      <div className="min-h-screen bg-background">
        <NavBar />
        <div className="container pt-32 text-center">
          <Shield className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-2xl font-display font-bold mb-2">Access Restricted</h2>
          <p className="text-muted-foreground">Analytics are only accessible to administrators.</p>
          <Link href="/"><Button variant="outline" className="mt-4">Go Home</Button></Link>
        </div>
      </div>
    );
  }

  const total = analytics?.total ?? 0;
  const openCount = analytics?.byStatus.find((s) => s.status === "Open")?.count ?? 0;
  const progressCount = analytics?.byStatus.find((s) => s.status === "In Progress")?.count ?? 0;
  const resolvedCount = analytics?.byStatus.find((s) => s.status === "Resolved")?.count ?? 0;
  const resolutionRate = total > 0 ? Math.round((resolvedCount / total) * 100) : 0;

  const statusPieData = [
    { name: "Open", value: openCount, color: "#ef4444" },
    { name: "In Progress", value: progressCount, color: "#f59e0b" },
    { name: "Resolved", value: resolvedCount, color: "#22c55e" },
  ].filter((d) => d.value > 0);

  const typeBarData = (analytics?.byType ?? []).map((t) => {
    const issueType = ISSUE_TYPES.find((it) => it.value === t.issueType);
    return {
      name: issueType?.label ?? t.issueType,
      count: t.count,
    };
  });

  const trendChartData = (trendData ?? []).map((d) => ({
    date: d.date ? String(d.date).slice(5) : "", // MM-DD
    resolved: d.count,
    avgHours: d.avgHours ? Math.round(Number(d.avgHours)) : 0,
  }));

  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <div className="container pt-24 pb-16">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <BarChart3 className="w-5 h-5 text-primary" />
              <h1 className="text-2xl font-display font-bold">
                Analytics <span className="text-gradient-cyan">Dashboard</span>
              </h1>
            </div>
            <p className="text-sm text-muted-foreground">City complaint statistics and insights</p>
          </div>
          <Link href="/admin">
            <Button variant="outline" size="sm" className="border-border">Admin Panel</Button>
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard icon={<PlusCircle className="w-5 h-5" />} value={total} label="Total Complaints" color="oklch(0.72 0.18 195)" />
          <StatCard icon={<Clock className="w-5 h-5" />} value={openCount} label="Open" sub="Awaiting action" color="#ef4444" />
          <StatCard icon={<TrendingUp className="w-5 h-5" />} value={progressCount} label="In Progress" sub="Being resolved" color="#f59e0b" />
          <StatCard icon={<CheckCircle2 className="w-5 h-5" />} value={`${resolutionRate}%`} label="Resolution Rate" sub={`${resolvedCount} resolved`} color="#22c55e" />
        </div>

        <div className="grid lg:grid-cols-2 gap-6 mb-6">
          {/* Status Distribution Pie */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-card border border-border rounded-xl p-6"
          >
            <h3 className="font-display font-semibold mb-6">Status Distribution</h3>
            {statusPieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={65} outerRadius={95} paddingAngle={4} dataKey="value">
                    {statusPieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} stroke="transparent" />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend formatter={(value) => <span className="text-xs text-foreground">{value}</span>} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">No data yet</div>
            )}
            <div className="grid grid-cols-3 gap-3 mt-4">
              {[
                { label: "Open", value: openCount, color: "#ef4444" },
                { label: "In Progress", value: progressCount, color: "#f59e0b" },
                { label: "Resolved", value: resolvedCount, color: "#22c55e" },
              ].map((s) => (
                <div key={s.label} className="text-center p-3 rounded-lg" style={{ backgroundColor: `${s.color}11`, border: `1px solid ${s.color}33` }}>
                  <p className="text-lg font-display font-bold" style={{ color: s.color }}>{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Complaints by Type Bar Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-card border border-border rounded-xl p-6"
          >
            <h3 className="font-display font-semibold mb-6">Complaints by Category</h3>
            {typeBarData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={typeBarData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "oklch(0.65 0.02 220)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "oklch(0.65 0.02 220)" }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="Complaints" radius={[4, 4, 0, 0]}>
                    {typeBarData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">No data yet</div>
            )}
          </motion.div>
        </div>

        {/* Resolution Time Trend */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card border border-border rounded-xl p-6 mb-6"
        >
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="w-4 h-4 text-green-400" />
            <h3 className="font-display font-semibold">Resolution Time Trend</h3>
            <span className="text-xs text-muted-foreground ml-1">(last 30 days)</span>
          </div>
          {trendChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={trendChartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="resolvedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="hoursGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "oklch(0.65 0.02 220)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "oklch(0.65 0.02 220)" }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend formatter={(value) => <span className="text-xs text-foreground">{value}</span>} />
                <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#22c55e" fill="url(#resolvedGrad)" strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="avgHours" name="Avg Hours to Resolve" stroke="#22d3ee" fill="url(#hoursGrad)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-36 text-muted-foreground">
              <TrendingUp className="w-8 h-8 mb-2 opacity-30" />
              <p className="text-sm">No resolved complaints yet in the last 30 days.</p>
              <p className="text-xs mt-1">Trend data will appear as complaints are resolved.</p>
            </div>
          )}
        </motion.div>

        {/* Category breakdown table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="bg-card border border-border rounded-xl p-6"
        >
          <h3 className="font-display font-semibold mb-4">Category Breakdown</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {typeBarData.map((t, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-background border border-border">
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-lg flex-shrink-0"
                  style={{ backgroundColor: `${CHART_COLORS[i % CHART_COLORS.length]}22`, border: `1px solid ${CHART_COLORS[i % CHART_COLORS.length]}44` }}
                >
                  {ISSUE_TYPES.find((it) => it.label === t.name)?.icon ?? "📋"}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{t.count}</p>
                  <p className="text-xs text-muted-foreground">{t.name}</p>
                </div>
                <div className="ml-auto">
                  <div className="text-xs font-medium" style={{ color: CHART_COLORS[i % CHART_COLORS.length] }}>
                    {total > 0 ? Math.round((t.count / total) * 100) : 0}%
                  </div>
                </div>
              </div>
            ))}
            {typeBarData.length === 0 && (
              <div className="col-span-4 text-center py-8 text-muted-foreground text-sm">No complaint data available yet.</div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
