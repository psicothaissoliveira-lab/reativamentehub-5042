import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

// ===== AUTH (Better Auth managed) =====
export * from "./auth-schema";

// ===== PROFESSIONALS (extensão do user) =====
export const professionals = sqliteTable("professionals", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull().unique(),
  crp: text("crp"),
  specialty: text("specialty").default("Neuropsicologia"),
  phone: text("phone"),
  bio: text("bio"),
  plan: text("plan").notNull().default("starter"), // starter | pro | clinic
  planStatus: text("plan_status").notNull().default("active"),
  nextBilling: integer("next_billing", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// ===== PATIENTS =====
export const patients = sqliteTable("patients", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  professionalId: text("professional_id").notNull(),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  birthDate: text("birth_date"),
  gender: text("gender"),
  occupation: text("occupation"),
  emergencyContact: text("emergency_contact"),
  notes: text("notes"),
  status: text("status").notNull().default("active"), // active | inactive | discharged
  portalToken: text("portal_token"), // token para acesso do paciente
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// ===== ASSESSMENTS (Formulário Clínico) =====
export const assessments = sqliteTable("assessments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  patientId: integer("patient_id").notNull(),
  professionalId: text("professional_id").notNull(),
  // Sintomas e queixas
  mainComplaints: text("main_complaints").notNull(),
  symptomDuration: text("symptom_duration"),
  symptomTriggers: text("symptom_triggers"),
  // Escalas (0-10)
  intensityScore: integer("intensity_score").notNull().default(5),
  energyScore: integer("energy_score").notNull().default(5),
  anxietyScore: integer("anxiety_score").notNull().default(5),
  focusScore: integer("focus_score").notNull().default(5),
  memoryScore: integer("memory_score").notNull().default(5),
  painScore: integer("pain_score").notNull().default(0),
  functionalImpact: integer("functional_impact").notNull().default(5),
  sleepQuality: integer("sleep_quality").notNull().default(5),
  // Contexto
  previousTherapy: text("previous_therapy"),
  medications: text("medications"),
  lifeContext: text("life_context"),
  goals: text("goals"),
  specialists: text("specialists"), // JSON array: [{specialty, diagnosis, report}]
  submittedAt: integer("submitted_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// ===== AI ANALYSES =====
export const aiAnalyses = sqliteTable("ai_analyses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  assessmentId: integer("assessment_id").notNull(),
  patientId: integer("patient_id").notNull(),
  // Mecanismos identificados (JSON array)
  mechanisms: text("mechanisms").notNull().default("[]"),
  overallIntensity: integer("overall_intensity").notNull().default(5),
  recommendedSessions: integer("recommended_sessions").notNull().default(12),
  clinicalJustification: text("clinical_justification").notNull(),
  riskFactors: text("risk_factors").default("[]"),
  strengths: text("strengths").default("[]"),
  therapeuticApproach: text("therapeutic_approach"),
  modelUsed: text("model_used").notNull().default("openai/gpt-5.4"),
  rawResponse: text("raw_response"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// ===== TREATMENT PLANS =====
export const treatmentPlans = sqliteTable("treatment_plans", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  patientId: integer("patient_id").notNull(),
  professionalId: text("professional_id").notNull(),
  aiAnalysisId: integer("ai_analysis_id").notNull(),
  title: text("title").notNull(),
  totalSessions: integer("total_sessions").notNull(),
  objectives: text("objectives").notNull(),
  clinicalApproach: text("clinical_approach"),
  status: text("status").notNull().default("active"), // active | completed | paused
  currentSession: integer("current_session").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// ===== SESSIONS =====
export const sessions = sqliteTable("sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  planId: integer("plan_id").notNull(),
  patientId: integer("patient_id").notNull(),
  professionalId: text("professional_id").notNull(),
  sessionNumber: integer("session_number").notNull(),
  title: text("title").notNull(),
  objectives: text("objectives").notNull(),
  activities: text("activities").notNull(), // JSON
  therapeuticPhrases: text("therapeutic_phrases"), // JSON
  homework: text("homework"), // JSON
  adaptations: text("adaptations"),
  progressMarkers: text("progress_markers"),
  mechanismsFocus: text("mechanisms_focus").default("[]"), // JSON
  status: text("status").notNull().default("pending"), // pending | scheduled | completed | cancelled
  scheduledAt: integer("scheduled_at", { mode: "timestamp" }),
  completedAt: integer("completed_at", { mode: "timestamp" }),
  notes: text("notes"),
  evolutionScore: integer("evolution_score"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// ===== RECORDS (Prontuário / Evolução) =====
export const records = sqliteTable("records", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  patientId: integer("patient_id").notNull(),
  sessionId: integer("session_id"),
  professionalId: text("professional_id").notNull(),
  type: text("type").notNull().default("session"), // session | evaluation | observation | scale
  title: text("title").notNull(),
  content: text("content").notNull(),
  scalesJson: text("scales_json"),
  evolutionScore: integer("evolution_score"),
  attachments: text("attachments").default("[]"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// ===== EXERCISES =====
export const exercises = sqliteTable("exercises", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  patientId: integer("patient_id").notNull(),
  sessionId: integer("session_id"),
  professionalId: text("professional_id").notNull(),
  type: text("type").notNull(), // cognitive | emotional | practical | breathing | body
  title: text("title").notNull(),
  description: text("description").notNull(),
  instructions: text("instructions").notNull(),
  duration: text("duration"),
  frequency: text("frequency"),
  materials: text("materials"),
  mechanismTarget: text("mechanism_target"),
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  completedAt: integer("completed_at", { mode: "timestamp" }),
  patientFeedback: text("patient_feedback"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// ===== APPOINTMENTS (Agenda) =====
export const appointments = sqliteTable("appointments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  patientId: integer("patient_id").notNull(),
  professionalId: text("professional_id").notNull(),
  sessionId: integer("session_id"),
  scheduledAt: integer("scheduled_at", { mode: "timestamp" }).notNull(),
  duration: integer("duration").notNull().default(50), // minutos
  modality: text("modality").notNull().default("online"), // online | presencial
  jitsiRoom: text("jitsi_room"),
  status: text("status").notNull().default("scheduled"), // scheduled | confirmed | completed | cancelled | no_show
  reminderSent: integer("reminder_sent", { mode: "boolean" }).notNull().default(false),
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// ===== INVOICES =====
export const invoices = sqliteTable("invoices", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  patientId: integer("patient_id"),
  professionalId: text("professional_id").notNull(),
  appointmentId: integer("appointment_id"),
  description: text("description").notNull(),
  amount: real("amount").notNull(),
  status: text("status").notNull().default("pending"), // pending | paid | cancelled | overdue
  paymentMethod: text("payment_method"), // pix | credit_card | debit_card
  pixCode: text("pix_code"),
  pixQrCode: text("pix_qr_code"),
  dueAt: integer("due_at", { mode: "timestamp" }),
  paidAt: integer("paid_at", { mode: "timestamp" }),
  infinitypayId: text("infinitypay_id"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// ===== SUBSCRIPTIONS =====
export const subscriptions = sqliteTable("subscriptions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  professionalId: text("professional_id").notNull().unique(),
  plan: text("plan").notNull().default("starter"), // starter | pro | clinic
  status: text("status").notNull().default("active"),
  priceMonthly: real("price_monthly"),
  nextBillingAt: integer("next_billing_at", { mode: "timestamp" }),
  cancelledAt: integer("cancelled_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// ===== LEADS (Google Forms → IA → Protocolo) =====
export const leads = sqliteTable("leads", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  professionalId: text("professional_id").notNull(),
  // Dados do formulário
  name: text("name").notNull(),
  phone: text("phone"),
  email: text("email"),
  age: text("age"),
  occupation: text("occupation"),
  city: text("city"),
  // Respostas clínicas (JSON raw das respostas do forms)
  formData: text("form_data").notNull().default("{}"),
  // IA
  suggestedProtocol: text("suggested_protocol"), // essencial | avancado | intensivo
  protocolSessions: integer("protocol_sessions"),
  protocolValue: text("protocol_value"),
  aiSummary: text("ai_summary"), // resumo gerado pela IA
  whatsappMessage: text("whatsapp_message"), // mensagem pronta para enviar
  // Status
  status: text("status").notNull().default("new"), // new | reviewed | sent | converted | lost
  sentAt: integer("sent_at", { mode: "timestamp" }),
  convertedPatientId: integer("converted_patient_id"),
  // Meta
  source: text("source").notNull().default("google_forms"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// ===== NOTIFICATIONS =====
// ===== PAYMENT PACKAGES (Pacotes de sessões) =====
export const paymentPackages = sqliteTable("payment_packages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  patientId: integer("patient_id").notNull(),
  professionalId: text("professional_id").notNull(),
  planId: integer("plan_id"), // vinculado ao plano de tratamento
  description: text("description").notNull(), // ex: "Protocolo Avançado — 8 sessões"
  totalAmount: real("total_amount").notNull(), // valor total do pacote
  totalInstallments: integer("total_installments").notNull().default(1),
  paidInstallments: integer("paid_installments").notNull().default(0),
  status: text("status").notNull().default("active"), // active | completed | cancelled
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// ===== PAYMENT INSTALLMENTS (Parcelas) =====
export const paymentInstallments = sqliteTable("payment_installments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  packageId: integer("package_id").notNull(),
  patientId: integer("patient_id").notNull(),
  professionalId: text("professional_id").notNull(),
  installmentNumber: integer("installment_number").notNull(),
  amount: real("amount").notNull(),
  status: text("status").notNull().default("pending"), // pending | paid | overdue | cancelled
  paymentMethod: text("payment_method"), // pix | credit_card
  infinitypayLink: text("infinitypay_link"),
  infinitypaySlug: text("infinitypay_slug"),
  dueAt: integer("due_at", { mode: "timestamp" }),
  paidAt: integer("paid_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const notifications = sqliteTable("notifications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull(),
  type: text("type").notNull(), // appointment | task | plan | payment | system
  title: text("title").notNull(),
  message: text("message").notNull(),
  link: text("link"),
  read: integer("read", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});
