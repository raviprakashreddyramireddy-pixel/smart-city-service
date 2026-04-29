import { useAuth } from "@/_core/hooks/useAuth";
import { DEPARTMENTS, ISSUE_TYPES, formatDate, getStatusBadgeClass, getPriorityColor } from "@/lib/civic";
import { trpc } from "@/lib/trpc";
import { motion } from "framer-motion";
import {
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  Filter,
  Loader2,
  Map,
  PlusCircle,
  RefreshCw,
  Search,
  Shield,
  Users,
} from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import NavBar from "../components/NavBar";
import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Textarea } from "../components/ui/textarea";
import { toast } from "sonner";

const DEPT_OPTIONS = [
  "Roads & Infrastructure",
  "Electrical Department",
  "Sanitation Department",
  "Water & Sewage Board",
  "Fire Department",
  "Parks & Forestry",
  "Urban Planning",
  "General Services",
];

function StatCard({
  icon,
  value,
  label,
  color,
}: {
  icon: React.ReactNode;
  value: number | string;
  label: string;
  color: string;
}) {
  return (
    <div className="bg-card border border-border rounded-xl p-5 flex items-center gap-4">
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: `${color}22`, border: `1px solid ${color}44` }}
      >
        <div style={{ color }}>{icon}</div>
      </div>
      <div>
        <p className="text-2xl font-display font-bold text-foreground">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { user, loading } = useAuth();
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedComplaint, setSelectedComplaint] = useState<number | null>(null);
  const [newStatus, setNewStatus] = useState("");
  const [newDept, setNewDept] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const utils = trpc.useUtils();

  const { data: complaints, isLoading } = trpc.complaints.list.useQuery({
    status: statusFilter !== "all" ? statusFilter : undefined,
    issueType: typeFilter !== "all" ? typeFilter : undefined,
    limit: 100,
  });

  const { data: analytics } = trpc.analytics.summary.useQuery();

  const updateStatus = trpc.complaints.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Status updated successfully");
      utils.complaints.list.invalidate();
      setDialogOpen(false);
      setStatusNote("");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateDept = trpc.complaints.updateDepartment.useMutation({
    onSuccess: () => {
      toast.success("Department assigned");
      utils.complaints.list.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  if (loading) {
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
          <p className="text-muted-foreground mb-6">
            This page is only accessible to administrators.
          </p>
          <Link href="/">
            <Button variant="outline">Go Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  const filtered = (complaints ?? []).filter((row) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      row.complaint.title.toLowerCase().includes(q) ||
      row.complaint.location.toLowerCase().includes(q)
    );
  });

  const openCount = analytics?.byStatus.find((s) => s.status === "Open")?.count ?? 0;
  const progressCount = analytics?.byStatus.find((s) => s.status === "In Progress")?.count ?? 0;
  const resolvedCount = analytics?.byStatus.find((s) => s.status === "Resolved")?.count ?? 0;

  const selectedRow = complaints?.find((r) => r.complaint.id === selectedComplaint);

  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <div className="container pt-24 pb-16">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Shield className="w-5 h-5 text-primary" />
              <h1 className="text-2xl font-display font-bold">
                Admin <span className="text-gradient-cyan">Dashboard</span>
              </h1>
            </div>
            <p className="text-sm text-muted-foreground">
              Manage and resolve city complaints
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/analytics">
              <Button variant="outline" size="sm" className="gap-1.5 border-border">
                <BarChart3 className="w-3.5 h-3.5" />
                Analytics
              </Button>
            </Link>
            <Link href="/map">
              <Button variant="outline" size="sm" className="gap-1.5 border-border">
                <Map className="w-3.5 h-3.5" />
                Map View
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            icon={<PlusCircle className="w-5 h-5" />}
            value={analytics?.total ?? 0}
            label="Total Complaints"
            color="oklch(0.72 0.18 195)"
          />
          <StatCard
            icon={<Clock className="w-5 h-5" />}
            value={openCount}
            label="Open"
            color="oklch(0.62 0.22 25)"
          />
          <StatCard
            icon={<RefreshCw className="w-5 h-5" />}
            value={progressCount}
            label="In Progress"
            color="oklch(0.75 0.18 70)"
          />
          <StatCard
            icon={<CheckCircle2 className="w-5 h-5" />}
            value={resolvedCount}
            label="Resolved"
            color="oklch(0.65 0.18 145)"
          />
        </div>

        {/* Filters */}
        <div className="bg-card border border-border rounded-xl p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search complaints..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-background border-border"
              />
            </div>
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-36 bg-background border-border">
                  <Filter className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Open">Open</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="Resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-40 bg-background border-border">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  <SelectItem value="all">All Types</SelectItem>
                  {ISSUE_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.icon} {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">
                      #
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">
                      Issue
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground hidden md:table-cell">
                      Location
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">
                      Priority
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">
                      Status
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground hidden lg:table-cell">
                      Department
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground hidden lg:table-cell">
                      Date
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row) => {
                    const issueType = ISSUE_TYPES.find((t) => t.value === row.complaint.issueType);
                    const badgeClass = getStatusBadgeClass(row.complaint.status);
                    const priorityClass = getPriorityColor(row.complaint.priority);
                    return (
                      <motion.tr
                        key={row.complaint.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="border-b border-border/50 hover:bg-accent/30 transition-colors"
                      >
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          #{row.complaint.id}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="text-base">{issueType?.icon}</span>
                            <div>
                              <Link href={`/complaints/${row.complaint.id}`}>
                                <span className="font-medium text-foreground hover:text-primary cursor-pointer transition-colors line-clamp-1 max-w-[180px] block">
                                  {row.complaint.title}
                                </span>
                              </Link>
                              <span className="text-xs text-muted-foreground capitalize">
                                {issueType?.label}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs hidden md:table-cell max-w-[140px]">
                          <span className="line-clamp-1">{row.complaint.location}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-medium capitalize ${priorityClass}`}>
                            {row.complaint.priority}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${badgeClass}`}>
                            {row.complaint.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell">
                          <Select
                            value={row.complaint.department ?? ""}
                            onValueChange={(val) =>
                              updateDept.mutate({ id: row.complaint.id, department: val })
                            }
                          >
                            <SelectTrigger className="h-7 text-xs bg-background border-border w-44">
                              <Building2 className="w-3 h-3 mr-1 text-muted-foreground" />
                              <SelectValue placeholder="Assign dept..." />
                            </SelectTrigger>
                            <SelectContent className="bg-card border-border">
                              {DEPT_OPTIONS.map((d) => (
                                <SelectItem key={d} value={d} className="text-xs">
                                  {d}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground hidden lg:table-cell whitespace-nowrap">
                          {formatDate(row.complaint.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs border-border gap-1"
                            onClick={() => {
                              setSelectedComplaint(row.complaint.id);
                              setNewStatus(row.complaint.status);
                              setNewDept(row.complaint.department ?? "");
                              setDialogOpen(true);
                            }}
                          >
                            <ChevronDown className="w-3 h-3" />
                            Update
                          </Button>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  No complaints found.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Update Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-card border-border max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              Update Complaint #{selectedComplaint}
            </DialogTitle>
          </DialogHeader>
          {selectedRow && (
            <div className="space-y-4 pt-2">
              <div>
                <p className="text-sm font-medium text-foreground mb-1">
                  {selectedRow.complaint.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {selectedRow.complaint.location}
                </p>
              </div>

              <div>
                <Label className="text-xs font-semibold mb-1.5 block">Update Status</Label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    <SelectItem value="Open">Open</SelectItem>
                    <SelectItem value="In Progress">In Progress</SelectItem>
                    <SelectItem value="Resolved">Resolved</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold mb-1.5 block">
                  Assign Department
                </Label>
                <Select value={newDept} onValueChange={setNewDept}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue placeholder="Select department..." />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    {DEPT_OPTIONS.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold mb-1.5 block">
                  Status Update Note (optional)
                </Label>
                <Textarea
                  placeholder="Add a note about this status change..."
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  className="bg-background border-border resize-none min-h-[80px] text-sm"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
                  onClick={() => {
                    if (selectedComplaint && newStatus) {
                      // Update status
                      updateStatus.mutate({
                        id: selectedComplaint,
                        status: newStatus as "Open" | "In Progress" | "Resolved",
                        note: statusNote || undefined,
                      });
                      // Update department if changed
                      if (newDept && newDept !== selectedRow.complaint.department) {
                        updateDept.mutate({ id: selectedComplaint, department: newDept });
                      }
                    }
                  }}
                  disabled={updateStatus.isPending}
                >
                  {updateStatus.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  Save Changes
                </Button>
                <Button
                  variant="outline"
                  className="border-border"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
