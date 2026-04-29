# Smart City Civic Complaint Management — TODO

## Phase 1: Database & Backend
- [x] Extend drizzle schema: complaints, comments, admin_notes, notifications tables
- [x] Run drizzle-kit generate and apply migration SQL
- [x] Add DB query helpers in server/db.ts
- [x] Add tRPC routers: complaints, comments, adminNotes, notifications, analytics
- [x] Role-based access: citizen vs admin procedures
- [x] Owner notification on high-priority complaint submission
- [x] File upload endpoint /api/upload with multer + S3 storage
- [x] Citizen notifications on status/department changes

## Phase 2: Homepage & Layout
- [x] Global dark civic-tech theme (deep navy, cyan, amber) in index.css
- [x] App routing setup in App.tsx (all pages)
- [x] 3D-inspired animated city homepage with floating issue category markers
- [x] Hero section with CTA buttons (Submit / Track)
- [x] Top navigation bar with auth state

## Phase 3: Complaint Pages
- [x] Complaint submission form (type, location, description, photo upload, priority)
- [x] Complaint list view with filters (status, category, date range)
- [x] Complaint detail page (description, photos, timeline, department, citizen comments)
- [x] My Complaints page for citizens with notifications panel

## Phase 4: Admin Dashboard
- [x] Admin dashboard with complaint table, search/filter
- [x] Update complaint status (Open → In Progress → Resolved)
- [x] Assign department to complaint
- [x] Add internal admin notes (separate from citizen comments)
- [x] Analytics dashboard: complaints by category chart, status distribution pie, KPI cards

## Phase 5: Map & Notifications
- [x] Live map view with all active complaints as category-specific icon pins
- [x] Dark map style applied
- [x] Clicking pin opens complaint detail panel with link to full detail page
- [x] Notification panel showing recent updates
- [x] In-app notification badge in NavBar

## Phase 6: Polish & Tests
- [x] Fully responsive design across all screen sizes
- [x] Smooth framer-motion animations and transitions
- [x] 24 Vitest unit tests for all backend procedures and role guards
- [x] Zero TypeScript errors
