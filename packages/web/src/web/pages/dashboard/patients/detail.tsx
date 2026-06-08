import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { DashboardLayout } from "../../../components/dashboard-layout";
import { api } from "../../../lib/api";
import {
  ArrowLeft, Brain, FileText, Calendar, Activity,
  ClipboardList, Dumbbell, ChevronRight, Edit2, Phone, Mail,
  Sparkles, AlertCircle, TrendingUp, DollarSign
} from "lucide-react";

const MECHANISM_COLORS: Record<string, string> = {
  desorganizacao_cognitiva: "#F4A7B9",
  deficit_atencao: "#C8A4D4",
  interferencia_emocional: "#F2C94C",
  sobrecarga_executiva: "#EB5757",
  fadiga_neural: "#8A8A9E",
  hipervigilancia_corporal: "#6FCF97",
};

type Patient = {
  id: number; name: string; email: string | null; phone: string | null;
  status: string; birthDate: string | null; gender: string | null;
  occupation: string | null; notes: string | null; createdAt: string;
};

type Plan = {
  id: number; title: string; totalSessions: number; currentSession: number;
  status: string; objectives: string; clinicalApproach: string | null;
};

type Session = {
  id: number; sessionNumber: number; title: string; status: string;
  scheduledAt: string | null; objectives: string; mechanismsFocus: string;
};

