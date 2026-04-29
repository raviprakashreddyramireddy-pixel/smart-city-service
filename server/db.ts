import { and, count, desc, eq, gte, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  adminActions,
  adminNotes,
  comments,
  complaints,
  departments,
  InsertAdminAction,
  InsertDepartment,
  InsertLocation,
  InsertRecommendation,
  InsertStatusLog,
  InsertUser,
  locations,
  notifications,
  recommendations,
  statusHistory,
  statusLogs,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ────────────────────────────────────────────────────────────────────

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};

  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    const value = user[field];
    if (value === undefined) continue;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  }

  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }

  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

// ─── Complaints ───────────────────────────────────────────────────────────────

export async function createComplaint(data: {
  userId: number;
  title: string;
  description: string;
  issueType: string;
  location: string;
  latitude?: string;
  longitude?: string;
  priority: string;
  photoUrls?: string[];
}) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  const photoUrlsJson = data.photoUrls ? JSON.stringify(data.photoUrls) : null;
  const result = await db.insert(complaints).values({
    userId: data.userId,
    title: data.title,
    description: data.description,
    issueType: data.issueType as any,
    location: data.location,
    latitude: data.latitude,
    longitude: data.longitude,
    priority: data.priority as any,
    status: "Open",
    photoUrls: photoUrlsJson,
  });
  return result;
}

export async function getComplaintById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select({
      complaint: complaints,
      user: { id: users.id, name: users.name, email: users.email },
    })
    .from(complaints)
    .leftJoin(users, eq(complaints.userId, users.id))
    .where(eq(complaints.id, id))
    .limit(1);
  return result[0];
}

export async function listComplaints(filters: {
  status?: string;
  issueType?: string;
  priority?: string;
  userId?: number;
  fromDate?: Date;
  toDate?: Date;
  limit?: number;
  offset?: number;
}) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters.status) conditions.push(eq(complaints.status, filters.status as any));
  if (filters.issueType) conditions.push(eq(complaints.issueType, filters.issueType as any));
  if (filters.priority) conditions.push(eq(complaints.priority, filters.priority as any));
  if (filters.userId) conditions.push(eq(complaints.userId, filters.userId));
  if (filters.fromDate) conditions.push(gte(complaints.createdAt, filters.fromDate));
  if (filters.toDate) conditions.push(lte(complaints.createdAt, filters.toDate));

  const query = db
    .select({
      complaint: complaints,
      user: { id: users.id, name: users.name },
    })
    .from(complaints)
    .leftJoin(users, eq(complaints.userId, users.id))
    .orderBy(desc(complaints.createdAt))
    .limit(filters.limit ?? 50)
    .offset(filters.offset ?? 0);

  if (conditions.length > 0) {
    return query.where(and(...conditions));
  }
  return query;
}

export async function updateComplaintStatus(
  id: number,
  status: string,
  adminId: number,
  note?: string
) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  const existing = await db.select().from(complaints).where(eq(complaints.id, id)).limit(1);
  const fromStatus = existing[0]?.status ?? null;
  await db.update(complaints).set({ status: status as any }).where(eq(complaints.id, id));
  await db.insert(statusHistory).values({
    complaintId: id,
    fromStatus: fromStatus ?? undefined,
    toStatus: status,
    changedBy: adminId,
    note,
  });
}

export async function updateComplaintDepartment(id: number, department: string) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  await db.update(complaints).set({ department }).where(eq(complaints.id, id));
}

export async function getStatusHistory(complaintId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      history: statusHistory,
      admin: { id: users.id, name: users.name },
    })
    .from(statusHistory)
    .leftJoin(users, eq(statusHistory.changedBy, users.id))
    .where(eq(statusHistory.complaintId, complaintId))
    .orderBy(statusHistory.createdAt);
}

// ─── Comments ─────────────────────────────────────────────────────────────────

export async function addComment(complaintId: number, userId: number, content: string) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  await db.insert(comments).values({ complaintId, userId, content });
}

export async function getCommentsByComplaintId(complaintId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      comment: comments,
      user: { id: users.id, name: users.name },
    })
    .from(comments)
    .leftJoin(users, eq(comments.userId, users.id))
    .where(eq(comments.complaintId, complaintId))
    .orderBy(comments.createdAt);
}

// ─── Admin Notes ──────────────────────────────────────────────────────────────

export async function addAdminNote(complaintId: number, adminId: number, content: string) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  await db.insert(adminNotes).values({ complaintId, adminId, content });
}

