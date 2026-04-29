import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock the DB module so tests don't need a real database
vi.mock("./db", () => ({
  listComplaints: vi.fn().mockResolvedValue([]),
  getComplaintById: vi.fn().mockResolvedValue(null),
  createComplaint: vi.fn().mockResolvedValue(undefined),
  updateComplaintStatus: vi.fn().mockResolvedValue(undefined),
  updateComplaintDepartment: vi.fn().mockResolvedValue(undefined),
  addComment: vi.fn().mockResolvedValue(undefined),
  addAdminNote: vi.fn().mockResolvedValue(undefined),
  getCommentsByComplaintId: vi.fn().mockResolvedValue([]),
  getAdminNotes: vi.fn().mockResolvedValue([]),
  getUserNotifications: vi.fn().mockResolvedValue([]),
  markNotificationsRead: vi.fn().mockResolvedValue(undefined),
  getAnalytics: vi.fn().mockResolvedValue({ total: 0, byStatus: [], byType: [] }),
  createNotification: vi.fn().mockResolvedValue(undefined),
  getStatusHistory: vi.fn().mockResolvedValue([]),
  getRecentComplaints: vi.fn().mockResolvedValue([]),
}));

// Mock notifyOwner to avoid network calls
vi.mock("./_core/notification", () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}));

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function makeCtx(role: "user" | "admin" = "user"): TrpcContext {
  const user: AuthenticatedUser = {
    id: role === "admin" ? 99 : 1,
    openId: `test-${role}`,
    email: `${role}@example.com`,
    name: `Test ${role}`,
    loginMethod: "manus",
    role,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

function makePublicCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("complaints.list", () => {
  it("returns empty array for public user with no data", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.complaints.list({});
    expect(result).toEqual([]);
  });

  it("accepts status filter", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.complaints.list({ status: "Open" });
    expect(Array.isArray(result)).toBe(true);
  });

  it("accepts issueType filter", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.complaints.list({ issueType: "pothole" });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("complaints.create", () => {
  it("creates a complaint for authenticated user", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    const result = await caller.complaints.create({
      title: "Large pothole on Main St",
      description: "There is a large pothole that is dangerous for vehicles",
      issueType: "pothole",
      location: "123 Main Street",
      priority: "medium",
    });
    expect(result).toEqual({ success: true });
  });

  it("notifies owner on high-priority complaints", async () => {
    const { notifyOwner } = await import("./_core/notification");
    const caller = appRouter.createCaller(makeCtx("user"));
    await caller.complaints.create({
      title: "Burst water main flooding road",
      description: "A water main has burst and is flooding the entire road causing danger",
      issueType: "water",
      location: "456 Oak Avenue",
      priority: "high",
    });
    expect(notifyOwner).toHaveBeenCalledWith(
      expect.objectContaining({ title: expect.stringContaining("High Priority") })
    );
  });

  it("does not notify owner for low-priority complaints", async () => {
    const { notifyOwner } = await import("./_core/notification");
    vi.clearAllMocks();
    const caller = appRouter.createCaller(makeCtx("user"));
    await caller.complaints.create({
      title: "Minor crack in pavement",
      description: "There is a small crack in the pavement near the bus stop",
      issueType: "pothole",
      location: "789 Pine Road",
      priority: "low",
    });
    expect(notifyOwner).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated user", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    await expect(
      caller.complaints.create({
        title: "Test complaint",
        description: "Test description for the complaint",
        issueType: "garbage",
        location: "Test location",
        priority: "medium",
      })
    ).rejects.toThrow();
  });
});

describe("complaints.updateStatus", () => {
  it("allows admin to update status", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.complaints.updateStatus({
      id: 1,
      status: "In Progress",
    });
    expect(result).toEqual({ success: true });
  });

  it("rejects non-admin user", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(
      caller.complaints.updateStatus({ id: 1, status: "Resolved" })
    ).rejects.toThrow();
  });

  it("rejects unauthenticated user", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    await expect(
      caller.complaints.updateStatus({ id: 1, status: "Resolved" })
    ).rejects.toThrow();
  });
});

describe("complaints.updateDepartment", () => {
  it("allows admin to assign department", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.complaints.updateDepartment({
      id: 1,
      department: "Roads & Infrastructure",
    });
    expect(result).toEqual({ success: true });
  });

  it("rejects non-admin user", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(
      caller.complaints.updateDepartment({ id: 1, department: "Roads & Infrastructure" })
    ).rejects.toThrow();
  });
});

describe("comments", () => {
  it("lists comments publicly", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.comments.list({ complaintId: 1 });
    expect(Array.isArray(result)).toBe(true);
  });

  it("allows authenticated user to add comment", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    const result = await caller.comments.add({ complaintId: 1, content: "This is a test comment" });
    expect(result).toEqual({ success: true });
  });

  it("rejects unauthenticated comment", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    await expect(
      caller.comments.add({ complaintId: 1, content: "Test" })
    ).rejects.toThrow();
  });
});

describe("adminNotes", () => {
  it("allows admin to add internal note", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.adminNotes.add({ complaintId: 1, content: "Internal note for team" });
    expect(result).toEqual({ success: true });
  });

  it("rejects citizen from adding admin note", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(
      caller.adminNotes.add({ complaintId: 1, content: "Trying to add admin note" })
    ).rejects.toThrow();
  });

  it("rejects citizen from listing admin notes", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(
      caller.adminNotes.list({ complaintId: 1 })
    ).rejects.toThrow();
  });
});

describe("analytics.summary", () => {
  it("returns analytics for admin", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.analytics.summary();
    expect(result).toHaveProperty("total");
    expect(result).toHaveProperty("byStatus");
    expect(result).toHaveProperty("byType");
  });

  it("rejects analytics for non-admin", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(caller.analytics.summary()).rejects.toThrow();
  });
});

describe("notifications", () => {
  it("returns notifications for authenticated user", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    const result = await caller.notifications.list();
    expect(Array.isArray(result)).toBe(true);
  });

  it("rejects unauthenticated notification list", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    await expect(caller.notifications.list()).rejects.toThrow();
  });

  it("marks notifications as read", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    const result = await caller.notifications.markRead();
    expect(result).toEqual({ success: true });
  });
});
