import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";

export const sessionsRoute = new Hono()
  .get("/:id", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    const [session] = await db
      .select()
      .from(schema.sessions)
      .where(eq(schema.sessions.id, id));
    if (!session) return c.json({ message: "Not found" }, 404);
    return c.json({ session }, 200);
  })
  .put("/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const id = parseInt(c.req.param("id"));
    const body = await c.req.json();
    const [session] = await db
      .update(schema.sessions)
      .set(body)
      .where(and(eq(schema.sessions.id, id), eq(schema.sessions.professionalId, user.id)))
      .returning();
    return c.json({ session }, 200);
  });
