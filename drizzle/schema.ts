import {
  boolean,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["citizen", "admin"]).default("citizen").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const complaints = mysqlTable("complaints", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  issueType: mysqlEnum("issueType", [
    "pothole",
    "streetlight",
    "garbage",
    "water",
    "fire",
    "tree",
    "construction",
    "other",
  ]).notNull(),
  location: varchar("location", { length: 512 }).notNull(),
  latitude: varchar("latitude", { length: 32 }),
  longitude: varchar("longitude", { length: 32 }),
  priority: mysqlEnum("priority", ["low", "medium", "high"]).default("medium").notNull(),
  status: mysqlEnum("status", ["Open", "In Progress", "Resolved"]).default("Open").notNull(),
  department: varchar("department", { length: 128 }),
  photoUrls: text("photoUrls"), // JSON array of URLs
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Complaint = typeof complaints.$inferSelect;
export type InsertComplaint = typeof complaints.$inferInsert;

export const comments = mysqlTable("comments", {
  id: int("id").autoincrement().primaryKey(),
  complaintId: int("complaintId").notNull(),
  userId: int("userId").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Comment = typeof comments.$inferSelect;
export type InsertComment = typeof comments.$inferInsert;

export const adminNotes = mysqlTable("adminNotes", {
  id: int("id").autoincrement().primaryKey(),
  complaintId: int("complaintId").notNull(),
  adminId: int("adminId").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AdminNote = typeof adminNotes.$inferSelect;
export type InsertAdminNote = typeof adminNotes.$inferInsert;

export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  complaintId: int("complaintId"),
  message: text("message").notNull(),
  isRead: boolean("isRead").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

export const statusHistory = mysqlTable("statusHistory", {
  id: int("id").autoincrement().primaryKey(),
  complaintId: int("complaintId").notNull(),
  fromStatus: varchar("fromStatus", { length: 32 }),
  toStatus: varchar("toStatus", { length: 32 }).notNull(),
  changedBy: int("changedBy").notNull(),
  note: text("note"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type StatusHistory = typeof statusHistory.$inferSelect;

// ─── Admin Actions (audit log for complaints) ────────────────────────────────

export const adminActions = mysqlTable("admin_actions", {
  actionId: int("action_id").autoincrement().primaryKey(),
  complaintId: int("complaint_id").notNull(),
  actionDescription: text("action_description"),
  actionTime: timestamp("action_time").defaultNow().notNull(),
});

export type AdminAction = typeof adminActions.$inferSelect;
export type InsertAdminAction = typeof adminActions.$inferInsert;

// ─── Departments ──────────────────────────────────────────────────────────────

export const departments = mysqlTable("departments", {
  deptId: int("dept_id").autoincrement().primaryKey(),
  deptName: varchar("dept_name", { length: 128 }).notNull(),
  contactEmail: varchar("contact_email", { length: 320 }),
});

export type Department = typeof departments.$inferSelect;
export type InsertDepartment = typeof departments.$inferInsert;

// ─── Locations ────────────────────────────────────────────────────────────────

export const locations = mysqlTable("locations", {
  areaId: int("area_id").autoincrement().primaryKey(),
  areaName: varchar("area_name", { length: 255 }).notNull(),
  city: varchar("city", { length: 128 }),
  state: varchar("state", { length: 128 }),
});

export type Location = typeof locations.$inferSelect;
export type InsertLocation = typeof locations.$inferInsert;

// ─── Recommendations ─────────────────────────────────────────────────────────

export const recommendations = mysqlTable("recommendations", {
  recId: int("rec_id").autoincrement().primaryKey(),
  complaintId: int("complaint_id").notNull(),
  deptId: int("dept_id").notNull(),
  suggestedAction: text("suggested_action"),
  priorityReason: varchar("priority_reason", { length: 255 }),
  generatedTimeRec: timestamp("generated_time_rec").defaultNow().notNull(),
});

export type Recommendation = typeof recommendations.$inferSelect;
export type InsertRecommendation = typeof recommendations.$inferInsert;

// ─── Status Logs ──────────────────────────────────────────────────────────────

export const statusLogs = mysqlTable("status_logs", {
  logId: int("log_id").autoincrement().primaryKey(),
  complaintId: int("complaint_id").notNull(),
  previousStatus: varchar("previous_status", { length: 64 }),
  updatedBy: varchar("updated_by", { length: 128 }),
  updateTime: timestamp("update_time").defaultNow().notNull(),
});

export type StatusLog = typeof statusLogs.$inferSelect;
export type InsertStatusLog = typeof statusLogs.$inferInsert;
