import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { notifyOwner } from "./_core/notification";
import {
  addAdminNote,
  addComment,
  createComplaint,
  createNotification,
  getAdminNotes,
  getAnalytics,
  getCommentsByComplaintId,
  getComplaintById,
  getUserNotifications,
  listComplaints,
  markNotificationsRead,
  updateComplaintDepartment,
  updateComplaintStatus,
  getStatusHistory,
  getRecentComplaints,
  getResolutionTrend,
} from "./db";

// Admin guard middleware
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required" });
  }
  return next({ ctx });
});

// ─── Complaints Router ────────────────────────────────────────────────────────

const complaintsRouter = router({
  list: publicProcedure
    .input(
      z.object({
        status: z.string().optional(),
        issueType: z.string().optional(),
        priority: z.string().optional(),
        fromDate: z.number().optional(),
        toDate: z.number().optional(),
        limit: z.number().optional(),
        offset: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      return listComplaints({
        status: input.status,
        issueType: input.issueType,
        priority: input.priority,
        fromDate: input.fromDate ? new Date(input.fromDate) : undefined,
        toDate: input.toDate ? new Date(input.toDate) : undefined,
        limit: input.limit,
        offset: input.offset,
      });
    }),

  myComplaints: protectedProcedure
    .input(
      z.object({
        status: z.string().optional(),
        limit: z.number().optional(),
        offset: z.number().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      return listComplaints({
        userId: ctx.user.id,
        status: input.status,
        limit: input.limit,
        offset: input.offset,
      });
    }),

  getById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const result = await getComplaintById(input.id);
      if (!result) throw new TRPCError({ code: "NOT_FOUND" });
      return result;
    }),

  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(3).max(255),
        description: z.string().min(10),
        issueType: z.enum([
          "pothole",
          "streetlight",
          "garbage",
          "water",
          "fire",
          "tree",
          "construction",
          "other",
        ]),
        location: z.string().min(3),
        latitude: z.string().optional(),
        longitude: z.string().optional(),
        priority: z.enum(["low", "medium", "high"]),
        photoUrls: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await createComplaint({ ...input, userId: ctx.user.id });

      // Notify owner on high-priority complaints
      if (input.priority === "high") {
        await notifyOwner({
          title: `🚨 High Priority Complaint: ${input.title}`,
          content: `A new high-priority complaint has been submitted.\n\nType: ${input.issueType}\nLocation: ${input.location}\nDescription: ${input.description}`,
        });
      }

      return { success: true };
    }),

  updateStatus: adminProcedure
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["Open", "In Progress", "Resolved"]),
        note: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await updateComplaintStatus(input.id, input.status, ctx.user.id, input.note);

      // Notify the complaint owner
      const complaint = await getComplaintById(input.id);
      if (complaint) {
        const msg =
          input.status === "Resolved"
            ? `✅ Your complaint "${complaint.complaint.title}" has been resolved.`
            : input.status === "In Progress"
            ? `🔧 Work has started on your complaint "${complaint.complaint.title}".`
            : `📋 Your complaint "${complaint.complaint.title}" status changed to ${input.status}.`;
        await createNotification(complaint.complaint.userId, msg, input.id);
      }

      return { success: true };
    }),

  updateDepartment: adminProcedure
    .input(z.object({ id: z.number(), department: z.string() }))
    .mutation(async ({ input }) => {
      await updateComplaintDepartment(input.id, input.department);
      const complaint = await getComplaintById(input.id);
      if (complaint) {
        await createNotification(
          complaint.complaint.userId,
          `🏢 Your complaint "${complaint.complaint.title}" has been assigned to ${input.department}.`,
          input.id
        );
      }
      return { success: true };
    }),

  statusHistory: publicProcedure
    .input(z.object({ complaintId: z.number() }))
    .query(async ({ input }) => {
      return getStatusHistory(input.complaintId);
    }),

  recent: publicProcedure.query(async () => {
    return getRecentComplaints(5);
  }),
});

// ─── Comments Router ──────────────────────────────────────────────────────────

const commentsRouter = router({
  list: publicProcedure
    .input(z.object({ complaintId: z.number() }))
    .query(async ({ input }) => {
      return getCommentsByComplaintId(input.complaintId);
    }),

  add: protectedProcedure
    .input(z.object({ complaintId: z.number(), content: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      await addComment(input.complaintId, ctx.user.id, input.content);
      return { success: true };
    }),
});

// ─── Admin Notes Router ───────────────────────────────────────────────────────

const adminNotesRouter = router({
  list: adminProcedure
    .input(z.object({ complaintId: z.number() }))
    .query(async ({ input }) => {
      return getAdminNotes(input.complaintId);
    }),

  add: adminProcedure
    .input(z.object({ complaintId: z.number(), content: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      await addAdminNote(input.complaintId, ctx.user.id, input.content);
      return { success: true };
    }),
});

// ─── Notifications Router ─────────────────────────────────────────────────────

const notificationsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    return getUserNotifications(ctx.user.id);
  }),

  markRead: protectedProcedure.mutation(async ({ ctx }) => {
    await markNotificationsRead(ctx.user.id);
    return { success: true };
  }),
});

// ─── Analytics Router ─────────────────────────────────────────────────────────

const analyticsRouter = router({
  summary: adminProcedure.query(async () => {
    return getAnalytics();
  }),
  resolutionTrend: adminProcedure.query(async () => {
    return getResolutionTrend();
  }),
});

// ─── App Router ───────────────────────────────────────────────────────────────

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  complaints: complaintsRouter,
  comments: commentsRouter,
  adminNotes: adminNotesRouter,
  notifications: notificationsRouter,
  analytics: analyticsRouter,
});

export type AppRouter = typeof appRouter;
