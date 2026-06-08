import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";

export const notifications = new Hono()
  .get("/", requireAuth, async (c) => {
    const user = c.get("user")!;
    const all = await db
      .select()
      .from(schema.notifications)
      .where(eq(schema.notifications.userId, user.id))
      .orderBy(desc(schema.notifications.createdAt))
      .limit(20);
    return c.json({ notifications: all }, 200);
  })
  .put("/:id/read", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    await db.update(schema.notifications).set({ read: true }).where(eq(schema.notifications.id, id));
    return c.json({ ok: true }, 200);
  })
  .put("/read-all", requireAuth, async (c) => {
    const user = c.get("user")!;
    await db.update(schema.notifications).set({ read: true }).where(eq(schema.notifications.userId, user.id));
    return c.json({ ok: true }, 200);
  });
