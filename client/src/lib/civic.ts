// Issue type configuration
export const ISSUE_TYPES = [
  { value: "pothole", label: "Pothole", icon: "🕳️", color: "#e07b39" },
  { value: "streetlight", label: "Streetlight", icon: "💡", color: "#f5c842" },
  { value: "garbage", label: "Garbage Overflow", icon: "🗑️", color: "#5cb85c" },
  { value: "water", label: "Water Leakage", icon: "💧", color: "#5bc0de" },
  { value: "fire", label: "Fire Accident", icon: "🔥", color: "#d9534f" },
  { value: "tree", label: "Fallen Tree", icon: "🌳", color: "#4cae4c" },
  { value: "construction", label: "Construction Zone", icon: "🚧", color: "#f0ad4e" },
  { value: "other", label: "Other", icon: "📋", color: "#9b59b6" },
] as const;

export type IssueType = (typeof ISSUE_TYPES)[number]["value"];

export const DEPARTMENTS: Record<IssueType, string> = {
  pothole: "Roads & Infrastructure",
  streetlight: "Electrical Department",
  garbage: "Sanitation Department",
  water: "Water & Sewage Board",
  fire: "Fire Department",
  tree: "Parks & Forestry",
  construction: "Urban Planning",
  other: "General Services",
};

export const PRIORITIES = [
  { value: "low", label: "Low", color: "text-blue-400" },
  { value: "medium", label: "Medium", color: "text-amber-400" },
  { value: "high", label: "High", color: "text-red-400" },
] as const;

export const STATUSES = [
  { value: "Open", label: "Open", badgeClass: "badge-open" },
  { value: "In Progress", label: "In Progress", badgeClass: "badge-progress" },
  { value: "Resolved", label: "Resolved", badgeClass: "badge-resolved" },
] as const;

export function getIssueType(value: string) {
  return ISSUE_TYPES.find((t) => t.value === value) ?? ISSUE_TYPES[ISSUE_TYPES.length - 1];
}

export function getStatusBadgeClass(status: string) {
  if (status === "Open") return "badge-open";
  if (status === "In Progress") return "badge-progress";
  if (status === "Resolved") return "badge-resolved";
  return "badge-open";
}

export function getPriorityColor(priority: string) {
  if (priority === "high") return "text-red-400";
  if (priority === "medium") return "text-amber-400";
  return "text-blue-400";
}

/**
 * Maps the database role enum (user/admin) to the display label (citizen/admin)
 * per the spec requirement that role labels are exactly "citizen" and "admin".
 */
export function getRoleLabel(role: string) {
  if (role === "admin") return "admin";
  return "citizen";
}

export function formatDate(date: Date | string | number) {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
