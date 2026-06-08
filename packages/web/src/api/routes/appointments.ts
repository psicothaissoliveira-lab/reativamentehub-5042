import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, and, gte, desc } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";
import { sendWhatsApp } from "./whatsapp";

export const appointments = new Hono()
  .get("/", requireAuth, async (c) => {
    const user = c.get("user")!;
    const all = await db
      .select()
      .from(schema.appointments)
      .where(eq(schema.appointments.professionalId, user.id))
      .orderBy(schema.appointments.scheduledAt);
    return c.json({ appointments: all }, 200);
  })
  .post("/", requireAuth, async (c) => {
    const user = c.get("user")!;
    const body = await c.req.json();
    const jitsiRoom = `reativamenteHub-${crypto.randomUUID().slice(0, 8)}`;

    // Convert scheduledAt string to Date object for Drizzle timestamp mode
    const scheduledAt = body.scheduledAt ? new Date(body.scheduledAt) : new Date();

    const [appointment] = await db
      .insert(schema.appointments)
      .values({ ...body, scheduledAt, professionalId: user.id, jitsiRoom })
      .returning();

    // Send WhatsApp confirmation if patient has a phone
    if (body.patientId) {
      try {
        const [patient] = await db
          .select()
          .from(schema.patients)
          .where(eq(schema.patients.id, body.patientId));

        if (patient?.phone) {
          const scheduledAt = appointment.scheduledAt
            ? new Date(appointment.scheduledAt)
            : null;
          const dateStr = scheduledAt
            ? scheduledAt.toLocaleString("pt-BR", {
                timeZone: "America/Sao_Paulo",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })
            : "em breve";

          const portalLink = patient.portalToken
            ? `${process.env.APP_URL ?? "https://reativamentehub.runable.app"}/meu-espaco?token=${patient.portalToken}`
            : "";

          const message =
            `Olá, ${patient.name}! 👋\n\n` +
            `Sua consulta com Dra. Thaís Oliveira foi agendada para *${dateStr}*.\n\n` +
            (appointment.jitsiRoom
              ? `🎥 Link da videochamada: https://meet.jit.si/${appointment.jitsiRoom}\n\n`
              : "") +
            (portalLink ? `📋 Acesse seu espaço pessoal: ${portalLink}\n\n` : "") +
            `Qualquer dúvida, entre em contato. Até lá! 🌸`;

          sendWhatsApp(patient.phone, message).catch((err) =>
            console.error("[WhatsApp] Failed to send appointment confirmation:", err)
          );
        }
      } catch (err) {
        console.error("[WhatsApp] Error fetching patient for notification:", err);
      }
    }

    return c.json({ appointment }, 201);
  })
  .get("/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const id = parseInt(c.req.param("id"));
    const [apt] = await db
      .select()
      .from(schema.appointments)
      .where(and(eq(schema.appointments.id, id), eq(schema.appointments.professionalId, user.id)));
    if (!apt) return c.json({ message: "Not found" }, 404);
    return c.json({ appointment: apt }, 200);
  })
  .put("/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const id = parseInt(c.req.param("id"));
    const body = await c.req.json();
    if (body.scheduledAt) body.scheduledAt = new Date(body.scheduledAt);
    const [apt] = await db
      .update(schema.appointments)
      .set(body)
      .where(and(eq(schema.appointments.id, id), eq(schema.appointments.professionalId, user.id)))
      .returning();
    return c.json({ appointment: apt }, 200);
  })
  .delete("/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const id = parseInt(c.req.param("id"));
    await db
      .delete(schema.appointments)
      .where(and(eq(schema.appointments.id, id), eq(schema.appointments.professionalId, user.id)));
    return c.json({ ok: true }, 200);
  });
