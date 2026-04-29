import { ISSUE_TYPES, formatDate, getStatusBadgeClass } from "@/lib/civic";
import { trpc } from "@/lib/trpc";
import { motion } from "framer-motion";
import { CalendarDays, Filter, Loader2, Map, PlusCircle, Search, X } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import NavBar from "../components/NavBar";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";

const STATUS_OPTIONS = [
  { value: "all", label: "All Statuses" },
  { value: "Open", label: "Open" },
  { value: "In Progress", label: "In Progress" },
  { value: "Resolved", label: "Resolved" },
];

const PRIORITY_OPTIONS = [
  { value: "all", label: "All Priorities" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

export default function ComplaintList() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const fromDateTs = fromDate ? new Date(fromDate).getTime() : undefined;
  const toDateTs = toDate ? new Date(toDate + "T23:59:59").getTime() : undefined;

  const { data, isLoading } = trpc.complaints.list.useQuery({
    status: statusFilter !== "all" ? statusFilter : undefined,
    issueType: typeFilter !== "all" ? typeFilter : undefined,
    priority: priorityFilter !== "all" ? priorityFilter : undefined,
    fromDate: fromDateTs,
    toDate: toDateTs,
    limit: 100,
  });

  const filtered = (data ?? []).filter((row) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      row.complaint.title.toLowerCase().includes(q) ||
      row.complaint.location.toLowerCase().includes(q) ||
      row.complaint.description.toLowerCase().includes(q)
    );
  });

  const priorityColor = (p: string) => {
    if (p === "high") return "text-red-400";
    if (p === "medium") return "text-amber-400";
    return "text-blue-400";
  };

  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <div className="container pt-24 pb-16">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-display font-bold">
              Complaint <span className="text-gradient-cyan">Registry</span>
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {filtered.length} complaint{filtered.length !== 1 ? "s" : ""} found
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/map">
              <Button variant="outline" size="sm" className="gap-1.5 border-border">
                <Map className="w-3.5 h-3.5" />
                Map View
              </Button>
            </Link>
            <Link href="/submit">
              <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5">
                <PlusCircle className="w-3.5 h-3.5" />
                Report Issue
              </Button>
            </Link>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-card border border-border rounded-xl p-4 mb-6">
          <div className="flex flex-col gap-3">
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
              <div className="flex gap-2 flex-wrap">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-36 bg-background border-border">
                  <Filter className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  {STATUS_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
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

              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-36 bg-background border-border">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  {PRIORITY_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              </div>
            </div>
            {/* Date range row */}
            <div className="flex items-center gap-2 flex-wrap">
              <CalendarDays className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              <span className="text-xs text-muted-foreground">Date range:</span>
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-36 bg-background border-border text-xs h-8"
                placeholder="From"
              />
              <span className="text-xs text-muted-foreground">to</span>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-36 bg-background border-border text-xs h-8"
                placeholder="To"
              />
              {(fromDate || toDate) && (
                <button
                  onClick={() => { setFromDate(""); setToDate(""); }}
                  className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  <X className="w-3 h-3" /> Clear dates
                </button>
              )}
            </div>
          </div>
        </div>

        {/* List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-4xl mb-4">🏙️</p>
            <p className="text-muted-foreground">No complaints found matching your filters.</p>
            <Link href="/submit">
              <Button className="mt-4 bg-primary text-primary-foreground hover:bg-primary/90" size="sm">
                Be the first to report
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((row, i) => {
              const issueType = ISSUE_TYPES.find((t) => t.value === row.complaint.issueType);
              const badgeClass = getStatusBadgeClass(row.complaint.status);
              return (
                <motion.div
                  key={row.complaint.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <Link href={`/complaints/${row.complaint.id}`}>
                    <div className="bg-card border border-border rounded-xl p-4 hover:border-primary/40 hover:bg-accent/30 transition-all cursor-pointer group">
                      <div className="flex items-start gap-4">
                        {/* Issue icon */}
                        <div
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-xl flex-shrink-0 mt-0.5"
                          style={{
                            backgroundColor: `${issueType?.color}22`,
                            border: `1px solid ${issueType?.color}44`,
                          }}
                        >
                          {issueType?.icon}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                              {row.complaint.title}
                            </h3>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full font-medium ${badgeClass}`}
                              >
                                {row.complaint.status}
                              </span>
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-1 mb-2">
                            {row.complaint.description}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                            <span className="flex items-center gap-1">
                              <Map className="w-3 h-3" />
                              {row.complaint.location}
                            </span>
                            <span
                              className={`font-medium capitalize ${priorityColor(row.complaint.priority)}`}
                            >
                              {row.complaint.priority} priority
                            </span>
                            {row.complaint.department && (
                              <span className="text-muted-foreground">
                                {row.complaint.department}
                              </span>
                            )}
                            <span>{formatDate(row.complaint.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
