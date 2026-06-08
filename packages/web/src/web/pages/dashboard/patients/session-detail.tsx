import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { DashboardLayout } from "../../../components/dashboard-layout";
import { api } from "../../../lib/api";
import {
  ArrowLeft, Save, Loader2, AlertCircle, CheckCircle2,
  Star, BookOpen, Target, ChevronRight, ChevronLeft,
  Maximize2, Minimize2, ListChecks, ClipboardEdit, Presentation,
  CheckCircle, Circle, Clock, Activity, Lightbulb, Home,
  Monitor, ExternalLink, PenLine, X, Expand, Shrink
} from "lucide-react";

// Detecta ferramentas digitais mencionadas no texto e retorna link de acesso rápido
function detectOnlineTool(text: string): { label: string; url: string } | null {
  const t = text.toLowerCase();
  if (t.includes("excalidraw"))      return { label: "Abrir Excalidraw", url: "https://excalidraw.com" };
  if (t.includes("miro"))            return { label: "Abrir Miro",        url: "https://miro.com/app/board/" };
  if (t.includes("jamboard"))        return { label: "Abrir Jamboard",    url: "https://jamboard.google.com" };
  if (t.includes("notion"))          return { label: "Abrir Notion",      url: "https://notion.so/new" };
  if (t.includes("google docs") || t.includes("gdocs"))
                                      return { label: "Abrir Google Docs", url: "https://docs.new" };
  if (t.includes("quadro") || t.includes("whiteboard") || t.includes("quadro digital") || t.includes("lousa"))
                                      return { label: "Abrir Excalidraw",  url: "https://excalidraw.com" };
  if (t.includes("compartilh"))      return { label: "Ferramenta online", url: "https://excalidraw.com" };
  return null;
}

interface Activity {
  name: string;
  description: string;
  duration: string;
  howTo: string;
}
interface HomeworkItem {
  title: string;
  description: string;
  frequency: string;
}
interface SessionData {
  id: number;
  patientId: number;
  sessionNumber: number;
  title: string;
  objectives: string;
  activities: Activity[];
  therapeuticPhrases: string[];
  homework: HomeworkItem[];
  progressMarkers: string;
  adaptations: string;
  mechanismsFocus: string[];
  status: string;
  notes: string | null;
  evolutionScore: number | null;
}

type Tab = "plan" | "conduct" | "register";