export default function PatientDetailPage({ params }: { params: { id: string } }) {
  const [, navigate] = useLocation();
  const patientId = params.id;
  const [patient, setPatient] = useState<Patient | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [records, setRecords] = useState<{ id: number; title: string; type: string; createdAt: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "sessions" | "records" | "exercises">("overview");

  useEffect(() => {
    const load = async () => {
      try {
        const [pRes, planRes, recRes] = await Promise.all([
          api.api.patients[":id"].$get({ param: { id: patientId } }),
          api.api.patients[":id"].plan.$get({ param: { id: patientId } }),
          api.api.patients[":id"].records.$get({ param: { id: patientId } }),
        ]);
        const [pData, planData, recData] = await Promise.all([
          pRes.json(), planRes.json(), recRes.json(),
        ]);
        setPatient(pData.patient as Patient);
        if (planData.plan) {
          setPlan(planData.plan as Plan);
          setSessions((planData.sessions ?? []) as Session[]);
        }
        setRecords((recData.records ?? []) as typeof records);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [patientId]);

  if (loading) {
    return (
      <DashboardLayout title="Carregando...">
        <div className="space-y-4">
          {[1, 2, 3].map(i => <div key={i} className="h-32 rounded-2xl shimmer" />)}
        </div>
      </DashboardLayout>
    );
  }

  if (!patient) {
    return (
      <DashboardLayout title="Paciente não encontrado">
        <div className="text-center py-20">
          <AlertCircle className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">Paciente não encontrado.</p>
        </div>
      </DashboardLayout>
    );
  }

  const completedSessions = sessions.filter(s => s.status === "completed").length;
  const progress = plan ? Math.round((completedSessions / plan.totalSessions) * 100) : 0;

  const tabs = [
    { id: "overview" as const, label: "Visão Geral", icon: Activity },
    { id: "sessions" as const, label: "Sessões", icon: Brain },
    { id: "records" as const, label: "Prontuário", icon: FileText },
    { id: "exercises" as const, label: "Exercícios", icon: Dumbbell },
  ];

  return (
    <DashboardLayout
      title={patient.name}
      subtitle={patient.occupation ?? "Paciente"}
      actions={
        <div className="flex items-center gap-2">
          <button onClick={() => navigate("/dashboard/patients")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mr-2">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <Link href={`/dashboard/patients/${patientId}/finance`}>
            <button className="flex items-center gap-2 bg-surface-2 border border-border text-foreground text-sm font-medium px-4 py-2 rounded-xl hover:border-rose-brand/40 transition-colors">
              <DollarSign className="w-4 h-4" />
              Financeiro
            </button>
          </Link>
          <Link href={`/dashboard/patients/${patientId}/assessment`}>
            <button className="flex items-center gap-2 bg-surface-2 border border-border text-foreground text-sm font-medium px-4 py-2 rounded-xl hover:border-rose-brand/40 transition-colors">
              <ClipboardList className="w-4 h-4" />
              Formulário
            </button>
          </Link>
          {plan ? (
            <Link href={`/dashboard/patients/${patientId}/plan`}>
              <button className="flex items-center gap-2 bg-rose-brand text-black text-sm font-semibold px-4 py-2 rounded-xl hover:bg-rose-brand/90 transition-colors">
                <Brain className="w-4 h-4" />
                Ver Plano
              </button>
            </Link>
          ) : (
            <Link href={`/dashboard/patients/${patientId}/assessment`}>
              <button className="flex items-center gap-2 bg-rose-brand text-black text-sm font-semibold px-4 py-2 rounded-xl hover:bg-rose-brand/90 transition-colors">
                <Sparkles className="w-4 h-4" />
                Gerar Plano IA
              </button>
            </Link>
          )}
        </div>
      }
    >
      {/* Patient header card */}
      <div className="glass-card p-6 mb-6">
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-brand to-lilac-brand flex items-center justify-center text-2xl font-bold text-black flex-shrink-0">
            {patient.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h2 className="text-xl font-bold text-foreground">{patient.name}</h2>
              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                patient.status === "active"
                  ? "bg-green-500/10 text-green-400 border border-green-500/20"
                  : "bg-muted text-muted-foreground border border-border"
              }`}>
                {patient.status === "active" ? "Ativo" : patient.status === "discharged" ? "Alta" : "Inativo"}
              </span>
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              {patient.email && <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{patient.email}</span>}
              {patient.phone && <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{patient.phone}</span>}
              {patient.birthDate && <span>Nasc: {new Date(patient.birthDate).toLocaleDateString("pt-BR")}</span>}
            </div>
          </div>
          {plan && (
            <div className="text-right">
              <p className="text-xs text-muted-foreground mb-1">Progresso do Tratamento</p>
              <p className="text-2xl font-bold text-rose-brand">{progress}%</p>
              <p className="text-xs text-muted-foreground">{completedSessions}/{plan.totalSessions} sessões</p>
              <div className="w-32 h-1.5 bg-surface-2 rounded-full mt-2 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-brand to-lilac-brand rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 mb-6 p-1 bg-surface rounded-xl w-fit border border-border">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === id
                ? "bg-rose-brand text-black"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Clinical summary */}
          {plan ? (
            <div className="glass-card p-6">
              <h3 className="font-bold text-foreground mb-4 flex items-center gap-2">
                <Brain className="w-4 h-4 text-rose-brand" />
                Plano Terapêutico Ativo
              </h3>
              <p className="text-sm font-semibold text-foreground mb-2">{plan.title}</p>
              <p className="text-xs text-muted-foreground mb-4 leading-relaxed">{plan.objectives}</p>
              <div className="flex items-center gap-4 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Total de Sessões</p>
                  <p className="font-bold text-foreground">{plan.totalSessions}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Realizadas</p>
                  <p className="font-bold text-green-400">{completedSessions}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Restantes</p>
                  <p className="font-bold text-rose-brand">{plan.totalSessions - completedSessions}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-card p-6 border-dashed border-rose-brand/30">
              <div className="text-center py-4">
                <Sparkles className="w-8 h-8 text-rose-brand mx-auto mb-3 opacity-60" />
                <h3 className="font-bold text-foreground mb-2">Plano IA não gerado</h3>
                <p className="text-xs text-muted-foreground mb-4">Preencha o formulário clínico para que a IA gere o plano</p>
                <Link href={`/dashboard/patients/${patientId}/assessment`}>
                  <button className="bg-rose-brand text-black text-sm font-semibold px-4 py-2 rounded-xl hover:bg-rose-brand/90 transition-colors">
                    Iniciar Avaliação
                  </button>
                </Link>
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="glass-card p-6">
            <h3 className="font-bold text-foreground mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4 text-lilac-brand" />
              Observações
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {patient.notes ?? "Nenhuma observação registrada."}
            </p>
          </div>

          {/* Recent sessions */}
          {sessions.length > 0 && (
            <div className="lg:col-span-2 glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-foreground flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-rose-brand" />
                  Sessões Recentes
                </h3>
                <button onClick={() => setActiveTab("sessions")} className="text-xs text-rose-brand hover:text-rose-brand/80 flex items-center gap-1">
                  Ver todas <ChevronRight className="w-3 h-3" />
                </button>
              </div>
              <div className="space-y-2">
                {sessions.slice(0, 3).map((s) => (
                  <div key={s.id} className="flex items-center gap-4 p-3 rounded-xl bg-surface-2">
                    <div className="w-7 h-7 rounded-lg bg-rose-brand/10 flex items-center justify-center text-xs font-bold text-rose-brand">
                      {s.sessionNumber}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{s.title}</p>
                      <p className="text-xs text-muted-foreground">{s.objectives.slice(0, 60)}...</p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      s.status === "completed" ? "bg-green-500/10 text-green-400" :
                      s.status === "scheduled" ? "bg-lilac-brand/10 text-lilac-brand" :
                      "bg-muted text-muted-foreground"
                    }`}>
                      {s.status === "completed" ? "Concluída" : s.status === "scheduled" ? "Agendada" : "Pendente"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "sessions" && (
        <div className="space-y-3">
          {sessions.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <Brain className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-30" />
              <p className="text-sm text-muted-foreground">Nenhuma sessão gerada ainda.</p>
              <Link href={`/dashboard/patients/${patientId}/assessment`}>
                <button className="mt-3 bg-rose-brand text-black text-sm font-semibold px-4 py-2 rounded-xl hover:bg-rose-brand/90 transition-colors">
                  Gerar Plano com IA
                </button>
              </Link>
            </div>
          ) : sessions.map((s) => (
            <Link key={s.id} href={`/dashboard/sessions/${s.id}`}>
              <div className="glass-card p-5 cursor-pointer hover:-translate-y-0.5 transition-all duration-200 group flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-brand/20 to-lilac-brand/20 flex items-center justify-center text-sm font-bold text-rose-brand flex-shrink-0">
                  {s.sessionNumber}
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-foreground">{s.title}</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">{s.objectives.slice(0, 80)}...</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium border ${
                    s.status === "completed" ? "bg-green-500/10 text-green-400 border-green-500/20" :
                    s.status === "scheduled" ? "bg-lilac-brand/10 text-lilac-brand border-lilac-brand/20" :
                    "bg-muted text-muted-foreground border-border"
                  }`}>
                    {s.status === "completed" ? "Concluída" : s.status === "scheduled" ? "Agendada" : "Pendente"}
                  </span>
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-rose-brand transition-colors" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {activeTab === "records" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button className="flex items-center gap-2 bg-rose-brand text-black text-sm font-semibold px-4 py-2 rounded-xl hover:bg-rose-brand/90 transition-colors">
              + Nova Anotação
            </button>
          </div>
          {records.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-30" />
              <p className="text-sm text-muted-foreground">Nenhum registro no prontuário.</p>
            </div>
          ) : records.map((r) => (
            <div key={r.id} className="glass-card p-5">
              <div className="flex items-center gap-3 mb-2">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  r.type === "session" ? "bg-rose-brand/10 text-rose-brand" :
                  r.type === "evaluation" ? "bg-lilac-brand/10 text-lilac-brand" :
                  "bg-muted text-muted-foreground"
                }`}>
                  {r.type === "session" ? "Sessão" : r.type === "evaluation" ? "Avaliação" : "Observação"}
                </span>
                <span className="text-xs text-muted-foreground ml-auto">
                  {new Date(r.createdAt).toLocaleDateString("pt-BR")}
                </span>
              </div>
              <h4 className="font-semibold text-foreground">{r.title}</h4>
            </div>
          ))}
        </div>
      )}

      {activeTab === "exercises" && (
        <div className="space-y-4">
          <div className="flex justify-end gap-2">
            <Link href={`/dashboard/patients/${patientId}/exercises`}>
              <button className="flex items-center gap-2 bg-rose-brand text-black text-sm font-semibold px-4 py-2 rounded-xl hover:bg-rose-brand/90 transition-colors">
                <Sparkles className="w-4 h-4" />
                Gerar Exercícios com IA
              </button>
            </Link>
          </div>
          <div className="glass-card p-12 text-center">
            <Dumbbell className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-30" />
            <p className="text-sm text-muted-foreground">Acesse a aba de exercícios para gerar atividades personalizadas.</p>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
