import { useAuth } from "@/_core/hooks/useAuth";
import { getGoogleLoginUrl } from "@/const";
import { ISSUE_TYPES, formatDate, getStatusBadgeClass } from "@/lib/civic";
import { trpc } from "@/lib/trpc";
import { motion } from "framer-motion";
import { Bell, Loader2, Map, PlusCircle } from "lucide-react";
import { useEffect } from "react";
import { Link } from "wouter";
import NavBar from "../components/NavBar";
import { Button } from "../components/ui/button";

export default function MyComplaints() {
  const { isAuthenticated, loading } = useAuth();
  const utils = trpc.useUtils();

  const { data: complaints, isLoading } = trpc.complaints.myComplaints.useQuery(
    {},
    { enabled: isAuthenticated }
  );
  const { data: notifications } = trpc.notifications.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const markRead = trpc.notifications.markRead.useMutation({
    onSuccess: () => utils.notifications.list.invalidate(),
  });

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      window.location.href = getGoogleLoginUrl();
    }
  }, [loading, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated && notifications?.some((n) => !n.isRead)) {
      markRead.mutate();
    }
  }, [isAuthenticated, notifications]);

  if (loading || isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <div className="container pt-24 pb-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-display font-bold">
              My <span className="text-gradient-cyan">Reports</span>
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Track the status of your submitted complaints
            </p>
          </div>
          <Link href="/submit">
            <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5">
              <PlusCircle className="w-3.5 h-3.5" />
              New Report
            </Button>
          </Link>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Complaints list */}
          <div className="lg:col-span-2">
            {complaints && complaints.length > 0 ? (
              <div className="space-y-3">
                {complaints.map((row, i) => {
                  const issueType = ISSUE_TYPES.find((t) => t.value === row.complaint.issueType);
                  const badgeClass = getStatusBadgeClass(row.complaint.status);
                  return (
                    <motion.div
                      key={row.complaint.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      <Link href={`/complaints/${row.complaint.id}`}>
                        <div className="bg-card border border-border rounded-xl p-4 hover:border-primary/40 transition-all cursor-pointer group">
                          <div className="flex items-start gap-3">
                            <div
                              className="w-10 h-10 rounded-lg flex items-center justify-center text-xl flex-shrink-0"
                              style={{
                                backgroundColor: `${issueType?.color}22`,
                                border: `1px solid ${issueType?.color}44`,
                              }}
                            >
                              {issueType?.icon}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2 mb-1">
                                <h3 className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors truncate">
                                  {row.complaint.title}
                                </h3>
                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${badgeClass}`}>
                                  {row.complaint.status}
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground line-clamp-1 mb-1.5">
                                {row.complaint.description}
                              </p>
                              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Map className="w-3 h-3" />
                                  {row.complaint.location}
                                </span>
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
            ) : (
              <div className="text-center py-20 bg-card border border-border rounded-xl">
                <p className="text-4xl mb-4">📋</p>
                <p className="text-muted-foreground mb-4">You haven't submitted any complaints yet.</p>
                <Link href="/submit">
                  <Button className="bg-primary text-primary-foreground hover:bg-primary/90" size="sm">
                    <PlusCircle className="w-3.5 h-3.5 mr-1.5" />
                    Report Your First Issue
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Notifications */}
          <div>
            <div className="bg-card border border-border rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Bell className="w-4 h-4 text-primary" />
                <h3 className="font-semibold text-sm">Notifications</h3>
              </div>
              {notifications && notifications.length > 0 ? (
                <div className="space-y-3">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 rounded-lg text-xs border transition-all ${
                        !n.isRead
                          ? "bg-primary/10 border-primary/30 text-foreground"
                          : "bg-background border-border text-muted-foreground"
                      }`}
                    >
                      <p className="leading-relaxed">{n.message}</p>
                      <p className="mt-1 opacity-60">{formatDate(n.createdAt)}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No notifications yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
