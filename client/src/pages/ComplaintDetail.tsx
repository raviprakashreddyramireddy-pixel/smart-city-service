import { useAuth } from "@/_core/hooks/useAuth";
import { DEPARTMENTS, ISSUE_TYPES, formatDate, getStatusBadgeClass, getPriorityColor } from "@/lib/civic";
import { trpc } from "@/lib/trpc";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  Map,
  MessageSquare,
  Send,
  User,
} from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "wouter";
import NavBar from "../components/NavBar";
import { Button } from "../components/ui/button";
import { Textarea } from "../components/ui/textarea";
import { toast } from "sonner";

const STATUS_STEPS = ["Open", "In Progress", "Resolved"] as const;

function StatusTimeline({
  currentStatus,
  history,
}: {
  currentStatus: string;
  history: Array<{ history: { id: number; toStatus: string; createdAt: Date; note: string | null }; admin: { name: string | null } | null }>;
}) {
  const currentIdx = STATUS_STEPS.indexOf(currentStatus as (typeof STATUS_STEPS)[number]);

  return (
    <div className="relative">
      <div className="flex items-center justify-between relative">
        {/* Progress line */}
        <div className="absolute top-4 left-4 right-4 h-0.5 bg-border" />
        <div
          className="absolute top-4 left-4 h-0.5 bg-primary transition-all duration-700"
          style={{ width: `${(currentIdx / (STATUS_STEPS.length - 1)) * (100 - 8)}%` }}
        />

        {STATUS_STEPS.map((step, i) => {
          const done = i <= currentIdx;
          const active = i === currentIdx;
          return (
            <div key={step} className="relative flex flex-col items-center gap-2 z-10">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                  done
                    ? "bg-primary border-primary text-primary-foreground"
                    : "bg-background border-border text-muted-foreground"
                } ${active ? "ring-2 ring-primary/30 ring-offset-2 ring-offset-background" : ""}`}
              >
                {done ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
              </div>
              <span
                className={`text-xs font-medium text-center ${
                  done ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {step}
              </span>
            </div>
          );
        })}
      </div>

      {/* History entries */}
      {history.length > 0 && (
        <div className="mt-6 space-y-2">
          {history.map((h) => (
            <div key={h.history.id} className="flex items-start gap-3 text-xs">
              <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
              <div>
                <span className="text-foreground font-medium">
                  Status changed to {h.history.toStatus}
                </span>
                {h.history.note && (
                  <span className="text-muted-foreground"> — {h.history.note}</span>
                )}
                <div className="text-muted-foreground mt-0.5">
                  by {h.admin?.name ?? "Admin"} · {formatDate(h.history.createdAt)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ComplaintDetail() {
  const { id } = useParams<{ id: string }>();
  const complaintId = parseInt(id ?? "0");
  const { user, isAuthenticated } = useAuth();
  const [commentText, setCommentText] = useState("");
  const [noteText, setNoteText] = useState("");

  const utils = trpc.useUtils();

  const { data, isLoading } = trpc.complaints.getById.useQuery({ id: complaintId });
  const { data: comments } = trpc.comments.list.useQuery({ complaintId });
  const { data: adminNotes } = trpc.adminNotes.list.useQuery(
    { complaintId },
    { enabled: user?.role === "admin" }
  );
  const { data: statusHistory } = trpc.complaints.statusHistory.useQuery({ complaintId });

  const addComment = trpc.comments.add.useMutation({
    onSuccess: () => {
      setCommentText("");
      utils.comments.list.invalidate({ complaintId });
      toast.success("Comment added");
    },
  });

  const addNote = trpc.adminNotes.add.useMutation({
    onSuccess: () => {
      setNoteText("");
      utils.adminNotes.list.invalidate({ complaintId });
      toast.success("Note added");
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-background">
        <NavBar />
        <div className="container pt-32 text-center">
          <p className="text-muted-foreground">Complaint not found.</p>
          <Link href="/complaints">
            <Button className="mt-4" variant="outline">
              Back to list
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const { complaint, user: submitter } = data;
  const issueType = ISSUE_TYPES.find((t) => t.value === complaint.issueType);
  const badgeClass = getStatusBadgeClass(complaint.status);
  const priorityClass = getPriorityColor(complaint.priority);
  const photoUrls: string[] = complaint.photoUrls ? JSON.parse(complaint.photoUrls) : [];
  const department = complaint.department ?? DEPARTMENTS[complaint.issueType as keyof typeof DEPARTMENTS];

  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <div className="container pt-24 pb-16">
        {/* Back */}
        <Link href="/complaints">
          <button className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to complaints
          </button>
        </Link>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card border border-border rounded-xl p-6"
            >
              <div className="flex items-start gap-4 mb-4">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                  style={{
                    backgroundColor: `${issueType?.color}22`,
                    border: `1px solid ${issueType?.color}44`,
                  }}
                >
                  {issueType?.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h1 className="text-xl font-display font-bold text-foreground">
                      {complaint.title}
                    </h1>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${badgeClass}`}>
                      {complaint.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                    <span className="capitalize">{issueType?.label}</span>
                    <span className={`font-medium capitalize ${priorityClass}`}>
                      {complaint.priority} priority
                    </span>
                    <span>#{complaint.id}</span>
                  </div>
                </div>
              </div>

              <p className="text-sm text-foreground/90 leading-relaxed mb-4">
                {complaint.description}
              </p>

              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Map className="w-4 h-4" />
                {complaint.location}
              </div>
            </motion.div>

            {/* Photos */}
            {photoUrls.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-card border border-border rounded-xl p-5"
              >
                <h3 className="font-semibold mb-3 text-sm">Submitted Photos</h3>
                <div className="grid grid-cols-3 gap-3">
                  {photoUrls.map((url, i) => (
                    <img
                      key={i}
                      src={url}
                      alt={`Photo ${i + 1}`}
                      className="w-full aspect-square object-cover rounded-lg border border-border"
                    />
                  ))}
                </div>
              </motion.div>
            )}

            {/* Status Timeline */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="bg-card border border-border rounded-xl p-5"
            >
              <h3 className="font-semibold mb-5 text-sm">Progress Timeline</h3>
              <StatusTimeline
                currentStatus={complaint.status}
                history={statusHistory ?? []}
              />
            </motion.div>

            {/* Citizen Comments */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-card border border-border rounded-xl p-5"
            >
              <div className="flex items-center gap-2 mb-4">
                <MessageSquare className="w-4 h-4 text-primary" />
                <h3 className="font-semibold text-sm">
                  Community Comments{" "}
                  <span className="text-muted-foreground font-normal">
                    ({comments?.length ?? 0})
                  </span>
                </h3>
              </div>

              {comments && comments.length > 0 ? (
                <div className="space-y-3 mb-4">
                  {comments.map((c) => (
                    <div key={c.comment.id} className="flex gap-3">
                      <div className="w-7 h-7 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center flex-shrink-0">
                        <User className="w-3.5 h-3.5 text-primary" />
                      </div>
                      <div className="flex-1 bg-background rounded-lg p-3">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-medium text-foreground">
                            {c.user?.name ?? "Anonymous"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(c.comment.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-foreground/90">{c.comment.content}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground mb-4">
                  No comments yet. Be the first to comment.
                </p>
              )}

              {isAuthenticated && (
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Add a comment..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    className="bg-background border-border resize-none min-h-[60px] text-sm"
                  />
                  <Button
                    size="sm"
                    className="self-end bg-primary text-primary-foreground hover:bg-primary/90"
                    onClick={() => {
                      if (commentText.trim()) {
                        addComment.mutate({ complaintId, content: commentText.trim() });
                      }
                    }}
                    disabled={addComment.isPending || !commentText.trim()}
                  >
                    <Send className="w-3.5 h-3.5" />
                  </Button>
                </div>
              )}
            </motion.div>

            {/* Admin Notes (admin only) */}
            {user?.role === "admin" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="bg-card border border-amber-500/30 rounded-xl p-5"
                style={{ background: "oklch(0.75 0.18 70 / 0.05)" }}
              >
                <div className="flex items-center gap-2 mb-4">
                  <Lock className="w-4 h-4 text-amber-400" />
                  <h3 className="font-semibold text-sm text-amber-400">
                    Internal Admin Notes{" "}
                    <span className="text-muted-foreground font-normal">
                      ({adminNotes?.length ?? 0})
                    </span>
                  </h3>
                  <span className="text-xs bg-amber-500/10 text-amber-400 border border-amber-500/30 px-1.5 py-0.5 rounded">
                    Admin Only
                  </span>
                </div>

                {adminNotes && adminNotes.length > 0 ? (
                  <div className="space-y-3 mb-4">
                    {adminNotes.map((n) => (
                      <div key={n.note.id} className="flex gap-3">
                        <div className="w-7 h-7 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center flex-shrink-0">
                          <Lock className="w-3 h-3 text-amber-400" />
                        </div>
                        <div className="flex-1 bg-amber-500/5 border border-amber-500/20 rounded-lg p-3">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-medium text-amber-400">
                              {n.admin?.name ?? "Admin"}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {formatDate(n.note.createdAt)}
                            </span>
                          </div>
                          <p className="text-sm text-foreground/90">{n.note.content}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground mb-4">No internal notes yet.</p>
                )}

                <div className="flex gap-2">
                  <Textarea
                    placeholder="Add an internal note (not visible to citizens)..."
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    className="bg-background border-amber-500/20 resize-none min-h-[60px] text-sm"
                  />
                  <Button
                    size="sm"
                    className="self-end bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 border border-amber-500/30"
                    onClick={() => {
                      if (noteText.trim()) {
                        addNote.mutate({ complaintId, content: noteText.trim() });
                      }
                    }}
                    disabled={addNote.isPending || !noteText.trim()}
                  >
                    <Send className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </motion.div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Info card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-card border border-border rounded-xl p-5"
            >
              <h3 className="font-semibold text-sm mb-4">Complaint Details</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${badgeClass}`}>
                    {complaint.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Priority</span>
                  <span className={`font-medium capitalize ${priorityClass}`}>
                    {complaint.priority}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Category</span>
                  <span className="text-foreground capitalize">{issueType?.label}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Submitted</span>
                  <span className="text-foreground text-xs">{formatDate(complaint.createdAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Updated</span>
                  <span className="text-foreground text-xs">{formatDate(complaint.updatedAt)}</span>
                </div>
                {submitter && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Reported by</span>
                    <span className="text-foreground">{submitter.name ?? "Anonymous"}</span>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Department card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 }}
              className="bg-card border border-border rounded-xl p-5"
            >
              <div className="flex items-center gap-2 mb-3">
                <Building2 className="w-4 h-4 text-primary" />
                <h3 className="font-semibold text-sm">Assigned Department</h3>
              </div>
              <p className="text-sm text-foreground font-medium">{department}</p>
              <p className="text-xs text-muted-foreground mt-1">
                Responsible for resolving this issue
              </p>
            </motion.div>

            {/* Actions */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-card border border-border rounded-xl p-5"
            >
              <h3 className="font-semibold text-sm mb-3">Actions</h3>
              <div className="space-y-2">
                <Link href="/complaints">
                  <Button variant="outline" size="sm" className="w-full justify-start gap-2 border-border">
                    <ArrowLeft className="w-3.5 h-3.5" />
                    View All Complaints
                  </Button>
                </Link>
                <Link href="/map">
                  <Button variant="outline" size="sm" className="w-full justify-start gap-2 border-border">
                    <Map className="w-3.5 h-3.5" />
                    View on Map
                  </Button>
                </Link>
                <Link href={`/submit?type=${complaint.issueType}`}>
                  <Button variant="outline" size="sm" className="w-full justify-start gap-2 border-border">
                    <MessageSquare className="w-3.5 h-3.5" />
                    Report Similar Issue
                  </Button>
                </Link>
                {user?.role === "admin" && (
                  <Link href="/admin">
                    <Button size="sm" className="w-full justify-start gap-2 bg-primary/20 text-primary hover:bg-primary/30 border border-primary/30">
                      <Building2 className="w-3.5 h-3.5" />
                      Manage in Admin Panel
                    </Button>
                  </Link>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