export default function SessionDetail() {
  const [, navigate] = useLocation();
  const pathParts = window.location.pathname.split("/");
  const params = new URLSearchParams(window.location.search);
  const sessionId = pathParts[3] !== "new" ? pathParts[3] : params.get("session");
  const patientId = params.get("patient") ?? pathParts[4];

  const [session, setSession] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("plan");

  // Conduct mode
  const [conductStep, setConductStep] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [checkedActivities, setCheckedActivities] = useState<boolean[]>([]);

  // Register form
  const [notes, setNotes] = useState("");
  const [evolutionScore, setEvolutionScore] = useState(5);
  const [status, setStatus] = useState("completed");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Quadro digital
  const [boardOpen, setBoardOpen] = useState(false);
  const [boardExpanded, setBoardExpanded] = useState(false);

  useEffect(() => {
    if (sessionId) loadSession();
  }, [sessionId]);

  async function loadSession() {
    setLoading(true);
    try {
      const res = await api.api.sessions[":id"].$get({ param: { id: sessionId! } });
      if (!res.ok) throw new Error("Sessão não encontrada");
      const json = await res.json() as any;
      const d = json.session ?? json; // API retorna { session: {...} }

      const acts: Activity[] = (() => {
        try {
          const raw = d.activities;
          if (!raw) return [];
          return typeof raw === "string" ? JSON.parse(raw) : raw;
        } catch { return []; }
      })();
      const phrases: string[] = (() => {
        try {
          const raw = d.therapeuticPhrases;
          if (!raw) return [];
          return typeof raw === "string" ? JSON.parse(raw) : raw;
        } catch { return []; }
      })();
      const hw: HomeworkItem[] = (() => {
        try {
          const raw = d.homework;
          if (!raw) return [];
          return typeof raw === "string" ? JSON.parse(raw) : raw;
        } catch { return []; }
      })();
      const mech: string[] = (() => {
        try {
          const raw = d.mechanismsFocus;
          if (!raw) return [];
          return typeof raw === "string" ? JSON.parse(raw) : raw;
        } catch { return []; }
      })();

      setSession({
        id: d.id,
        patientId: d.patientId,
        sessionNumber: d.sessionNumber,
        title: d.title,
        objectives: d.objectives,
        activities: acts,
        therapeuticPhrases: phrases,
        homework: hw,
        progressMarkers: d.progressMarkers || "",
        adaptations: d.adaptations || "",
        mechanismsFocus: mech,
        status: d.status,
        notes: d.notes,
        evolutionScore: d.evolutionScore,
      });
      setCheckedActivities(new Array(acts.length).fill(false));
      setNotes(d.notes || "");
      setEvolutionScore(d.evolutionScore ?? 5);
      setStatus(d.status || "completed");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function saveRegister() {
    if (!sessionId) return;
    setSaving(true);
    try {
      await api.api.sessions[":id"].$put({
        param: { id: sessionId },
        json: { notes, evolutionScore, status } as any,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      // Atualiza session local
      setSession(s => s ? { ...s, notes, evolutionScore, status } : s);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  const scoreColor = (v: number) => v >= 8 ? "text-emerald-400" : v >= 6 ? "text-green-400" : v >= 4 ? "text-yellow-400" : "text-red-400";

  // ── CONDUCT STEPS ──────────────────────────────────────────
  type ConductStep = { type: string; label: string; icon: any; content: any };
  const conductSteps: ConductStep[] = session ? [
    {
      type: "objective",
      label: "Objetivos",
      icon: Target,
      content: session.objectives,
    },
    ...session.activities.map((a, i) => ({
      type: "activity",
      label: `Atividade ${i + 1}`,
      icon: Activity,
      content: a,
    })),
    ...(session.therapeuticPhrases.length ? [{
      type: "phrases",
      label: "Frases Terapêuticas",
      icon: Lightbulb,
      content: session.therapeuticPhrases,
    }] : []),
    ...(session.homework.length ? [{
      type: "homework",
      label: "Para Casa",
      icon: Home,
      content: session.homework,
    }] : []),
    {
      type: "markers",
      label: "Indicadores de Progresso",
      icon: CheckCircle2,
      content: session.progressMarkers,
    },
  ] : [];

  const currentStep = conductSteps[conductStep];

  if (loading) return (
    <DashboardLayout title="Sessão">
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-rose-brand" />
      </div>
    </DashboardLayout>
  );

  if (!session) return (
    <DashboardLayout title="Sessão">
      <div className="text-center py-20 text-muted-foreground">{error || "Sessão não encontrada"}</div>
    </DashboardLayout>
  );

  // ── FULLSCREEN CONDUCT MODE ─────────────────────────────────
  if (fullscreen && tab === "conduct") {
    return (
      <div className="fixed inset-0 bg-[#0a0a0f] z-50 flex flex-col">
        {/* Top bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
              Sessão {session.sessionNumber}
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-sm font-semibold text-foreground">{session.title}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">
              {conductStep + 1} / {conductSteps.length}
            </span>
            <button
              onClick={() => setBoardOpen(o => !o)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                boardOpen
                  ? "bg-violet-500/20 text-violet-400 border border-violet-500/30"
                  : "bg-white/5 text-muted-foreground hover:bg-white/10 border border-white/10"
              }`}
            >
              <PenLine className="w-3.5 h-3.5" />
              {boardOpen ? "Fechar Quadro" : "Quadro"}
            </button>
            <button
              onClick={() => setFullscreen(false)}
              className="p-2 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-foreground transition-colors"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Step indicators */}
        <div className="flex gap-1.5 px-6 py-3 border-b border-white/5 overflow-x-auto">
          {conductSteps.map((s, i) => (
            <button
              key={i}
              onClick={() => setConductStep(i)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                i === conductStep
                  ? "bg-rose-brand text-white"
                  : i < conductStep
                  ? "bg-green-500/20 text-green-400"
                  : "bg-white/5 text-muted-foreground hover:bg-white/10"
              }`}
            >
              {i < conductStep && <CheckCircle className="w-3 h-3" />}
              {s.label}
            </button>
          ))}
        </div>

        {/* Content — split view quando quadro aberto */}
        <div className={`flex-1 overflow-hidden flex ${boardOpen ? "flex-row" : "flex-col"}`}>
          <div className={`overflow-y-auto px-8 py-8 ${boardOpen ? "w-[420px] shrink-0 border-r border-white/10" : "max-w-4xl mx-auto w-full"}`}>
            <ConductStepView step={currentStep} />
          </div>
          {boardOpen && (
            <div className="flex-1 flex flex-col">
              <div className="flex items-center gap-2 px-4 py-2 border-b border-white/10 bg-violet-500/5">
                <PenLine className="w-3.5 h-3.5 text-violet-400" />
                <span className="text-xs font-medium text-violet-300">Quadro Digital</span>
                <span className="text-xs text-muted-foreground">— compartilhe sua tela com o paciente</span>
              </div>
              <iframe
                src="https://excalidraw.com"
                title="Quadro Digital"
                className="flex-1 w-full border-0"
                allow="clipboard-read; clipboard-write"
              />
            </div>
          )}
        </div>

        {/* Nav */}
        <div className="flex items-center justify-between px-8 py-5 border-t border-white/10">
          <button
            onClick={() => setConductStep(i => Math.max(0, i - 1))}
            disabled={conductStep === 0}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/10 text-sm font-medium disabled:opacity-30 hover:bg-white/5 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" /> Anterior
          </button>
          {conductStep < conductSteps.length - 1 ? (
            <button
              onClick={() => setConductStep(i => i + 1)}
              className="flex items-center gap-2 px-5 py-2.5 bg-rose-brand text-white rounded-xl text-sm font-semibold hover:bg-rose-brand/90 transition-colors"
            >
              Próximo <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => { setFullscreen(false); setTab("register"); }}
              className="flex items-center gap-2 px-5 py-2.5 bg-green-500 text-white rounded-xl text-sm font-semibold hover:bg-green-500/90 transition-colors"
            >
              <ClipboardEdit className="w-4 h-4" /> Registrar Sessão
            </button>
          )}
        </div>
      </div>
    );
  }

  // ── NORMAL LAYOUT ───────────────────────────────────────────
  return (
    <DashboardLayout
      title={`Sessão ${session.sessionNumber} — ${session.title}`}
      actions={
        <button
          onClick={() => navigate(`/dashboard/patients/${session.patientId}`)}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar
        </button>
      }
    >
      <div className="max-w-4xl space-y-5">
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 text-red-400 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        {/* Mecanismos */}
        {session.mechanismsFocus.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {session.mechanismsFocus.map((m, i) => (
              <span key={i} className="text-xs px-3 py-1 rounded-full bg-lilac-brand/10 text-lilac-brand font-medium border border-lilac-brand/20">
                {m}
              </span>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-surface-2 rounded-xl border border-border w-fit">
          {([
            { id: "plan", label: "Plano da Sessão", icon: ListChecks },
            { id: "conduct", label: "Conduzir Sessão", icon: Presentation },
            { id: "register", label: "Registro", icon: ClipboardEdit },
          ] as { id: Tab; label: string; icon: any }[]).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === id
                  ? "bg-rose-brand text-white shadow"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>

        {/* ── ABA: PLANO ── */}
        {tab === "plan" && (
          <div className="space-y-5">
            {/* Objetivo */}
            <div className="bg-surface-2 rounded-2xl p-6 border border-border">
              <div className="flex items-center gap-2 mb-3">
                <Target className="w-4 h-4 text-rose-brand" />
                <h3 className="font-semibold text-foreground">Objetivo da Sessão</h3>
              </div>
              <p className="text-sm text-foreground/80 leading-relaxed">{session.objectives}</p>
            </div>

            {/* Atividades */}
            {session.activities.length > 0 && (
              <div className="bg-surface-2 rounded-2xl p-6 border border-border space-y-4">
                <div className="flex items-center gap-2 mb-1">
                  <Activity className="w-4 h-4 text-rose-brand" />
                  <h3 className="font-semibold text-foreground">Atividades Planejadas</h3>
                </div>
                {session.activities.map((a, i) => (
                  <div key={i} className="border border-border rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-foreground">{i + 1}. {a.name}</span>
                      {a.duration && (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="w-3.5 h-3.5" /> {a.duration}
                        </span>
                      )}
                    </div>
                    {a.description && <p className="text-sm text-foreground/70">{a.description}</p>}
                    {a.howTo && (() => {
                      const tool = detectOnlineTool(a.howTo);
                      return (
                        <div className="bg-surface rounded-lg p-3 mt-2 space-y-2">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-medium text-muted-foreground">Como aplicar online:</p>
                            {tool && (
                              <a
                                href={tool.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-400 text-xs font-medium hover:bg-blue-500/20 transition-colors border border-blue-500/20"
                              >
                                <Monitor className="w-3 h-3" /> {tool.label} <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                          <p className="text-sm text-foreground/80">{a.howTo}</p>
                        </div>
                      );
                    })()}
                  </div>
                ))}
              </div>
            )}

            {/* Frases terapêuticas */}
            {session.therapeuticPhrases.length > 0 && (
              <div className="bg-surface-2 rounded-2xl p-6 border border-border">
                <div className="flex items-center gap-2 mb-4">
                  <Lightbulb className="w-4 h-4 text-yellow-400" />
                  <h3 className="font-semibold text-foreground">Frases Terapêuticas</h3>
                </div>
                <div className="space-y-3">
                  {session.therapeuticPhrases.map((p, i) => (
                    <div key={i} className="flex gap-3 items-start">
                      <span className="text-lilac-brand text-2xl leading-none mt-0.5">"</span>
                      <p className="text-sm text-foreground/80 italic leading-relaxed">{p}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tarefas para casa */}
            {session.homework.length > 0 && (
              <div className="bg-surface-2 rounded-2xl p-6 border border-border">
                <div className="flex items-center gap-2 mb-4">
                  <Home className="w-4 h-4 text-green-400" />
                  <h3 className="font-semibold text-foreground">Tarefas para Casa</h3>
                </div>
                <div className="space-y-3">
                  {session.homework.map((h, i) => (
                    <div key={i} className="border border-border rounded-xl p-4">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-sm text-foreground">{h.title}</span>
                        {h.frequency && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/10 text-green-400">{h.frequency}</span>
                        )}
                      </div>
                      {h.description && <p className="text-sm text-foreground/70">{h.description}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Indicadores de progresso */}
            {session.progressMarkers && (
              <div className="bg-surface-2 rounded-2xl p-6 border border-border">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <h3 className="font-semibold text-foreground">Indicadores de Progresso</h3>
                </div>
                <p className="text-sm text-foreground/80 leading-relaxed">{session.progressMarkers}</p>
              </div>
            )}

            {/* Adaptações */}
            {session.adaptations && (
              <div className="bg-surface-2 rounded-2xl p-5 border border-border/50">
                <p className="text-xs font-medium text-muted-foreground mb-1">Adaptações possíveis</p>
                <p className="text-sm text-foreground/70">{session.adaptations}</p>
              </div>
            )}

            <button
              onClick={() => setTab("conduct")}
              className="flex items-center gap-2 px-5 py-3 bg-rose-brand text-white font-semibold rounded-xl hover:bg-rose-brand/90 transition-colors"
            >
              <Presentation className="w-4 h-4" /> Iniciar Condução da Sessão
            </button>
          </div>
        )}

        {/* ── ABA: CONDUZIR ── */}
        {tab === "conduct" && (
          <div className="space-y-4">
            <div className="bg-surface-2 rounded-2xl border border-border overflow-hidden">
              {/* Header da condução */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground font-medium">
                    {conductStep + 1} de {conductSteps.length}
                  </span>
                  <div className="flex gap-1">
                    {conductSteps.map((_, i) => (
                      <div
                        key={i}
                        className={`h-1.5 rounded-full transition-all ${
                          i === conductStep ? "w-6 bg-rose-brand" :
                          i < conductStep ? "w-4 bg-green-500" : "w-4 bg-border"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setBoardOpen(o => !o)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      boardOpen
                        ? "bg-violet-500/10 border-violet-500/30 text-violet-400 hover:bg-violet-500/20"
                        : "border-border text-muted-foreground hover:text-foreground hover:bg-surface-2"
                    }`}
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    {boardOpen ? "Fechar Quadro" : "Quadro Digital"}
                  </button>
                  <button
                    onClick={() => setFullscreen(true)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border text-xs text-muted-foreground hover:text-foreground hover:bg-surface-2 transition-colors"
                  >
                    <Maximize2 className="w-3.5 h-3.5" /> Modo Videochamada
                  </button>
                </div>
              </div>

              {/* Step tabs */}
              <div className="flex gap-1 px-4 py-3 border-b border-border overflow-x-auto bg-surface-2/50">
                {conductSteps.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => setConductStep(i)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                      i === conductStep ? "bg-rose-brand text-white" :
                      i < conductStep ? "bg-green-500/20 text-green-400" :
                      "text-muted-foreground hover:bg-surface"
                    }`}
                  >
                    {i < conductStep && <CheckCircle className="w-3 h-3" />}
                    {s.label}
                  </button>
                ))}
              </div>

              {/* Content */}
              <div className="p-6 min-h-[280px]">
                {currentStep && <ConductStepView step={currentStep} />}
              </div>

              {/* Nav */}
              <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-surface">
                <button
                  onClick={() => setConductStep(i => Math.max(0, i - 1))}
                  disabled={conductStep === 0}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border text-sm disabled:opacity-30 hover:bg-surface-2 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" /> Anterior
                </button>
                {conductStep < conductSteps.length - 1 ? (
                  <button
                    onClick={() => setConductStep(i => i + 1)}
                    className="flex items-center gap-2 px-5 py-2 bg-rose-brand text-white rounded-xl text-sm font-semibold hover:bg-rose-brand/90 transition-colors"
                  >
                    Próximo <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => setTab("register")}
                    className="flex items-center gap-2 px-5 py-2 bg-green-500 text-white rounded-xl text-sm font-semibold hover:bg-green-500/90 transition-colors"
                  >
                    <ClipboardEdit className="w-4 h-4" /> Registrar Sessão
                  </button>
                )}
              </div>
            </div>

            {/* ── QUADRO DIGITAL ── */}
            {boardOpen && (
              <div className={`bg-surface-2 rounded-2xl border border-violet-500/30 overflow-hidden transition-all ${boardExpanded ? "fixed inset-4 z-40 flex flex-col" : ""}`}>
                <div className="flex items-center justify-between px-4 py-3 border-b border-violet-500/20 bg-violet-500/5">
                  <div className="flex items-center gap-2">
                    <PenLine className="w-4 h-4 text-violet-400" />
                    <span className="text-sm font-semibold text-violet-300">Quadro Digital</span>
                    <span className="text-xs text-muted-foreground">— desenhe, escreva e compartilhe sua tela com o paciente</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setBoardExpanded(e => !e)}
                      className="p-1.5 rounded-lg hover:bg-violet-500/10 text-muted-foreground hover:text-violet-400 transition-colors"
                      title={boardExpanded ? "Reduzir" : "Expandir"}
                    >
                      {boardExpanded ? <Shrink className="w-4 h-4" /> : <Expand className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => { setBoardOpen(false); setBoardExpanded(false); }}
                      className="p-1.5 rounded-lg hover:bg-violet-500/10 text-muted-foreground hover:text-rose-400 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <iframe
                  src="https://excalidraw.com"
                  title="Quadro Digital"
                  className={`w-full border-0 ${boardExpanded ? "flex-1" : "h-[520px]"}`}
                  allow="clipboard-read; clipboard-write"
                />
              </div>
            )}
          </div>
        )}

        {/* ── ABA: REGISTRO ── */}
        {tab === "register" && (
          <div className="space-y-5">
            {/* Score e status */}
            <div className="bg-surface-2 rounded-2xl p-6 border border-border grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-2">Status</label>
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value)}
                  className="w-full px-4 py-2.5 bg-surface rounded-xl border border-border text-sm text-foreground focus:outline-none focus:border-rose-brand/50"
                >
                  <option value="completed">Concluída</option>
                  <option value="scheduled">Agendada</option>
                  <option value="cancelled">Cancelada</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-2">
                  Score de Evolução:{" "}
                  <span className={`font-bold ${scoreColor(evolutionScore)}`}>{evolutionScore}/10</span>
                </label>
                <input
                  type="range" min={1} max={10} value={evolutionScore}
                  onChange={e => setEvolutionScore(Number(e.target.value))}
                  className="w-full accent-rose-brand"
                />
              </div>
            </div>

            {/* Notas clínicas */}
            <div className="bg-surface-2 rounded-2xl p-6 border border-border">
              <div className="flex items-center gap-2 mb-3">
                <BookOpen className="w-4 h-4 text-lilac-brand" />
                <h3 className="font-semibold text-foreground text-sm">Notas Clínicas</h3>
              </div>
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Registre observações, progressos, reações da paciente, pontos de atenção..."
                rows={7}
                className="w-full px-4 py-3 bg-surface rounded-xl border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-rose-brand/50 resize-none"
              />
            </div>

            {/* Resumo do plano ao lado */}
            <div className="bg-surface-2/50 rounded-2xl p-5 border border-border/50">
              <p className="text-xs font-medium text-muted-foreground mb-3 flex items-center gap-2">
                <Star className="w-3.5 h-3.5 text-yellow-400" /> Tarefas enviadas para casa
              </p>
              {session.homework.length > 0 ? (
                <div className="space-y-2">
                  {session.homework.map((h, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <Circle className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
                      <span className="text-sm text-foreground/70">{h.title}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Nenhuma tarefa planejada para esta sessão.</p>
              )}
            </div>

            <div className="flex items-center gap-3 pb-8">
              <button
                onClick={saveRegister}
                disabled={saving}
                className="flex items-center gap-2 px-6 py-3 bg-rose-brand text-white font-semibold rounded-xl hover:bg-rose-brand/90 transition-colors disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {saving ? "Salvando..." : "Salvar Registro"}
              </button>
              {saved && (
                <span className="flex items-center gap-1.5 text-sm text-green-400">
                  <CheckCircle2 className="w-4 h-4" /> Salvo!
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

// ── Componente interno de step da condução ──────────────────────
function ConductStepView({ step }: { step: { type: string; label: string; icon: any; content: any } }) {
  const Icon = step.icon;

  if (step.type === "objective") {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 bg-rose-brand/10 rounded-xl">
            <Icon className="w-5 h-5 text-rose-brand" />
          </div>
          <h2 className="text-lg font-bold text-foreground">{step.label}</h2>
        </div>
        <p className="text-base text-foreground/85 leading-relaxed">{step.content}</p>
      </div>
    );
  }

  if (step.type === "activity") {
    const a = step.content as Activity;
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 bg-rose-brand/10 rounded-xl">
            <Icon className="w-5 h-5 text-rose-brand" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">{a.name}</h2>
            {a.duration && (
              <span className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                <Clock className="w-3 h-3" /> {a.duration}
              </span>
            )}
          </div>
        </div>
        {a.description && (
          <div className="bg-surface rounded-xl p-4">
            <p className="text-sm font-medium text-muted-foreground mb-1">O que é</p>
            <p className="text-base text-foreground/85 leading-relaxed">{a.description}</p>
          </div>
        )}
        {a.howTo && (() => {
          const tool = detectOnlineTool(a.howTo);
          return (
            <div className="bg-rose-brand/5 border border-rose-brand/20 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-rose-brand">Como aplicar online</p>
                {tool && (
                  <a
                    href={tool.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-brand text-white text-xs font-medium hover:bg-rose-brand/90 transition-colors"
                  >
                    <Monitor className="w-3 h-3" /> {tool.label} <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <p className="text-base text-foreground/85 leading-relaxed">{a.howTo}</p>
            </div>
          );
        })()}
      </div>
    );
  }

  if (step.type === "phrases") {
    const phrases = step.content as string[];
    return (
      <div>
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2.5 bg-yellow-400/10 rounded-xl">
            <Icon className="w-5 h-5 text-yellow-400" />
          </div>
          <h2 className="text-lg font-bold text-foreground">{step.label}</h2>
        </div>
        <div className="space-y-4">
          {phrases.map((p, i) => (
            <div key={i} className="flex gap-3 items-start bg-surface rounded-xl p-4">
              <span className="text-lilac-brand text-3xl leading-none">"</span>
              <p className="text-base text-foreground/85 italic leading-relaxed pt-1">{p}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (step.type === "homework") {
    const hw = step.content as HomeworkItem[];
    return (
      <div>
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2.5 bg-green-500/10 rounded-xl">
            <Icon className="w-5 h-5 text-green-400" />
          </div>
          <h2 className="text-lg font-bold text-foreground">{step.label}</h2>
        </div>
        <div className="space-y-3">
          {hw.map((h, i) => (
            <div key={i} className="border border-border rounded-xl p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-foreground">{h.title}</span>
                {h.frequency && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/10 text-green-400">{h.frequency}</span>
                )}
              </div>
              {h.description && <p className="text-sm text-foreground/70 mt-1">{h.description}</p>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // markers / default
  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2.5 bg-emerald-500/10 rounded-xl">
          <Icon className="w-5 h-5 text-emerald-400" />
        </div>
        <h2 className="text-lg font-bold text-foreground">{step.label}</h2>
      </div>
      <p className="text-base text-foreground/85 leading-relaxed">{step.content}</p>
    </div>
  );
}
