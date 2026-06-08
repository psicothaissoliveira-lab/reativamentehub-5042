import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";
import { gateway } from "../agent/gateway";
import { generateText } from "ai";
import { sendWhatsApp } from "./whatsapp";

const PROTOCOLS = `
PROTOCOLO ESSENCIAL: 6 sessões, R$ 720 (R$120/sessão)
- Indicado para: casos leves, sintomas iniciais, dificuldades mais específicas
- Trabalha: organização mental, foco leve, memória funcional, clareza mental
- Inclui: avaliação funcional, plano individual, sessões estruturadas, atividades personalizadas, tarefas para casa, acompanhamento da evolução

PROTOCOLO AVANÇADO: 8 sessões, R$ 960 (R$120/sessão)
- Indicado para: ansiedade mental, burnout leve/moderado, foco muito prejudicado, sobrecarga
- Trabalha: regulação emocional, foco e atenção avançados, organização executiva, redução de sobrecarga
- Inclui: tudo do Essencial + estratégias de regulação neuroemocional + suporte adaptativo

PROTOCOLO INTENSIVO: 10 sessões, R$ 1.400 (R$140/sessão)
- Indicado para: casos moderados/graves, histórico longo, impacto alto em múltiplas áreas da vida
- Trabalha: reestruturação neurocognitiva completa, regulação emocional profunda, reorganização de vida
- Inclui: tudo do Avançado + plano terapêutico expandido + monitoramento contínuo de evolução
`;

async function analyzeLeadWithAI(formData: Record<string, any>) {
  const prompt = `Você é a Dra. Thaís Oliveira, neuropsicóloga especialista em reorganização neurocognitiva e regulação neuroemocional.

Com base nas respostas do formulário de avaliação inicial do paciente abaixo, você deve:
1. Identificar o protocolo mais indicado (Essencial, Avançado ou Intensivo)
2. Gerar um resumo clínico personalizado
3. Criar uma mensagem de WhatsApp calorosa e profissional para enviar ao paciente com o protocolo sugerido

PROTOCOLOS DISPONÍVEIS:
${PROTOCOLS}

RESPOSTAS DO FORMULÁRIO:
${JSON.stringify(formData, null, 2)}

Responda APENAS em JSON válido com esta estrutura exata:
{
  "suggestedProtocol": "essencial" | "avancado" | "intensivo",
  "protocolSessions": número (6, 8 ou 10),
  "protocolValue": "valor fixo: R$ 720, R$ 960 ou R$ 1.400",
  "aiSummary": "resumo clínico em 3-4 linhas para a profissional revisar, mencionando os principais pontos identificados",
  "whatsappMessage": "mensagem completa em PT-BR para enviar ao paciente via WhatsApp, com saudação pelo nome, resumo do que foi identificado, protocolo sugerido, número de sessões e valor. Tom acolhedor e profissional. Incluir que ela entrará em contato para agendar."
}`;

  const { text } = await generateText({
    model: gateway("anthropic/claude-sonnet-4-5"),
    prompt,
    maxTokens: 1000,
  });

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("IA não retornou JSON válido");
  return JSON.parse(jsonMatch[0]);
}

