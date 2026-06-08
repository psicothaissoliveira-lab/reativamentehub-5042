import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { DashboardLayout } from "../../../components/dashboard-layout";
import { api } from "../../../lib/api";
import {
  ArrowLeft, Target, Calendar, CheckCircle2, Clock,
  ChevronRight, Loader2, AlertCircle, Sparkles, Plus,
  BarChart2, Brain
} from "lucide-react";

interface TreatmentPlan {
  id: number;
  patientId: number;
  totalSessions: number;
  completedSessions: number;
  goals: string;
  mechanisms: string;
  approach: string;
  frequency: string;
  status: string;
  createdAt: string;
}

interface Session {
  id: number;
  sessionNumber: number;
  status: string;
  scheduledAt: string | null;
  completedAt: string | null;
  theme: string | null;
  evolutionScore: number | null;
  notes: string | null;
}

export default function PatientPlan() {
  const [, navigate] = useLocation();
  const [plan, setPlan] = useState<TreatmentPlan | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [patient, setPatient] = useState<{ name: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const patientId = new URLSearchParams(window.location.search).get("patient") ||
    window.location.pathname.split("/").slice(-2)[0];

  useEffect(() => {
    loadData();
  }, [patientId]);

  async function loadData() {
    if (!patientId) return;
    setLoading(true);
    try {
      const [patientRes, planRes] = await Promise.all([
        api.api.patients[":id"].$get({ param: { id: patientId } }),
        api.api.plans[":patientId"].$get({ param: { patientId } }).catch(() => null),
      ]);

      if (patientRes.ok) {
        const d = await patientRes.json();
        setPatient({ name: (d as any).name });
      }

      if (planRes && planRes.ok) {
        const d = await planRes.json() as any;
        setPlan(d.plan);
        setSessions(d.sessions || []);
      }
    } catch {
      setError("Erro ao carregar dados");
    } finally {
      setLoading(false);
    }
  }

  async function generatePlan() {
    if (!patientId) return;
    setGenerating(true);
    setError("");
    try {
      const token = localStorage.getItem("rm_bearer_token") ?? "";
      const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

      // 1. Buscar assessments do paciente
      const assessRes = await fetch(`/api/patients/${patientId}/assessments`, { headers });
      if (!assessRes.ok) throw new Error("Não foi possível carregar avaliações");
      const assessData = await assessRes.json() as any;
      const assessments: any[] = assessData.assessments ?? [];
      if (!assessments.length) throw new Error("Nenhuma avaliação encontrada. Preencha a anamnese primeiro.");

      const latestAssessment = assessments[assessments.length - 1];

      // 2. Analisar com IA (gera aiAnalysis)
      const analyzeRes = await fetch(`/api/patients/${patientId}/analyze`, {
        method: "POST",
        headers,
        body: JSON.stringify({ assessmentId: latestAssessment.id, model: "openai" }),
      });
      if (!analyzeRes.ok) throw new Error("Falha ao analisar avaliação");
      const analyzeData = await analyzeRes.json() as any;
      const aiAnalysisId = analyzeData.analysis?.id;
      if (!aiAnalysisId) throw new Error("Análise IA não retornou ID");

      // 3. Gerar plano com o aiAnalysisId
      const planRes = await fetch(`/api/patients/${patientId}/generate-plan`, {
        method: "POST",
        headers,
        body: JSON.stringify({ aiAnalysisId, model: "openai" }),
      });
      if (!planRes.ok) {
        const err = await planRes.json().catch(() => ({})) as any;
        throw new Error(err.message ?? "Falha ao gerar plano");
      }

      await loadData();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setGenerating(false);
    }
  }

  const progress = plan ? Math.round((plan.completedSessions / plan.totalSessions) * 100) : 0;

  const statusColors: Record<string, string> = {
    completed: "text-green-400 bg-green-400/10",
    scheduled: "text-lilac-brand bg-lilac-brand/10",
    pending: "text-muted-foreground bg-surface-2",
    cancelled: "text-red-400 bg-red-400/10",
  };

  const statusLabels: Record<string, string> = {
    completed: "Concluída",
    scheduled: "Agendada",
    pending: "Pendente",
    cancelled: "Cancelada",
  };

  return (
    <DashboardLayout
      title="Plano de Tratamento"
      subtitle={patient?.name}
      actions={
        <button
          onClick={() => navigate(`/dashboard/patients/${patientId}`)}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </button>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-6 h-6 animate-spin text-rose-brand" />
        </div>
      ) : !plan ? (
        <div className="max-w-lg mx-auto mt-24 text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-rose-brand/10 flex items-center justify-center mx-auto">
            <Target className="w-8 h-8 text-rose-brand" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">Nenhum plano criado</h2>
            <p className="text-muted-foreground mt-2 text-sm">
              Gere um plano de tratamento personalizado baseado na avaliação clínica do paciente.
            </p>
          </div>
          {error && (
            <p className="text-red-400 text-sm flex items-center gap-2 justify-center">
              <AlertCircle className="w-4 h-4" /> {error}
            </p>
          )}
          <button
            onClick={generatePlan}
            disabled={generating}
            className="inline-flex items-center gap-2 px-6 py-3 bg-rose-brand text-white font-semibold rounded-xl hover:bg-rose-brand/90 transition-colors disabled:opacity-50"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {generating ? "Gerando plano..." : "Gerar Plano com IA"}
          </button>
        </div>
      ) : (
        <div className="space-y-6 max-w-4xl">
          {/* Progress card */}
          <div className="bg-surface-2 rounded-2xl p-6 border border-border">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="font-semibold text-foreground">Progresso Geral</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {plan.completedSessions} de {plan.totalSessions} sessões concluídas
                </p>
              </div>
              <span className="text-3xl font-bold text-rose-brand">{progress}%</span>
            </div>
            <div className="h-2 bg-surface rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-rose-brand to-lilac-brand rounded-full transition-all duration-700"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-4 mt-6">
              <div className="text-center">
                <p className="text-2xl font-bold text-foreground">{plan.totalSessions}</p>
                <p className="text-xs text-muted-foreground mt-1">Sessões totais</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-green-400">{plan.completedSessions}</p>
                <p className="text-xs text-muted-foreground mt-1">Concluídas</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-lilac-brand">{plan.totalSessions - plan.completedSessions}</p>
                <p className="text-xs text-muted-foreground mt-1">Restantes</p>
              </div>
            </div>
          </div>

          {/* Plan details */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-surface-2 rounded-2xl p-5 border border-border">
              <div className="flex items-center gap-2 mb-3">
                <Brain className="w-4 h-4 text-lilac-brand" />
                <h3 className="font-medium text-foreground text-sm">Abordagem Terapêutica</h3>
              </div>
              <p className="text-sm text-muted-foreground">{plan.approach || "—"}</p>
            </div>
            <div className="bg-surface-2 rounded-2xl p-5 border border-border">
              <div className="flex items-center gap-2 mb-3">
                <Calendar className="w-4 h-4 text-rose-brand" />
                <h3 className="font-medium text-foreground text-sm">Frequência</h3>
              </div>
              <p className="text-sm text-muted-foreground">{plan.frequency || "1x por semana"}</p>
            </div>
          </div>

          <div className="bg-surface-2 rounded-2xl p-5 border border-border">
            <div className="flex items-center gap-2 mb-3">
              <Target className="w-4 h-4 text-rose-brand" />
              <h3 className="font-medium text-foreground text-sm">Objetivos Terapêuticos</h3>
            </div>
            <p className="text-sm text-muted-foreground whitespace-pre-line">{plan.goals || "—"}</p>
          </div>

          {/* Sessions list */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Sessões</h3>
              <button
                onClick={() => navigate(`/dashboard/sessions/new?patient=${patientId}`)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-rose-brand/10 text-rose-brand rounded-lg hover:bg-rose-brand/20 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Nova Sessão
              </button>
            </div>

            <div className="space-y-2">
              {sessions.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground text-sm">
                  Nenhuma sessão registrada ainda.
                </div>
              ) : (
                sessions.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => navigate(`/dashboard/sessions/${s.id}`)}
                    className="w-full flex items-center justify-between p-4 bg-surface-2 rounded-xl border border-border hover:border-rose-brand/30 transition-all group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center text-sm font-bold text-rose-brand">
                        {s.sessionNumber}
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-medium text-foreground">
                          {s.theme || `Sessão ${s.sessionNumber}`}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {s.scheduledAt
                            ? new Date(s.scheduledAt).toLocaleDateString("pt-BR", {
                                day: "2-digit", month: "short", year: "numeric"
                              })
                            : "Sem data agendada"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {s.evolutionScore != null && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <BarChart2 className="w-3.5 h-3.5" />
                          {s.evolutionScore}/10
                        </div>
                      )}
                      <span className={`text-xs px-2 py-1 rounded-lg font-medium ${statusColors[s.status] ?? "text-muted-foreground bg-surface-2"}`}>
                        {statusLabels[s.status] ?? s.status}
                      </span>
                      <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