export async function getAdminNotes(complaintId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      note: adminNotes,
      admin: { id: users.id, name: users.name },
    })
    .from(adminNotes)
    .leftJoin(users, eq(adminNotes.adminId, users.id))
    .where(eq(adminNotes.complaintId, complaintId))
    .orderBy(adminNotes.createdAt);
}

// ─── Notifications ────────────────────────────────────────────────────────────

export async function createNotification(
  userId: number,
  message: string,
  complaintId?: number
) {
  const db = await getDb();
  if (!db) return;
  await db.insert(notifications).values({ userId, message, complaintId });
}

export async function getUserNotifications(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(30);
}

export async function markNotificationsRead(userId: number) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export async function getAnalytics() {
  const db = await getDb();
  if (!db) return null;

  const [totalResult, statusResult, typeResult] = await Promise.all([
    db.select({ count: count() }).from(complaints),
    db
      .select({ status: complaints.status, count: count() })
      .from(complaints)
      .groupBy(complaints.status),
    db
      .select({ issueType: complaints.issueType, count: count() })
      .from(complaints)
      .groupBy(complaints.issueType),
  ]);

  return {
    total: totalResult[0]?.count ?? 0,
    byStatus: statusResult,
    byType: typeResult,
  };
}

export async function getResolutionTrend() {
  const db = await getDb();
  if (!db) return [];
  // Get resolved complaints grouped by day (last 30 days)
  const result = await db
    .select({
      date: sql<string>`DATE(${complaints.updatedAt})`.as('date'),
      count: count(),
      avgHours: sql<number>`AVG(TIMESTAMPDIFF(HOUR, ${complaints.createdAt}, ${complaints.updatedAt}))`.as('avgHours'),
    })
    .from(complaints)
    .where(
      and(
        eq(complaints.status, 'Resolved'),
        gte(complaints.updatedAt, new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
      )
    )
    .groupBy(sql`DATE(${complaints.updatedAt})`)
    .orderBy(sql`DATE(${complaints.updatedAt})`);
  return result;
}

export async function getRecentComplaints(limit = 5) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(complaints)
    .orderBy(desc(complaints.createdAt))
    .limit(limit);
}

// ─── Admin Actions ────────────────────────────────────────────────────────────

export async function createAdminAction(data: InsertAdminAction) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.insert(adminActions).values(data);
}

export async function getAdminActionsByComplaint(complaintId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(adminActions)
    .where(eq(adminActions.complaintId, complaintId))
    .orderBy(desc(adminActions.actionTime));
}

export async function listAdminActions() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(adminActions)
    .orderBy(desc(adminActions.actionTime))
    .limit(100);
}

// ─── Departments ──────────────────────────────────────────────────────────────

export async function createDepartment(data: InsertDepartment) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.insert(departments).values(data);
}

export async function getDepartmentById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(departments)
    .where(eq(departments.deptId, id))
    .limit(1);
  return result[0];
}

export async function listDepartments() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(departments);
}

// ─── Locations ────────────────────────────────────────────────────────────────

export async function createLocation(data: InsertLocation) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.insert(locations).values(data);
}

export async function getLocationById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(locations)
    .where(eq(locations.areaId, id))
    .limit(1);
  return result[0];
}

export async function listLocations() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(locations);
}

// ─── Recommendations ─────────────────────────────────────────────────────────

export async function createRecommendation(data: InsertRecommendation) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.insert(recommendations).values(data);
}

export async function getRecommendationsByComplaint(complaintId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      recommendation: recommendations,
      department: { deptId: departments.deptId, deptName: departments.deptName },
    })
    .from(recommendations)
    .leftJoin(departments, eq(recommendations.deptId, departments.deptId))
    .where(eq(recommendations.complaintId, complaintId))
    .orderBy(desc(recommendations.generatedTimeRec));
}

export async function listRecommendations() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      recommendation: recommendations,
      department: { deptId: departments.deptId, deptName: departments.deptName },
    })
    .from(recommendations)
    .leftJoin(departments, eq(recommendations.deptId, departments.deptId))
    .orderBy(desc(recommendations.generatedTimeRec))
    .limit(50);
}

// ─── Status Logs ──────────────────────────────────────────────────────────────

export async function createStatusLog(data: InsertStatusLog) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  return db.insert(statusLogs).values(data);
}

export async function getStatusLogsByComplaint(complaintId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(statusLogs)
    .where(eq(statusLogs.complaintId, complaintId))
    .orderBy(desc(statusLogs.updateTime));
}

export async function listStatusLogs() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(statusLogs)
    .orderBy(desc(statusLogs.updateTime))
    .limit(100);
}
