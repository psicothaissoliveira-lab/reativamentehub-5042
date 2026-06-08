import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, count, sum, and, gte } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";

export const dashboard = new Hono()
  .get("/stats", requireAuth, async (c) => {
    const user = c.get("user")!;

    const [patientsCount] = await db
      .select({ count: count() })
      .from(schema.patients)
      .where(and(eq(schema.patients.professionalId, user.id), eq(schema.patients.status, "active")));

    const [sessionsCount] = await db
      .select({ count: count() })
      .from(schema.sessions)
      .where(and(eq(schema.sessions.professionalId, user.id), eq(schema.sessions.status, "completed")));

    const [pendingSessions] = await db
      .select({ count: count() })
      .from(schema.appointments)
      .where(and(eq(schema.appointments.professionalId, user.id), eq(schema.appointments.status, "scheduled")));

    const [revenue] = await db
      .select({ total: sum(schema.invoices.amount) })
      .from(schema.invoices)
      .where(and(eq(schema.invoices.professionalId, user.id), eq(schema.invoices.status, "paid")));

    const recentPatients = await db
      .select()
      .from(schema.patients)
      .where(eq(schema.patients.professionalId, user.id))
      .orderBy(schema.patients.createdAt)
      .limit(5);

    const upcomingAppointments = await db
      .select()
      .from(schema.appointments)
      .where(and(
        eq(schema.appointments.professionalId, user.id),
        eq(schema.appointments.status, "scheduled"),
      ))
      .orderBy(schema.appointments.scheduledAt)
      .limit(5);

    return c.json({
      stats: {
        activePatients: patientsCount?.count ?? 0,
        completedSessions: sessionsCount?.count ?? 0,
        pendingAppointments: pendingSessions?.count ?? 0,
        totalRevenue: revenue?.total ?? 0,
      },
      recentPatients,
      upcomingAppointments,
    }, 200);
  });
