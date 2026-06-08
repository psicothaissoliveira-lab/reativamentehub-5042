import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";
import { generateText } from "ai";
import { gateway } from "../agent/gateway";

export const patients = new Hono()
  .get("/", requireAuth, async (c) => {
    const user = c.get("user")!;
    const all = await db
      .select()
      .from(schema.patients)
      .where(eq(schema.patients.professionalId, user.id))
      .orderBy(desc(schema.patients.createdAt));
    return c.json({ patients: all }, 200);
  })
  .post("/", requireAuth, async (c) => {
    const user = c.get("user")!;
    const body = await c.req.json();
    const portalToken = crypto.randomUUID();
    const [patient] = await db
      .insert(schema.patients)
      .values({ ...body, professionalId: user.id, portalToken })
      .returning();
    return c.json({ patient }, 201);
  })
  .get("/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const id = parseInt(c.req.param("id"));
    const [patient] = await db
      .select()
      .from(schema.patients)
      .where(and(eq(schema.patients.id, id), eq(schema.patients.professionalId, user.id)));
    if (!patient) return c.json({ message: "Not found" }, 404);
    return c.json({ patient }, 200);
  })
  .put("/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const id = parseInt(c.req.param("id"));
    const body = await c.req.json();
    const [patient] = await db
      .update(schema.patients)
      .set({ ...body, updatedAt: new Date() })
      .where(and(eq(schema.patients.id, id), eq(schema.patients.professionalId, user.id)))
      .returning();
    return c.json({ patient }, 200);
  })
  .delete("/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const id = parseInt(c.req.param("id"));
    await db
      .delete(schema.patients)
      .where(and(eq(schema.patients.id, id), eq(schema.patients.professionalId, user.id)));
    return c.json({ ok: true }, 200);
  })
  // ===== ASSESSMENT =====
  .post("/:id/assessment", requireAuth, async (c) => {
    const user = c.get("user")!;
    const patientId = parseInt(c.req.param("id"));
    const body = await c.req.json();
    const [assessment] = await db
      .insert(schema.assessments)
      .values({ ...body, patientId, professionalId: user.id })
      .returning();
    return c.json({ assessment }, 201);
  })
  .get("/:id/assessments", requireAuth, async (c) => {
    const patientId = parseInt(c.req.param("id"));
    const all = await db
      .select()
      .from(schema.assessments)
      .where(eq(schema.assessments.patientId, patientId))
      .orderBy(desc(schema.assessments.submittedAt));
    return c.json({ assessments: all }, 200);
  })
  // ===== AI ANALYZE =====
  .post("/:id/analyze", requireAuth, async (c) => {
    const user = c.get("user")!;
    const patientId = parseInt(c.req.param("id"));
    const { assessmentId, model } = await c.req.json();
    const [assessment] = await db
      .select()
      .from(schema.assessments)
      .where(eq(schema.assessments.id, assessmentId));
    if (!assessment) return c.json({ message: "Assessment not found" }, 404);

    const selectedModel = model === "claude"
      ? "anthropic/claude-sonnet-4-5"
      : "anthropic/claude-sonnet-4-5";

    const prompt = `Você é um neuropsicólogo clínico especialista em reorganização neurocognitiva e regulação neuroemocional.

Analise o seguinte caso clínico e retorne um JSON estruturado:

DADOS DO PACIENTE:
- Queixas principais: ${assessment.mainComplaints}
- Duração dos sintomas: ${assessment.symptomDuration ?? "Não informado"}
- Gatilhos: ${assessment.symptomTriggers ?? "Não informado"}
- Intensidade geral: ${assessment.intensityScore}/10
- Energia mental: ${assessment.energyScore}/10
- Ansiedade: ${assessment.anxietyScore}/10
- Foco: ${assessment.focusScore}/10
- Memória: ${assessment.memoryScore}/10
- Dor: ${assessment.painScore}/10
- Impacto funcional: ${assessment.functionalImpact}/10
- Qualidade do sono: ${assessment.sleepQuality}/10
- Contexto de vida: ${assessment.lifeContext ?? "Não informado"}
- Metas: ${assessment.goals ?? "Não informado"}
- Terapia anterior: ${assessment.previousTherapy ?? "Não informado"}
- Duração da terapia anterior: ${(assessment as any).previousTherapyDuration ?? "Não informado"}
- Relato da terapia anterior: ${(assessment as any).previousTherapyReport ?? "Não informado"}
- Especialistas consultados: ${(() => {
    try {
      const specs = JSON.parse((assessment as any).specialists ?? "[]");
      if (!specs.length) return "Nenhum especialista informado";
      return specs.map((s: any, i: number) =>
        `\n  [Especialista ${i + 1}] ${s.specialty || "Especialidade não informada"} | Diagnóstico: ${s.diagnosis || "Não informado"} | Relato: ${s.report || "Não informado"}`
      ).join("");
    } catch { return "Não informado"; }
  })()}
- Medicamentos: ${assessment.medications ?? "Não informado"}

Retorne SOMENTE JSON válido neste formato:
{
  "mechanisms": [
    {
      "name": "nome do mecanismo",
      "type": "desorganizacao_cognitiva|deficit_atencao|interferencia_emocional|sobrecarga_executiva|fadiga_neural|hipervigilancia_corporal",
      "intensity": 0-10,
      "description": "breve descrição clínica"
    }
  ],
  "overallIntensity": 0-10,
  "recommendedSessions": 6 ou 8 ou 10 (APENAS esses três valores são permitidos — escolha o mais adequado ao caso),
  "clinicalJustification": "justificativa clínica detalhada",
  "riskFactors": ["fator1", "fator2"],
  "strengths": ["força1", "força2"],
  "therapeuticApproach": "abordagem terapêutica recomendada"
}`;

    const { text: rawResponse } = await generateText({
      model: gateway(selectedModel),
      prompt,
    });

    let parsed;
    try {
      const jsonMatch = rawResponse.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawResponse);
    } catch {
      return c.json({ message: "Failed to parse AI response", raw: rawResponse }, 500);
    }

    const [analysis] = await db
      .insert(schema.aiAnalyses)
      .values({
        assessmentId,
        patientId,
        mechanisms: JSON.stringify(parsed.mechanisms),
        overallIntensity: parsed.overallIntensity,
        recommendedSessions: [6, 8, 10].includes(parsed.recommendedSessions) ? parsed.recommendedSessions : parsed.recommendedSessions <= 6 ? 6 : parsed.recommendedSessions <= 8 ? 8 : 10,
        clinicalJustification: parsed.clinicalJustification,
        riskFactors: JSON.stringify(parsed.riskFactors),
        strengths: JSON.stringify(parsed.strengths),
        therapeuticApproach: parsed.therapeuticApproach,
        modelUsed: selectedModel,
        rawResponse,
      })
      .returning();

    return c.json({ analysis: { ...analysis, parsed } }, 201);
  })
  // ===== GENERATE PLAN =====
  .post("/:id/generate-plan", requireAuth, async (c) => {
    const user = c.get("user")!;
    const patientId = parseInt(c.req.param("id"));
    const { aiAnalysisId, model } = await c.req.json();

    const [analysis] = await db
      .select()
      .from(schema.aiAnalyses)
      .where(eq(schema.aiAnalyses.id, aiAnalysisId));
    if (!analysis) return c.json({ message: "Analysis not found" }, 404);

    const [patient] = await db
      .select()
      .from(schema.patients)
      .where(eq(schema.patients.id, patientId));

    const mechanisms = JSON.parse(analysis.mechanisms);
    const selectedModel = model === "claude"
      ? "anthropic/claude-sonnet-4-5"
      : "anthropic/claude-sonnet-4-5";

    const planPrompt = `Você é um neuropsicólogo clínico especialista no Método ReativaMente de reorganização neurocognitiva.

CONTEXTO IMPORTANTE — ATENDIMENTO 100% ONLINE:
Todos os atendimentos são realizados por videochamada. Isso significa:
- NUNCA sugira atividades que exijam materiais físicos (folha, caneta, cartões impressos, etc.)
- Quando a atividade envolver escrita, desenho ou mapeamento visual, adapte para ferramentas digitais:
  * Quadro online colaborativo (ex: Excalidraw, Miro, Google Jamboard) — compartilhado na tela
  * Google Docs / Notion compartilhado ao vivo
  * O próprio chat da videochamada para listas rápidas
- Quando a atividade for corporal/respiratória, instrua via câmera com o terapeuta guiando em tempo real
- O campo "howTo" deve sempre indicar como conduzir remotamente via tela compartilhada ou câmera
- Exercícios para casa (homework) também devem ser digitais ou não precisar de impressão

ANÁLISE DO CASO:
- Paciente: ${patient?.name}
- Mecanismos identificados: ${mechanisms.map((m: { name: string; intensity: number }) => `${m.name} (intensidade: ${m.intensity}/10)`).join(", ")}
- Intensidade geral: ${analysis.overallIntensity}/10
- Sessões recomendadas: ${analysis.recommendedSessions}
- Abordagem: ${analysis.therapeuticApproach}
- Justificativa: ${analysis.clinicalJustification}

Crie um plano terapêutico completo com ${analysis.recommendedSessions} sessões. Retorne SOMENTE JSON válido:
{
  "title": "título do plano",
  "objectives": "objetivos gerais do tratamento",
  "clinicalApproach": "abordagem clínica detalhada",
  "sessions": [
    {
      "sessionNumber": 1,
      "title": "título da sessão",
      "objectives": "objetivos específicos",
      "activities": [
        {
          "name": "nome da atividade",
          "description": "descrição detalhada",
          "duration": "tempo estimado",
          "howTo": "como conduzir online (via câmera, tela compartilhada, quadro digital etc.)"
        }
      ],
      "therapeuticPhrases": ["frase terapêutica 1", "frase terapêutica 2"],
      "homework": [
        {
          "title": "tarefa",
          "description": "descrição — deve ser realizável digitalmente ou sem materiais especiais",
          "frequency": "frequência"
        }
      ],
      "progressMarkers": "como avaliar progresso nesta sessão",
      "adaptations": "adaptações para diferentes contextos online (conexão lenta, câmera desligada etc.)",
      "mechanismsFocus": ["mecanismo1", "mecanismo2"]
    }
  ]
}`;

    const { text: rawPlan } = await generateText({
      model: gateway(selectedModel),
      prompt: planPrompt,
      maxTokens: 8000,
    });

    let parsedPlan;
    try {
      const jsonMatch = rawPlan.match(/\{[\s\S]*\}/);
      parsedPlan = JSON.parse(jsonMatch ? jsonMatch[0] : rawPlan);
    } catch {
      return c.json({ message: "Failed to parse plan", raw: rawPlan }, 500);
    }

    const [plan] = await db
      .insert(schema.treatmentPlans)
      .values({
        patientId,
        professionalId: user.id,
        aiAnalysisId,
        title: parsedPlan.title,
        totalSessions: analysis.recommendedSessions,
        objectives: parsedPlan.objectives,
        clinicalApproach: parsedPlan.clinicalApproach,
      })
      .returning();

    // Inserir sessões
    const sessionInserts = parsedPlan.sessions.map((s: {
      sessionNumber: number;
      title: string;
      objectives: string;
      activities: unknown;
      therapeuticPhrases: unknown;
      homework: unknown;
      progressMarkers: string;
      adaptations: string;
      mechanismsFocus: unknown;
    }) => ({
      planId: plan.id,
      patientId,
      professionalId: user.id,
      sessionNumber: s.sessionNumber,
      title: s.title,
      objectives: s.objectives,
      activities: JSON.stringify(s.activities),
      therapeuticPhrases: JSON.stringify(s.therapeuticPhrases),
      homework: JSON.stringify(s.homework),
      progressMarkers: s.progressMarkers,
      adaptations: s.adaptations,
      mechanismsFocus: JSON.stringify(s.mechanismsFocus),
    }));

    await db.insert(schema.sessions).values(sessionInserts);

    const allSessions = await db
      .select()
      .from(schema.sessions)
      .where(eq(schema.sessions.planId, plan.id))
      .orderBy(schema.sessions.sessionNumber);

    // ── Sincronizar lead vinculado com o protocolo definitivo ──
    const totalSessions = analysis.recommendedSessions;
    const protocolMap: Record<number, { name: string; value: string }> = {
      6:  { name: "essencial",  value: "R$ 720" },
      8:  { name: "avancado",   value: "R$ 960" },
      10: { name: "intensivo",  value: "R$ 1.400" },
    };
    const proto = protocolMap[totalSessions] ?? protocolMap[6];

    const [linkedLead] = await db
      .select()
      .from(schema.leads)
      .where(eq(schema.leads.convertedPatientId, patientId));

    if (linkedLead) {
      // Gerar nova mensagem WhatsApp com o protocolo definitivo
      const wppMsg = `Olá, ${patient?.name?.split(" ")[0]}! 😊\n\nApós sua avaliação clínica completa, identifiquei o protocolo mais adequado para você:\n\n✅ *Protocolo ${proto.name.charAt(0).toUpperCase() + proto.name.slice(1)}* — ${totalSessions} sessões por ${proto.value}\n\n${parsedPlan.objectives}\n\nEntrarei em contato em breve para agendarmos o início do seu acompanhamento. Qualquer dúvida, estou à disposição! 💙`;

      await db.update(schema.leads)
        .set({
          suggestedProtocol: proto.name,
          protocolSessions: totalSessions,
          protocolValue: proto.value,
          aiSummary: analysis.clinicalJustification,
          whatsappMessage: wppMsg,
          status: "converted",
        })
        .where(eq(schema.leads.id, linkedLead.id));
    }

    return c.json({ plan, sessions: allSessions, parsedPlan }, 201);
  })
  // ===== GET PLAN =====
  .get("/:id/plan", requireAuth, async (c) => {
    const user = c.get("user")!;
    const patientId = parseInt(c.req.param("id"));
    const [plan] = await db
      .select()
      .from(schema.treatmentPlans)
      .where(and(eq(schema.treatmentPlans.patientId, patientId), eq(schema.treatmentPlans.professionalId, user.id)))
      .orderBy(desc(schema.treatmentPlans.createdAt));
    if (!plan) return c.json({ plan: null }, 200);
    const planSessions = await db
      .select()
      .from(schema.sessions)
      .where(eq(schema.sessions.planId, plan.id))
      .orderBy(schema.sessions.sessionNumber);
    return c.json({ plan, sessions: planSessions }, 200);
  })
  // ===== RECORDS =====
  .get("/:id/records", requireAuth, async (c) => {
    const patientId = parseInt(c.req.param("id"));
    const all = await db
      .select()
      .from(schema.records)
      .where(eq(schema.records.patientId, patientId))
      .orderBy(desc(schema.records.createdAt));
    return c.json({ records: all }, 200);
  })
  .post("/:id/records", requireAuth, async (c) => {
    const user = c.get("user")!;
    const patientId = parseInt(c.req.param("id"));
    const body = await c.req.json();
    const [record] = await db
      .insert(schema.records)
      .values({ ...body, patientId, professionalId: user.id })
      .returning();
    return c.json({ record }, 201);
  })
  // ===== EXERCISES =====
  .get("/:id/exercises", requireAuth, async (c) => {
    const patientId = parseInt(c.req.param("id"));
    const all = await db
      .select()
      .from(schema.exercises)
      .where(eq(schema.exercises.patientId, patientId))
      .orderBy(desc(schema.exercises.createdAt));
    return c.json({ exercises: all }, 200);
  })
  .post("/:id/exercises/generate", requireAuth, async (c) => {
    const user = c.get("user")!;
    const patientId = parseInt(c.req.param("id"));
    const { mechanisms, sessionId, model } = await c.req.json();

    const selectedModel = model === "claude"
      ? "anthropic/claude-sonnet-4-5"
      : "anthropic/claude-sonnet-4-5";

    const { text: rawExercises } = await generateText({
      model: gateway(selectedModel),
      prompt: `Crie 6 exercícios terapêuticos personalizados para os seguintes mecanismos cognitivos: ${mechanisms.join(", ")}.

CONTEXTO IMPORTANTE — ATENDIMENTO 100% ONLINE:
- Todos os exercícios devem ser realizáveis por videochamada ou de forma autônoma pelo paciente em casa
- NUNCA exija materiais físicos especiais (folhas impressas, cartões, materiais para recorte etc.)
- Para exercícios que envolvam escrita ou visualização, use ferramentas digitais:
  * Quadro online (Excalidraw, Miro) compartilhado na tela durante a sessão
  * Notas no celular, Google Docs ou Notion para tarefas em casa
- Para exercícios corporais/respiratórios, instrua via câmera
- O campo "materials" deve listar apenas recursos digitais ou itens do cotidiano (celular, fone de ouvido, app de meditação etc.)
- As instruções devem incluir como o terapeuta guia remotamente

Retorne SOMENTE JSON válido:
{
  "exercises": [
    {
      "type": "cognitive|emotional|practical|breathing|body",
      "title": "nome do exercício",
      "description": "descrição breve",
      "instructions": "instruções passo a passo — adaptadas para online",
      "duration": "tempo estimado",
      "frequency": "frequência recomendada",
      "materials": "apenas recursos digitais ou itens do cotidiano",
      "mechanismTarget": "mecanismo alvo"
    }
  ]
}`,
    });

    let parsed;
    try {
      const jsonMatch = rawExercises.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawExercises);
    } catch {
      return c.json({ message: "Failed to parse exercises" }, 500);
    }

    const inserts = parsed.exercises.map((e: {
      type: string;
      title: string;
      description: string;
      instructions: string;
      duration: string;
      frequency: string;
      materials: string;
      mechanismTarget: string;
    }) => ({
      patientId,
      sessionId: sessionId ?? null,
      professionalId: user.id,
      type: e.type,
      title: e.title,
      description: e.description,
      instructions: e.instructions,
      duration: e.duration,
      frequency: e.frequency,
      materials: e.materials,
      mechanismTarget: e.mechanismTarget,
    }));

    const created = await db.insert(schema.exercises).values(inserts).returning();
    return c.json({ exercises: created }, 201);
  });
