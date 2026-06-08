import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, and, desc, gte, lte, sql } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";

const INFINITYPAY_HANDLE = process.env.INFINITYPAY_HANDLE || "";
const PIX_KEY = process.env.PIX_KEY || "19996385942";

export const financeRoute = new Hono()

  // ── Criar pacote + parcelas ──────────────────────────────────
  .post("/packages", requireAuth, async (c) => {
    const user = c.get("user")!;
    const body = await c.req.json() as {
      patientId: number;
      planId?: number;
      description: string;
      totalAmount: number;
      totalInstallments: number;
      firstDueAt?: string; // ISO date
    };

    const [pkg] = await db.insert(schema.paymentPackages).values({
      patientId: body.patientId,
      professionalId: user.id,
      planId: body.planId ?? null,
      description: body.description,
      totalAmount: body.totalAmount,
      totalInstallments: body.totalInstallments,
    }).returning();

    // Gerar parcelas
    const installmentAmount = Math.round((body.totalAmount / body.totalInstallments) * 100) / 100;
    const firstDue = body.firstDueAt ? new Date(body.firstDueAt) : new Date();

    const installments = Array.from({ length: body.totalInstallments }, (_, i) => {
      const dueAt = new Date(firstDue);
      dueAt.setMonth(dueAt.getMonth() + i);
      return {
        packageId: pkg.id,
        patientId: body.patientId,
        professionalId: user.id,
        installmentNumber: i + 1,
        amount: installmentAmount,
        dueAt,
      };
    });

    const created = await db.insert(schema.paymentInstallments).values(installments).returning();

    return c.json({ package: pkg, installments: created }, 201);
  })

  // ── Listar pacotes de um paciente ────────────────────────────
  .get("/packages/patient/:patientId", requireAuth, async (c) => {
    const user = c.get("user")!;
    const patientId = parseInt(c.req.param("patientId"));

    const packages = await db.select().from(schema.paymentPackages)
      .where(and(
        eq(schema.paymentPackages.patientId, patientId),
        eq(schema.paymentPackages.professionalId, user.id),
      ))
      .orderBy(desc(schema.paymentPackages.createdAt));

    const installments = await db.select().from(schema.paymentInstallments)
      .where(and(
        eq(schema.paymentInstallments.patientId, patientId),
        eq(schema.paymentInstallments.professionalId, user.id),
      ))
      .orderBy(schema.paymentInstallments.installmentNumber);

    return c.json({ packages, installments });
  })

  // ── Dashboard financeiro (mês atual) ────────────────────────
  .get("/dashboard", requireAuth, async (c) => {
    const user = c.get("user")!;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const allInstallments = await db.select({
      id: schema.paymentInstallments.id,
      packageId: schema.paymentInstallments.packageId,
      patientId: schema.paymentInstallments.patientId,
      installmentNumber: schema.paymentInstallments.installmentNumber,
      amount: schema.paymentInstallments.amount,
      status: schema.paymentInstallments.status,
      paymentMethod: schema.paymentInstallments.paymentMethod,
      dueAt: schema.paymentInstallments.dueAt,
      paidAt: schema.paymentInstallments.paidAt,
    })
      .from(schema.paymentInstallments)
      .where(eq(schema.paymentInstallments.professionalId, user.id))
      .orderBy(desc(schema.paymentInstallments.dueAt));

    // Buscar nomes dos pacientes
    const patients = await db.select({ id: schema.patients.id, name: schema.patients.name, phone: schema.patients.phone })
      .from(schema.patients)
      .where(eq(schema.patients.professionalId, user.id));
    const patientMap = Object.fromEntries(patients.map(p => [p.id, p]));

    // Buscar descrição dos pacotes
    const packages = await db.select().from(schema.paymentPackages)
      .where(eq(schema.paymentPackages.professionalId, user.id));
    const pkgMap = Object.fromEntries(packages.map(p => [p.id, p]));

    const enriched = allInstallments.map(i => ({
      ...i,
      patientName: patientMap[i.patientId]?.name ?? "—",
      patientPhone: patientMap[i.patientId]?.phone ?? "",
      packageDescription: pkgMap[i.packageId]?.description ?? "—",
      totalInstallments: pkgMap[i.packageId]?.totalInstallments ?? 1,
    }));

    const paidThisMonth = enriched
      .filter(i => i.status === "paid" && i.paidAt && i.paidAt >= startOfMonth && i.paidAt <= endOfMonth)
      .reduce((s, i) => s + i.amount, 0);

    const pendingTotal = enriched
      .filter(i => i.status === "pending" || i.status === "overdue")
      .reduce((s, i) => s + i.amount, 0);

    const overdueCount = enriched.filter(i => {
      if (i.status !== "pending") return false;
      const due = i.dueAt ? new Date(i.dueAt) : null;
      return due && due < now;
    }).length;

    // Atualizar status overdue automaticamente
    for (const inst of enriched) {
      if (inst.status === "pending" && inst.dueAt && new Date(inst.dueAt) < now) {
        await db.update(schema.paymentInstallments)
          .set({ status: "overdue" })
          .where(eq(schema.paymentInstallments.id, inst.id));
        inst.status = "overdue";
      }
    }

    return c.json({
      paidThisMonth,
      pendingTotal,
      overdueCount,
      installments: enriched,
      pixKey: PIX_KEY,
    });
  })

  // ── Gerar link InfinityPay para uma parcela ──────────────────
  .post("/installments/:id/charge", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));

    const [inst] = await db.select().from(schema.paymentInstallments)
      .where(eq(schema.paymentInstallments.id, id));
    if (!inst) return c.json({ message: "Parcela não encontrada" }, 404);

    // Buscar dados do pacote e paciente
    const [pkg] = await db.select().from(schema.paymentPackages)
      .where(eq(schema.paymentPackages.id, inst.packageId));
    const [patient] = await db.select().from(schema.patients)
      .where(eq(schema.patients.id, inst.patientId));

    const description = `${pkg?.description ?? "Sessão"} — Parcela ${inst.installmentNumber}/${pkg?.totalInstallments ?? 1}`;

    // Chamar API InfinityPay
    let infinitypayLink = "";
    let infinitypaySlug = "";
    try {
      const res = await fetch("https://api.checkout.infinitepay.io/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handle: INFINITYPAY_HANDLE,
          order_nsu: `inst-${inst.id}`,
          itens: [{
            quantity: 1,
            price: Math.round(inst.amount * 100), // centavos
            description,
          }],
        }),
      });
      if (res.ok) {
        const data = await res.json() as any;
        infinitypayLink = data.url ?? data.link ?? "";
        infinitypaySlug = data.slug ?? "";
      }
    } catch (_) {}

    // Salvar link na parcela
    if (infinitypayLink) {
      await db.update(schema.paymentInstallments)
        .set({ infinitypayLink, infinitypaySlug })
        .where(eq(schema.paymentInstallments.id, id));
    }

    // Montar mensagem WhatsApp
    const firstName = patient?.name?.split(" ")[0] ?? "paciente";
    const valor = inst.amount.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    const parcelaStr = `Parcela ${inst.installmentNumber}/${pkg?.totalInstallments ?? 1}`;

    const whatsappMsg = encodeURIComponent(
      `Olá, ${firstName}! 😊\n\n` +
      `Segue a cobrança referente ao seu acompanhamento:\n\n` +
      `📋 *${pkg?.description ?? "Sessão"}*\n` +
      `💰 *${parcelaStr} — ${valor}*\n\n` +
      `Opções de pagamento:\n\n` +
      (infinitypayLink
        ? `💳 *Cartão de crédito/débito:*\n${infinitypayLink}\n\n`
        : "") +
      `🔑 *Pix:*\nChave: \`${PIX_KEY}\`\n\n` +
      `Qualquer dúvida, estou à disposição! 💙`
    );

    const whatsappUrl = patient?.phone
      ? `https://wa.me/55${patient.phone.replace(/\D/g, "")}?text=${whatsappMsg}`
      : null;

    return c.json({
      infinitypayLink,
      pixKey: PIX_KEY,
      whatsappUrl,
      message: whatsappMsg,
    });
  })

  // ── Marcar parcela como paga ─────────────────────────────────
  .patch("/installments/:id/paid", requireAuth, async (c) => {
    const id = parseInt(c.req.param("id"));
    const body = await c.req.json() as { paymentMethod?: string };

    const [inst] = await db.update(schema.paymentInstallments)
      .set({
        status: "paid",
        paymentMethod: body.paymentMethod ?? "pix",
        paidAt: new Date(),
      })
      .where(eq(schema.paymentInstallments.id, id))
      .returning();

    // Atualizar contador no pacote
    if (inst) {
      const allInst = await db.select().from(schema.paymentInstallments)
        .where(eq(schema.paymentInstallments.packageId, inst.packageId));
      const paidCount = allInst.filter(i => i.status === "paid").length;
      const allPaid = allInst.every(i => i.status === "paid");
      await db.update(schema.paymentPackages)
        .set({
          paidInstallments: paidCount,
          status: allPaid ? "completed" : "active",
        })
        .where(eq(schema.paymentPackages.id, inst.packageId));
    }

    return c.json({ installment: inst });
  })

  // ── Apagar uma parcela ───────────────────────────────────────
  .delete("/installments/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const id = parseInt(c.req.param("id"));

    const [inst] = await db.select().from(schema.paymentInstallments)
      .where(and(
        eq(schema.paymentInstallments.id, id),
        eq(schema.paymentInstallments.professionalId, user.id),
      ));
    if (!inst) return c.json({ message: "Parcela não encontrada" }, 404);

    await db.delete(schema.paymentInstallments)
      .where(eq(schema.paymentInstallments.id, id));

    // Reajustar contador do pacote
    const remaining = await db.select().from(schema.paymentInstallments)
      .where(eq(schema.paymentInstallments.packageId, inst.packageId));

    const paidCount = remaining.filter(i => i.status === "paid").length;
    const allPaid = remaining.length > 0 && remaining.every(i => i.status === "paid");

    await db.update(schema.paymentPackages)
      .set({
        totalInstallments: remaining.length,
        paidInstallments: paidCount,
        status: remaining.length === 0 ? "cancelled" : allPaid ? "completed" : "active",
      })
      .where(eq(schema.paymentPackages.id, inst.packageId));

    return c.json({ ok: true });
  })

  // ── Apagar pacote inteiro (+ todas as parcelas) ──────────────
  .delete("/packages/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const id = parseInt(c.req.param("id"));

    const [pkg] = await db.select().from(schema.paymentPackages)
      .where(and(
        eq(schema.paymentPackages.id, id),
        eq(schema.paymentPackages.professionalId, user.id),
      ));
    if (!pkg) return c.json({ message: "Pacote não encontrado" }, 404);

    await db.delete(schema.paymentInstallments)
      .where(eq(schema.paymentInstallments.packageId, id));

    await db.delete(schema.paymentPackages)
      .where(eq(schema.paymentPackages.id, id));

    return c.json({ ok: true });
  })

  // ── Extrato mensal ───────────────────────────────────────────
  .get("/extract/:year/:month", requireAuth, async (c) => {
    const user = c.get("user")!;
    const year = parseInt(c.req.param("year"));
    const month = parseInt(c.req.param("month")); // 1-12
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59);

    const installments = await db.select().from(schema.paymentInstallments)
      .where(and(
        eq(schema.paymentInstallments.professionalId, user.id),
        gte(schema.paymentInstallments.dueAt, start),
        lte(schema.paymentInstallments.dueAt, end),
      ))
      .orderBy(schema.paymentInstallments.dueAt);

    const patients = await db.select({ id: schema.patients.id, name: schema.patients.name })
      .from(schema.patients).where(eq(schema.patients.professionalId, user.id));
    const patientMap = Object.fromEntries(patients.map(p => [p.id, p.name]));

    const packages = await db.select().from(schema.paymentPackages)
      .where(eq(schema.paymentPackages.professionalId, user.id));
    const pkgMap = Object.fromEntries(packages.map(p => [p.id, p]));

    const enriched = installments.map(i => ({
      ...i,
      patientName: patientMap[i.patientId] ?? "—",
      packageDescription: pkgMap[i.packageId]?.description ?? "—",
      totalInstallments: pkgMap[i.packageId]?.totalInstallments ?? 1,
    }));

    const totalPaid = enriched.filter(i => i.status === "paid").reduce((s, i) => s + i.amount, 0);
    const totalPending = enriched.filter(i => i.status === "pending" || i.status === "overdue").reduce((s, i) => s + i.amount, 0);

    return c.json({ installments: enriched, totalPaid, totalPending });
  });
