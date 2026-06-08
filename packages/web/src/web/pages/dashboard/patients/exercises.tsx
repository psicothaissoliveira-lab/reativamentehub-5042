import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { DashboardLayout } from "../../../components/dashboard-layout";
import {
  ArrowLeft, Sparkles, Loader2, AlertCircle, CheckCircle2,
  Brain, Heart, Wind, Dumbbell, Lightbulb, Plus, Trash2, ChevronDown, ChevronUp
} from "lucide-react";

interface Exercise {
  id?: number;
  type: string;
  title: string;
  description: string;
  instructions: string;
  duration: string;
  frequency: string;
  materials: string;
  mechanismTarget: string;
  completed: boolean;
}

const TYPE_META: Record<string, { label: string; icon: any; color: string }> = {
  cognitive: { label: "Cognitivo", icon: Brain, color: "text-lilac-brand" },
  emotional: { label: "Emocional", icon: Heart, color: "text-rose-brand" },
  breathing: { label: "Respiração", icon: Wind, color: "text-blue-400" },
  practical: { label: "Prático", icon: Lightbulb, color: "text-yellow-400" },
  body: { label: "Corporal", icon: Dumbbell, color: "text-green-400" },
};

export default function Exercises() {
  const [, navigate] = useLocation();
  const patientId = window.location.pathname.split("/")[4];

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [selectedModel, setSelectedModel] = useState<"anthropic/claude-sonnet-4-5" | "anthropic/claude-sonnet-4-5">("anthropic/claude-sonnet-4-5");

  useEffect(() => { loadExercises(); }, [patientId]);

  async function loadExercises() {
    if (!patientId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/patients/${patientId}/exercises`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("rm_bearer_token") ?? ""}` },
      });
      if (res.ok) {
        const d = await res.json() as any;
        setExercises(d.exercises || []);
      }
    } catch {
      setError("Erro ao carregar exercícios");
    } finally {
      setLoading(false);
    }
  }

  async function generateExercises() {
    setGenerating(true);
    setError("");
    try {
      const res = await fetch(`/api/patients/${patientId}/exercises/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("rm_bearer_token") ?? ""}`,
        },
        body: JSON.stringify({ model: "claude" }),
      });
      if (!res.ok) throw new Error("Falha ao gerar exercícios");
      await loadExercises();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setGenerating(false);
    }
  }

  async function toggleComplete(ex: Exercise) {
    if (!ex.id) return;
    try {
      await fetch(`/api/exercises/${ex.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("rm_bearer_token") ?? ""}`,
        },
        body: JSON.stringify({ completed: !ex.completed }),
      });
      setExercises(prev => prev.map(e => e.id === ex.id ? { ...e, completed: !e.completed } : e));
    } catch {}
  }

  async function deleteExercise(id: number) {
    try {
      await fetch(`/api/exercises/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("rm_bearer_token") ?? ""}` },
      });
      setExercises(prev => prev.filter(e => e.id !== id));
    } catch {}
  }

  const grouped = exercises.reduce<Record<string, Exercise[]>>((acc, ex) => {
    const k = ex.type || "cognitive";
    if (!acc[k]) acc[k] = [];
    acc[k].push(ex);
    return acc;
  }, {});

  return (
    <DashboardLayout
      title="Exercícios Terapêuticos"
      actions={
        <button
          onClick={() => navigate(`/dashboard/patients/${patientId}`)}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Paciente
        </button>
      }
    >
      <div className="max-w-4xl space-y-6">
        {/* Generator bar */}
        <div className="bg-surface-2 rounded-2xl p-5 border border-border flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-48">
            <p className="text-sm font-medium text-foreground">Gerar com IA</p>
            <p className="text-xs text-muted-foreground mt-0.5">Baseado na análise e plano do paciente</p>
          </div>
          <button
            onClick={generateExercises}
            disabled={generating}
            className="flex items-center gap-2 px-4 py-2 bg-rose-brand text-white text-sm font-semibold rounded-xl hover:bg-rose-brand/90 transition-colors disabled:opacity-50"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {generating ? "Gerando..." : "Gerar Exercícios"}
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 text-red-400 text-sm">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center h-48">
            <Loader2 className="w-6 h-6 animate-spin text-rose-brand" />
          </div>
        ) : exercises.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <Dumbbell className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">Nenhum exercício ainda. Gere com IA ou adicione manualmente.</p>
          </div>
        ) : (
          Object.entries(grouped).map(([type, exs]) => {
            const meta = TYPE_META[type] ?? TYPE_META.cognitive;
            const Icon = meta.icon;
            return (
              <div key={type}>
                <div className="flex items-center gap-2 mb-3">
                  <Icon className={`w-4 h-4 ${meta.color}`} />
                  <h3 className="font-semibold text-foreground text-sm">{meta.label}</h3>
                  <span className="text-xs text-muted-foreground">({exs.length})</span>
                </div>
                <div className="space-y-2">
                  {exs.map((ex, i) => (
                    <div key={ex.id ?? i} className={`bg-surface-2 rounded-xl border ${ex.completed ? "border-green-500/20 opacity-70" : "border-border"} overflow-hidden`}>
                      <div className="flex items-center gap-3 p-4">
                        <button
                          onClick={() => toggleComplete(ex)}
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                            ex.completed ? "bg-green-500 border-green-500" : "border-border hover:border-rose-brand"
                          }`}
                        >
                          {ex.completed && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium ${ex.completed ? "line-through text-muted-foreground" : "text-foreground"}`}>
                            {ex.title}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">{ex.description}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {ex.duration && (
                            <span className="text-xs text-muted-foreground">{ex.duration}</span>
                          )}
                          <button
                            onClick={() => setExpandedId(expandedId === (ex.id ?? i) ? null : (ex.id ?? i))}
                            className="text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {expandedId === (ex.id ?? i) ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                          {ex.id && (
                            <button onClick={() => deleteExercise(ex.id!)} className="text-muted-foreground hover:text-red-400 transition-colors">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                      {expandedId === (ex.id ?? i) && (
                        <div className="px-4 pb-4 pt-0 border-t border-border space-y-3">
                          {ex.instructions && (
                            <div>
                              <p className="text-xs font-medium text-muted-foreground mb-1">Instruções</p>
                              <p className="text-sm text-foreground whitespace-pre-line">{ex.instructions}</p>
                            </div>
                          )}
                          <div className="flex gap-4 flex-wrap">
                            {ex.frequency && (
                              <div>
                                <p className="text-xs text-muted-foreground">Frequência</p>
                                <p className="text-xs text-foreground mt-0.5">{ex.frequency}</p>
                              </div>
                            )}
                            {ex.materials && (
                              <div>
                                <p className="text-xs text-muted-foreground">Materiais</p>
                                <p className="text-xs text-foreground mt-0.5">{ex.materials}</p>
                              </div>
                            )}
                            {ex.mechanismTarget && (
                              <div>
                                <p className="text-xs text-muted-foreground">Mecanismo alvo</p>
                                <p className="text-xs text-lilac-brand mt-0.5">{ex.mechanismTarget}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </DashboardLayout>
  );
}
