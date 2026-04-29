import { useAuth } from "@/_core/hooks/useAuth";
import { getGoogleLoginUrl } from "@/const";
import { DEPARTMENTS, ISSUE_TYPES, IssueType } from "@/lib/civic";
import { trpc } from "@/lib/trpc";
import { motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Loader2, MapPin, PlusCircle, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation, useSearch } from "wouter";
import NavBar from "../components/NavBar";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { toast } from "sonner";

export default function SubmitComplaint() {
  const { isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const defaultType = params.get("type") ?? "pothole";

  const [form, setForm] = useState({
    title: "",
    description: "",
    issueType: defaultType as IssueType,
    location: "",
    latitude: "",
    longitude: "",
    priority: "medium" as "low" | "medium" | "high",
  });
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const createMutation = trpc.complaints.create.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      toast.success("Complaint submitted successfully!");
    },
    onError: (err) => {
      toast.error(err.message ?? "Failed to submit complaint");
    },
  });

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      window.location.href = getGoogleLoginUrl();
    }
  }, [loading, isAuthenticated]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 3);
    setPhotoFiles(files);
    const previews = files.map((f) => URL.createObjectURL(f));
    setPhotoPreviews(previews);
  };

  const removePhoto = (i: number) => {
    setPhotoFiles((prev) => prev.filter((_, idx) => idx !== i));
    setPhotoPreviews((prev) => prev.filter((_, idx) => idx !== i));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.description || !form.location) {
      toast.error("Please fill in all required fields");
      return;
    }

    // Upload photos to storage if any
    let photoUrls: string[] = [];
    if (photoFiles.length > 0) {
      try {
        const uploadPromises = photoFiles.map(async (file) => {
          const formData = new FormData();
          formData.append("file", file);
          const res = await fetch("/api/upload", { method: "POST", body: formData });
          if (!res.ok) throw new Error("Upload failed");
          const data = await res.json();
          return data.url as string;
        });
        photoUrls = await Promise.all(uploadPromises);
      } catch {
        // Use placeholder URLs if upload fails
        photoUrls = photoPreviews;
      }
    }

    createMutation.mutate({ ...form, photoUrls });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-background">
        <NavBar />
        <div className="container pt-32 flex flex-col items-center justify-center text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", duration: 0.6 }}
            className="w-20 h-20 rounded-full bg-green-500/20 border border-green-500/40 flex items-center justify-center mb-6"
          >
            <CheckCircle2 className="w-10 h-10 text-green-400" />
          </motion.div>
          <h2 className="text-3xl font-display font-bold mb-3">Complaint Submitted!</h2>
          <p className="text-muted-foreground mb-8 max-w-md">
            Your complaint has been recorded and will be assigned to the{" "}
            <strong className="text-foreground">{DEPARTMENTS[form.issueType]}</strong>. You'll
            receive updates as it progresses.
          </p>
          <div className="flex gap-3">
            <Button
              onClick={() => navigate("/complaints")}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              View All Complaints
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setSubmitted(false);
                setForm({ title: "", description: "", issueType: "pothole", location: "", latitude: "", longitude: "", priority: "medium" });
                setPhotoFiles([]);
                setPhotoPreviews([]);
              }}
            >
              Submit Another
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const selectedType = ISSUE_TYPES.find((t) => t.value === form.issueType);

  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <div className="container pt-24 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl mx-auto"
        >
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/40 flex items-center justify-center">
                <PlusCircle className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-display font-bold">Report an Issue</h1>
                <p className="text-sm text-muted-foreground">
                  Help us improve your city by reporting infrastructure problems
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Issue Type */}
            <div className="bg-card border border-border rounded-xl p-5">
              <Label className="text-sm font-semibold mb-3 block">Issue Type *</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ISSUE_TYPES.map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, issueType: type.value as IssueType }))}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-lg border transition-all text-xs font-medium ${
                      form.issueType === type.value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-background text-muted-foreground hover:border-border/80 hover:text-foreground"
                    }`}
                  >
                    <span className="text-xl">{type.icon}</span>
                    <span className="text-center leading-tight">{type.label}</span>
                  </button>
                ))}
              </div>
              {selectedType && (
                <p className="mt-3 text-xs text-muted-foreground flex items-center gap-1.5">
                  <AlertCircle className="w-3 h-3" />
                  Will be assigned to:{" "}
                  <strong className="text-foreground">{DEPARTMENTS[form.issueType]}</strong>
                </p>
              )}
            </div>

            {/* Title & Description */}
            <div className="bg-card border border-border rounded-xl p-5 space-y-4">
              <div>
                <Label htmlFor="title" className="text-sm font-semibold mb-1.5 block">
                  Title *
                </Label>
                <Input
                  id="title"
                  placeholder="Brief description of the issue..."
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="bg-background border-border"
                  required
                />
              </div>
              <div>
                <Label htmlFor="description" className="text-sm font-semibold mb-1.5 block">
                  Description *
                </Label>
                <Textarea
                  id="description"
                  placeholder="Provide details about the issue — size, severity, how long it's been there..."
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="bg-background border-border min-h-[100px] resize-none"
                  required
                />
              </div>
            </div>

            {/* Location */}
            <div className="bg-card border border-border rounded-xl p-5">
              <Label htmlFor="location" className="text-sm font-semibold mb-1.5 block">
                Location *
              </Label>
              <p className="text-xs text-muted-foreground mb-3">
                Google map link for live location
              </p>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="location"
                  placeholder="Paste Google Maps live location link..."
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  className="bg-background border-border pl-9"
                  required
                />
              </div>
            </div>

            {/* Priority */}
            <div className="bg-card border border-border rounded-xl p-5">
              <Label className="text-sm font-semibold mb-3 block">Priority Level *</Label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { value: "low", label: "Low", desc: "Minor inconvenience", color: "#60a5fa", icon: "🔵" },
                  { value: "medium", label: "Medium", desc: "Needs attention soon", color: "#f59e0b", icon: "🟡" },
                  { value: "high", label: "High", desc: "Urgent — safety risk", color: "#ef4444", icon: "🔴" },
                ].map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, priority: p.value as "low" | "medium" | "high" }))}
                    className={`flex flex-col items-center gap-1 p-3 rounded-lg border transition-all ${
                      form.priority === p.value
                        ? "border-current bg-current/10"
                        : "border-border bg-background hover:border-border/80"
                    }`}
                    style={form.priority === p.value ? { borderColor: p.color, color: p.color } : {}}
                  >
                    <span className="text-lg">{p.icon}</span>
                    <span className="text-xs font-semibold">{p.label}</span>
                    <span className="text-[10px] text-muted-foreground text-center">{p.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Photo Upload */}
            <div className="bg-card border border-border rounded-xl p-5">
              <Label className="text-sm font-semibold mb-3 block">
                Photos{" "}
                <span className="text-muted-foreground font-normal">(optional, up to 3)</span>
              </Label>
              <div
                className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">
                  Click to upload photos or drag and drop
                </p>
                <p className="text-xs text-muted-foreground mt-1">PNG, JPG up to 5MB each</p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleFileChange}
              />
              {photoPreviews.length > 0 && (
                <div className="flex gap-3 mt-3">
                  {photoPreviews.map((preview, i) => (
                    <div key={i} className="relative w-20 h-20">
                      <img
                        src={preview}
                        alt={`Preview ${i + 1}`}
                        className="w-full h-full object-cover rounded-lg border border-border"
                      />
                      <button
                        type="button"
                        onClick={() => removePhoto(i)}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Submit */}
            <Button
              type="submit"
              size="lg"
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 glow-cyan"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <PlusCircle className="w-4 h-4 mr-2" />
                  Submit Complaint
                </>
              )}
            </Button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
