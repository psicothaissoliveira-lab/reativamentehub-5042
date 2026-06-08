import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, and, gte, desc } from "drizzle-orm";

/**
 * Validate portal token and return patient, or null
 */
async function getPatientByToken(token: string) {
  if (!token) return null;
  const [patient] = await db
    .select()
    .from(schema.patients)
    .where(eq(schema.patients.portalToken, token));
  return patient ?? null;
}

export const portal = new Hono()
  /**
   * GET /api/portal/me?token=xxx
   * Returns patient info + upcoming appointment + active exercises count + sessions
   */
  .get("/me", async (c) => {
    const token = c.req.query("token");
    if (!token) return c.json({ error: "Token obrigatório" }, 401);

    const patient = await getPatientByToken(token);
    if (!patient) return c.json({ error: "Link inválido ou expirado" }, 404);

    // Next upcoming appointment
    const now = new Date();
    const upcomingApts = await db
      .select()
      .from(schema.appointments)
      .where(
        and(
          eq(schema.appointments.patientId, patient.id),
          gte(schema.appointments.scheduledAt, now)
        )
      )
      .orderBy(schema.appointments.scheduledAt)
      .limit(1);

    // Active (pending) exercises count
    const allExercises = await db
      .select()
      .from(schema.exercises)
      .where(
        and(
          eq(schema.exercises.patientId, patient.id),
          eq(schema.exercises.completed, false)
        )
      );

    // Recent sessions (last 5 completed)
    const recentSessions = await db
      .select()
      .from(schema.sessions)
      .where(
        and(
          eq(schema.sessions.patientId, patient.id),
          eq(schema.sessions.status, "completed")
        )
      )
      .orderBy(desc(schema.sessions.completedAt))
      .limit(5);

    // Strip sensitive fields before sending patient info
    const { portalToken: _, ...safePatient } = patient as any;

    return c.json({
      patient: safePatient,
      nextAppointment: upcomingApts[0] ?? null,
      pendingExercisesCount: allExercises.length,
      recentSessions,
    });
  })

  /**
   * GET /api/portal/exercises?token=xxx
   * Returns all exercises for the patient
   */
  .get("/exercises", async (c) => {
    const token = c.req.query("token");
    if (!token) return c.json({ error: "Token obrigatório" }, 401);

    const patient = await getPatientByToken(token);
    if (!patient) return c.json({ error: "Link inválido ou expirado" }, 404);

    const exercises = await db
      .select()
      .from(schema.exercises)
      .where(eq(schema.exercises.patientId, patient.id))
      .orderBy(desc(schema.exercises.createdAt));

    return c.json({ exercises });
  })

  /**
   * GET /api/portal/sessions?token=xxx
   * Returns all sessions for the patient
   */
  .get("/sessions", async (c) => {
    const token = c.req.query("token");
    if (!token) return c.json({ error: "Token obrigatório" }, 401);

    const patient = await getPatientByToken(token);
    if (!patient) return c.json({ error: "Link inválido ou expirado" }, 404);

    const sessions = await db
      .select()
      .from(schema.sessions)
      .where(eq(schema.sessions.patientId, patient.id))
      .orderBy(schema.sessions.sessionNumber);

    return c.json({ sessions });
  })

  /**
   * PATCH /api/portal/exercises/:id/complete?token=xxx
   * Mark an exercise as completed
   */
  .patch("/exercises/:id/complete", async (c) => {
    const token = c.req.query("token");
    if (!token) return c.json({ error: "Token obrigatório" }, 401);

    const patient = await getPatientByToken(token);
    if (!patient) return c.json({ error: "Link inválido ou expirado" }, 404);

    const id = parseInt(c.req.param("id"));
    const body = await c.req.json().catch(() => ({}));

    // Confirm this exercise belongs to the patient
    const [existing] = await db
      .select()
      .from(schema.exercises)
      .where(and(eq(schema.exercises.id, id), eq(schema.exercises.patientId, patient.id)));

    if (!existing) return c.json({ error: "Exercício não encontrado" }, 404);

    const [updated] = await db
      .update(schema.exercises)
      .set({
        completed: true,
        completedAt: new Date(),
        patientFeedback: body.feedback ?? null,
      })
      .where(eq(schema.exercises.id, id))
      .returning();

    return c.json({ exercise: updated });
  });