export const leads = new Hono()
  // Webhook público — recebe dados do Google Forms via Apps Script
  .post("/webhook", async (c) => {
    const secret = c.req.query("secret");
    if (secret !== process.env.LEADS_WEBHOOK_SECRET) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const body = await c.req.json();
    const professionalId = process.env.LEADS_PROFESSIONAL_ID ?? "";

    if (!professionalId) {
      return c.json({ error: "LEADS_PROFESSIONAL_ID not configured" }, 500);
    }

    // Extrai campos principais
    const name = body["Nome completo"] ?? body.name ?? "Paciente";
    const phone = body["Telefone/WhatsApp"] ?? body.phone ?? "";
    const email = body["Email"] ?? body.email ?? "";
    const age = body["Idade"] ?? body.age ?? "";
    const occupation = body["Profissão"] ?? body.occupation ?? "";
    const city = body["Cidade/Estado"] ?? body.city ?? "";

    // Salva o lead primeiro com status "new"
    const [lead] = await db.insert(schema.leads).values({
      professionalId,
      name,
      phone,
      email,
      age,
      occupation,
      city,
      formData: JSON.stringify(body),
      status: "new",
    }).returning();

    // Analisa com IA em background (não bloqueia o webhook)
    analyzeLeadWithAI(body).then(async (ai) => {
      await db.update(schema.leads)
        .set({
          suggestedProtocol: ai.suggestedProtocol,
          protocolSessions: ai.protocolSessions,
          protocolValue: ai.protocolValue,
          aiSummary: ai.aiSummary,
          whatsappMessage: ai.whatsappMessage,
        })
        .where(eq(schema.leads.id, lead.id));
    }).catch((err) => {
      console.error("[Leads] AI analysis failed:", err.message);
    });

    return c.json({ ok: true, leadId: lead.id }, 201);
  })

  // Listar leads (profissional)
  .get("/", requireAuth, async (c) => {
    const user = c.get("user")!;
    const all = await db.select().from(schema.leads)
      .where(eq(schema.leads.professionalId, user.id))
      .orderBy(desc(schema.leads.createdAt));
    return c.json({ leads: all });
  })

  // Ver lead específico
  .get("/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const id = parseInt(c.req.param("id"));
    const [lead] = await db.select().from(schema.leads)
      .where(eq(schema.leads.id, id));
    if (!lead || lead.professionalId !== user.id) return c.json({ error: "Not found" }, 404);
    return c.json({ lead });
  })

  // Atualizar mensagem/protocolo antes de enviar
  .patch("/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const id = parseInt(c.req.param("id"));
    const body = await c.req.json();
    const [lead] = await db.update(schema.leads)
      .set(body)
      .where(eq(schema.leads.id, id))
      .returning();
    return c.json({ lead });
  })

  // Enviar WhatsApp para o lead
  .post("/:id/send", requireAuth, async (c) => {
    const user = c.get("user")!;
    const id = parseInt(c.req.param("id"));
    const [lead] = await db.select().from(schema.leads).where(eq(schema.leads.id, id));
    if (!lead || lead.professionalId !== user.id) return c.json({ error: "Not found" }, 404);
    if (!lead.phone) return c.json({ error: "Lead sem telefone" }, 400);
    if (!lead.whatsappMessage) return c.json({ error: "Mensagem não gerada ainda" }, 400);

    const result = await sendWhatsApp(lead.phone, lead.whatsappMessage);
    if (!result.ok) return c.json({ error: result.error }, 500);

    await db.update(schema.leads)
      .set({ status: "sent", sentAt: new Date() })
      .where(eq(schema.leads.id, id));

    return c.json({ ok: true });
  })

  // Converter lead em paciente
  .post("/:id/convert", requireAuth, async (c) => {
    const user = c.get("user")!;
    const id = parseInt(c.req.param("id"));
    const [lead] = await db.select().from(schema.leads).where(eq(schema.leads.id, id));
    if (!lead || lead.professionalId !== user.id) return c.json({ error: "Not found" }, 404);
    if (lead.convertedPatientId) return c.json({ error: "Lead já convertido", patientId: lead.convertedPatientId }, 400);

    const portalToken = crypto.randomUUID();
    const [patient] = await db.insert(schema.patients).values({
      professionalId: user.id,
      name: lead.name,
      email: lead.email ?? "",
      phone: lead.phone ?? "",
      occupation: lead.occupation ?? "",
      notes: lead.aiSummary ?? "",
      portalToken,
      status: "active",
    }).returning();

    await db.update(schema.leads)
      .set({ convertedPatientId: patient.id, status: "converted" })
      .where(eq(schema.leads.id, id));

    return c.json({ ok: true, patientId: patient.id }, 201);
  })

  // Registrar lead manualmente (para testes)
  .post("/manual", requireAuth, async (c) => {
    const user = c.get("user")!;
    const body = await c.req.json();
    const [lead] = await db.insert(schema.leads).values({
      professionalId: user.id,
      name: body.name,
      phone: body.phone,
      email: body.email ?? "",
      age: body.age ?? "",
      occupation: body.occupation ?? "",
      city: body.city ?? "",
      formData: JSON.stringify(body.formData ?? body),
      status: "new",
    }).returning();

    // Analisa com IA
    try {
      const ai = await analyzeLeadWithAI(body.formData ?? body);
      await db.update(schema.leads).set({
        suggestedProtocol: ai.suggestedProtocol,
        protocolSessions: ai.protocolSessions,
        protocolValue: ai.protocolValue,
        aiSummary: ai.aiSummary,
        whatsappMessage: ai.whatsappMessage,
      }).where(eq(schema.leads.id, lead.id));
      const [updated] = await db.select().from(schema.leads).where(eq(schema.leads.id, lead.id));
      return c.json({ lead: updated }, 201);
    } catch (err: any) {
      return c.json({ lead, aiError: err.message }, 201);
    }
  });
