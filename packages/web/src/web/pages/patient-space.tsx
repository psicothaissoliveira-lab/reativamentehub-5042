import { useEffect, useState } from "react";
import { useLocation } from "wouter";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Patient {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  diagnosis?: string;
  createdAt?: string;
}

interface Appointment {
  id: number;
  scheduledAt: string;
  type: string;
  status: string;
  jitsiRoom?: string;
  notes?: string;
}

interface Exercise {
  id: number;
  title: string;
  description: string;
  instructions: string;
  type: string;
  duration?: string;
  frequency?: string;
  completed: boolean;
  completedAt?: string;
}

interface Session {
  id: number;
  sessionNumber: number;
  title: string;
  status: string;
  completedAt?: string;
  evolutionScore?: number;
  notes?: string;
}

interface PortalData {
  patient: Patient;
  nextAppointment: Appointment | null;
  pendingExercisesCount: number;
  recentSessions: Session[];
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function exerciseTypeLabel(type: string) {
  const map: Record<string, string> = {
    cognitive: "Cognitivo",
    emotional: "Emocional",
    practical: "Prático",
    breathing: "Respiração",
    body: "Corporal",
  };
  return map[type] ?? type;
}

function exerciseTypeColor(type: string) {
  const map: Record<string, string> = {
    cognitive: "#A78BFA",
    emotional: "#F4A7B9",
    practical: "#34D399",
    breathing: "#60A5FA",
    body: "#FBBF24",
  };
  return map[type] ?? "#888";
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function PatientSpace() {
  const [location] = useLocation();
  const token = new URLSearchParams(window.location.search).get("token") ?? "";

  const [data, setData] = useState<PortalData | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"inicio" | "tarefas" | "sessoes">("inicio");
  const [completing, setCompleting] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Record<number, string>>({});

  useEffect(() => {
    if (!token) {
      setError("Link inválido. Solicite um novo link à sua terapeuta.");
      setLoading(false);
      return;
    }

    const base = "/api";

    Promise.all([
      fetch(`${base}/portal/me?token=${token}`).then((r) => r.json()),
      fetch(`${base}/portal/exercises?token=${token}`).then((r) => r.json()),
      fetch(`${base}/portal/sessions?token=${token}`).then((r) => r.json()),
    ])
      .then(([meData, exData, sessData]) => {
        if (meData.error) {
          setError(meData.error);
          return;
        }
        setData(meData);
        setExercises(exData.exercises ?? []);
        setSessions(sessData.sessions ?? []);
      })
      .catch(() => setError("Erro ao carregar seu espaço. Tente novamente."))
      .finally(() => setLoading(false));
  }, [token]);

  async function completeExercise(id: number) {
    setCompleting(id);
    try {
      const res = await fetch(`/api/portal/exercises/${id}/complete?token=${token}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback: feedback[id] ?? "" }),
      });
      const json = await res.json();
      if (json.exercise) {
        setExercises((prev) =>
          prev.map((e) => (e.id === id ? { ...e, completed: true, completedAt: json.exercise.completedAt } : e))
        );
      }
    } catch {
      // silent fail
    } finally {
      setCompleting(null);
    }
  }

  // ─── Loading ───────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-[#13131A] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-[#F4A7B9] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400 text-sm">Carregando seu espaço...</p>
        </div>
      </div>
    );
  }

  // ─── Error ─────────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="min-h-screen bg-[#13131A] flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="text-5xl mb-4">🔗</div>
          <h1 className="text-xl font-bold text-white mb-2">Link inválido</h1>
          <p className="text-gray-400 text-sm mb-6">{error}</p>
          <p className="text-xs text-gray-600">
            Solicite um novo link à Dra. Thaís Oliveira pelo WhatsApp.
          </p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { patient, nextAppointment, pendingExercisesCount } = data;
  const pendingExercises = exercises.filter((e) => !e.completed);
  const doneExercises = exercises.filter((e) => e.completed);
  const completedSessions = sessions.filter((s) => s.status === "completed");
  const totalSessions = sessions.length;

  return (
    <div className="min-h-screen bg-[#13131A] text-white" style={{ fontFamily: "'Inter', sans-serif" }}>
      {/* Header */}
      <header
        className="sticky top-0 z-10 border-b border-white/5"
        style={{ background: "linear-gradient(135deg, #13131A 0%, #1C1C26 100%)" }}
      >
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#C8A4D4] font-medium uppercase tracking-wider">Meu Espaço</p>
            <h1 className="text-lg font-bold text-white">{patient.name.split(" ")[0]} 👋</h1>
          </div>
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold"
            style={{ background: "linear-gradient(135deg, #F4A7B9, #C8A4D4)" }}
          >
            {patient.name.charAt(0).toUpperCase()}
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-lg mx-auto px-4 flex gap-1 pb-0">
          {(["inicio", "tarefas", "sessoes"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2.5 text-xs font-medium rounded-t-lg transition-all ${
                activeTab === tab
                  ? "text-white border-b-2 border-[#F4A7B9]"
                  : "text-gray-500 hover:text-gray-300"
              }`}
            >
              {tab === "inicio" ? "Início" : tab === "tarefas" ? `Tarefas${pendingExercisesCount > 0 ? ` (${pendingExercisesCount})` : ""}` : "Sessões"}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 space-y-4 pb-12">
        {/* ── INÍCIO ── */}
        {activeTab === "inicio" && (
          <>
            {/* Next appointment card */}
            {nextAppointment ? (
              <div
                className="rounded-2xl p-5"
                style={{ background: "linear-gradient(135deg, #F4A7B9 0%, #C8A4D4 100%)" }}
              >
                <p className="text-xs font-semibold text-white/70 uppercase tracking-wider mb-1">
                  Próxima Consulta
                </p>
                <p className="text-xl font-bold text-white mb-3">
                  {formatDate(nextAppointment.scheduledAt)}
                </p>
                {nextAppointment.jitsiRoom && (
                  <a
                    href={`https://meet.jit.si/${nextAppointment.jitsiRoom}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-white/20 hover:bg-white/30 transition-colors px-4 py-2 rounded-xl text-white text-sm font-medium"
                  >
                    🎥 Entrar na videochamada
                  </a>
                )}
              </div>
            ) : (
              <div className="rounded-2xl p-5 bg-[#1C1C26] border border-white/5">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Próxima Consulta</p>
                <p className="text-gray-400 text-sm">Nenhuma consulta agendada</p>
                <p className="text-xs text-gray-600 mt-1">Entre em contato para agendar 🌸</p>
              </div>
            )}

            {/* Stats row */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl p-4 bg-[#1C1C26] border border-white/5">
                <p className="text-2xl font-black text-[#F4A7B9]">{completedSessions.length}</p>
                <p className="text-xs text-gray-400 mt-1">Sessões realizadas</p>
                {totalSessions > 0 && (
                  <div className="mt-2 h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.round((completedSessions.length / totalSessions) * 100)}%`,
                        background: "linear-gradient(90deg, #F4A7B9, #C8A4D4)",
                      }}
                    />
                  </div>
                )}
              </div>
              <div className="rounded-xl p-4 bg-[#1C1C26] border border-white/5">
                <p className="text-2xl font-black text-[#C8A4D4]">{pendingExercisesCount}</p>
                <p className="text-xs text-gray-400 mt-1">Tarefas pendentes</p>
                {pendingExercisesCount > 0 && (
                  <button
                    onClick={() => setActiveTab("tarefas")}
                    className="mt-2 text-xs text-[#C8A4D4] hover:underline"
                  >
                    Ver tarefas →
                  </button>
                )}
              </div>
            </div>

            {/* Evolution scores from recent sessions */}
            {data.recentSessions.some((s) => s.evolutionScore != null) && (
              <div className="rounded-2xl p-5 bg-[#1C1C26] border border-white/5">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Evolução Recente</p>
                <div className="space-y-3">
                  {data.recentSessions
                    .filter((s) => s.evolutionScore != null)
                    .slice(0, 4)
                    .map((s) => (
                      <div key={s.id} className="flex items-center gap-3">
                        <span className="text-xs text-gray-500 w-16 shrink-0">Sessão {s.sessionNumber}</span>
                        <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${(s.evolutionScore! / 10) * 100}%`,
                              background: "linear-gradient(90deg, #F4A7B9, #C8A4D4)",
                            }}
                          />
                        </div>
                        <span className="text-xs font-bold text-white w-8 text-right">{s.evolutionScore}/10</span>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Tips card */}
            <div className="rounded-2xl p-5 bg-[#1C1C26] border border-white/5">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Dica da Semana 🌿</p>
              <p className="text-sm text-gray-300 leading-relaxed">
                Reserve 5 minutos do seu dia para respirar conscientemente. Inspire por 4 tempos, segure por 4 e expire por 6. Isso ativa o sistema nervoso parassimpático e reduz a ansiedade.
              </p>
            </div>
          </>
        )}

        {/* ── TAREFAS ── */}
        {activeTab === "tarefas" && (
          <>
            {exercises.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-4xl mb-3">✨</div>
                <p className="text-gray-400">Nenhuma tarefa atribuída ainda</p>
              </div>
            ) : (
              <>
                {pendingExercises.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                      Pendentes ({pendingExercises.length})
                    </p>
                    <div className="space-y-3">
                      {pendingExercises.map((ex) => (
                        <div key={ex.id} className="rounded-2xl p-5 bg-[#1C1C26] border border-white/5">
                          <div className="flex items-start gap-3">
                            <span
                              className="text-xs px-2 py-0.5 rounded-full font-medium shrink-0 mt-0.5"
                              style={{
                                background: exerciseTypeColor(ex.type) + "22",
                                color: exerciseTypeColor(ex.type),
                              }}
                            >
                              {exerciseTypeLabel(ex.type)}
                            </span>
                          </div>
                          <h3 className="font-semibold text-white mt-2 mb-1">{ex.title}</h3>
                          <p className="text-sm text-gray-400 leading-relaxed mb-3">{ex.description}</p>
                          {ex.duration && (
                            <p className="text-xs text-gray-500 mb-1">⏱ {ex.duration}</p>
                          )}
                          {ex.frequency && (
                            <p className="text-xs text-gray-500 mb-3">🔁 {ex.frequency}</p>
                          )}
                          <details className="mb-3">
                            <summary className="text-xs text-[#C8A4D4] cursor-pointer hover:underline">
                              Ver instruções
                            </summary>
                            <p className="text-sm text-gray-300 mt-2 leading-relaxed whitespace-pre-wrap">
                              {ex.instructions}
                            </p>
                          </details>
                          <textarea
                            placeholder="Como foi fazer essa tarefa? (opcional)"
                            value={feedback[ex.id] ?? ""}
                            onChange={(e) =>
                              setFeedback((prev) => ({ ...prev, [ex.id]: e.target.value }))
                            }
                            rows={2}
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-gray-600 resize-none focus:outline-none focus:border-[#C8A4D4] transition-colors mb-3"
                          />
                          <button
                            onClick={() => completeExercise(ex.id)}
                            disabled={completing === ex.id}
                            className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all disabled:opacity-50"
                            style={{
                              background: "linear-gradient(135deg, #F4A7B9, #C8A4D4)",
                              color: "#13131A",
                            }}
                          >
                            {completing === ex.id ? "Marcando..." : "✓ Marcar como concluída"}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {doneExercises.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 mt-4">
                      Concluídas ({doneExercises.length})
                    </p>
                    <div className="space-y-2">
                      {doneExercises.map((ex) => (
                        <div
                          key={ex.id}
                          className="rounded-xl px-4 py-3 bg-[#1C1C26] border border-white/5 flex items-center gap-3 opacity-60"
                        >
                          <div
                            className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                            style={{ background: "linear-gradient(135deg, #F4A7B9, #C8A4D4)" }}
                          >
                            <span className="text-xs">✓</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-white truncate">{ex.title}</p>
                            {ex.completedAt && (
                              <p className="text-xs text-gray-600">
                                {new Date(ex.completedAt).toLocaleDateString("pt-BR")}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* ── SESSÕES ── */}
        {activeTab === "sessoes" && (
          <>
            {sessions.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-4xl mb-3">📋</div>
                <p className="text-gray-400">Nenhuma sessão registrada ainda</p>
              </div>
            ) : (
              <div className="space-y-3">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-2xl p-4 bg-[#1C1C26] border border-white/5"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-gray-500">Sessão {s.sessionNumber}</span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          s.status === "completed"
                            ? "bg-emerald-500/20 text-emerald-400"
                            : s.status === "scheduled"
                            ? "bg-blue-500/20 text-blue-400"
                            : s.status === "cancelled"
                            ? "bg-red-500/20 text-red-400"
                            : "bg-white/10 text-gray-400"
                        }`}
                      >
                        {s.status === "completed"
                          ? "Realizada"
                          : s.status === "scheduled"
                          ? "Agendada"
                          : s.status === "cancelled"
                          ? "Cancelada"
                          : "Pendente"}
                      </span>
                    </div>
                    <h3 className="font-semibold text-white text-sm">{s.title}</h3>
                    {s.completedAt && (
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(s.completedAt).toLocaleDateString("pt-BR")}
                      </p>
                    )}
                    {s.evolutionScore != null && (
                      <div className="mt-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${(s.evolutionScore / 10) * 100}%`,
                                background: "linear-gradient(90deg, #F4A7B9, #C8A4D4)",
                              }}
                            />
                          </div>
                          <span className="text-xs font-bold text-[#F4A7B9]">{s.evolutionScore}/10</span>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="fixed bottom-0 left-0 right-0 pb-4 pointer-events-none">
        <div className="max-w-lg mx-auto px-4">
          <p className="text-center text-xs text-gray-700">
            Dra. Thaís Oliveira • Psicóloga CRP
          </p>
        </div>
      </footer>
    </div>
  );
}
