import { Hono } from 'hono';
import { cors } from "hono/cors";
import { auth } from "./auth";
import { authMiddleware } from "./middleware/auth";
import { patients } from "./routes/patients";
import { appointments } from "./routes/appointments";
import { sessionsRoute } from "./routes/sessions";
import { financeRoute as finance } from "./routes/finance";
import { dashboard } from "./routes/dashboard";
import { notifications } from "./routes/notifications";
import { portal } from "./routes/portal";
import { whatsapp } from "./routes/whatsapp";
import { leads } from "./routes/leads";

const corsMiddleware = cors({
  origin: (origin) => origin ?? "*",
  credentials: true,
  exposeHeaders: ["set-auth-token"],
});

// Public app — no session auth needed (patient portal uses its own token)
const publicApp = new Hono()
  .use(corsMiddleware)
  .on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw))
  .basePath("api")
  .route("/portal", portal)
  .use("/leads/*", authMiddleware)
  .route("/leads", leads);

// Protected app — requires session auth
const protectedApp = new Hono()
  .use(corsMiddleware)
  .basePath("api")
  .use("*", authMiddleware)
  .get('/ping', (c) => c.json({ message: `Pong! ${Date.now()}` }, 200))
  .get('/health', (c) => c.json({ status: 'ok' }, 200))
  .route("/patients", patients)
  .route("/appointments", appointments)
  .route("/sessions", sessionsRoute)
  .route("/finance", finance)
  .route("/dashboard", dashboard)
  .route("/notifications", notifications)
  .route("/whatsapp", whatsapp)
  .route("/leads", leads);

const app = new Hono()
  .route("/", publicApp)
  .route("/", protectedApp);

export type AppType = typeof app;
export default app;
