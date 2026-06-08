import { Hono } from "hono";
import { requireAuth } from "../middleware/auth";

const ZAPI_INSTANCE = process.env.ZAPI_INSTANCE_ID;
const ZAPI_TOKEN = process.env.ZAPI_TOKEN;
const ZAPI_CLIENT_TOKEN = process.env.ZAPI_CLIENT_TOKEN; // opcional

function zapiEnabled() {
  return !!(ZAPI_INSTANCE && ZAPI_TOKEN);
}

/**
 * Format Brazilian phone to WhatsApp format: 5511999999999
 */
function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  // If already has country code 55
  if (digits.startsWith("55") && digits.length >= 12) return digits;
  // Add Brazil country code
  return "55" + digits;
}

/**
 * Send a WhatsApp message via Z-API
 * Returns { ok: true } or { ok: false, error: string }
 */
export async function sendWhatsApp(
  phone: string,
  message: string
): Promise<{ ok: boolean; error?: string }> {
  if (!zapiEnabled()) {
    console.warn("[WhatsApp] Z-API not configured — skipping send");
    return { ok: false, error: "Z-API not configured" };
  }

  const formattedPhone = formatPhone(phone);
  const url = `https://api.z-api.io/instances/${ZAPI_INSTANCE}/token/${ZAPI_TOKEN}/send-text`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(ZAPI_CLIENT_TOKEN ? { "Client-Token": ZAPI_CLIENT_TOKEN } : {}),
      },
      body: JSON.stringify({ phone: formattedPhone, message }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("[WhatsApp] Z-API error:", res.status, text);
      return { ok: false, error: `Z-API returned ${res.status}` };
    }

    const data = await res.json();
    console.log("[WhatsApp] Sent to", formattedPhone, data);
    return { ok: true };
  } catch (err: any) {
    console.error("[WhatsApp] Fetch error:", err.message);
    return { ok: false, error: err.message };
  }
}

export const whatsapp = new Hono()
  // Test endpoint — professionals only
  .post("/test", requireAuth, async (c) => {
    const { phone, message } = await c.req.json();
    if (!phone || !message) return c.json({ error: "phone and message required" }, 400);
    const result = await sendWhatsApp(phone, message);
    return c.json(result, result.ok ? 200 : 500);
  })
  .get("/status", requireAuth, async (c) => {
    return c.json({ configured: zapiEnabled() }, 200);
  });
