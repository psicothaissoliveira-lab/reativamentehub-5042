import { useEffect, useState } from "react";
import { Link } from "wouter";
import { DashboardLayout } from "../../components/dashboard-layout";
import { api } from "../../lib/api";
import { authClient } from "../../lib/auth";
import {
  Users, Brain, Calendar, DollarSign, TrendingUp,
  ChevronRight, Clock, Activity, Plus, Video
} from "lucide-react";

const MECHANISM_COLORS: Record<string, string> = {
  desorganizacao_cognitiva: "#F4A7B9",
  deficit_atencao: "#C8A4D4",
  interferencia_emocional: "#F2C94C",
  sobrecarga_executiva: "#EB5757",
  fadiga_neural: "#8A8A9E",
  hipervigilancia_corporal: "#6FCF97",
};

const MECHANISM_LABELS: Record<string, string> = {
  desorganizacao_cognitiva: "Desorganização Cognitiva",
  deficit_atencao: "Déficit de Atenção",
  interferencia_emocional: "Interferência Emocional",
  sobrecarga_executiva: "Sobrecarga Executiva",
  fadiga_neural: "Fadiga Neural",
  hipervigilancia_corporal: "Hipervigilância Corporal",
};

export default function DashboardPage() {
  const { data: session } = authClient.useSession();
  const [stats, setStats] = useState<{
    activePatients: number;
    completedSessions: number;
    pendingAppointments: number;
    totalRevenue: number;
  } | null>(null);
  const [recentPatients, setRecentPatients] = useState<{ id: number; name: string; status: string; createdAt: string }[]>([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState<{
    id: number; scheduledAt: string; patientId: number; jitsiRoom: string; modality: string
  }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.api.dashboard.stats.$get();
        const data = await res.json();
        setStats(data.stats);
        setRecentPatients(data.recentPatients as typeof recentPatients);
        setUpcomingAppointments(data.upcomingAppointments as typeof upcomingAppointments);
      } catch (e) {
        // silently fail, show empty state
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const firstName = session?.user?.name?.split(" ")[0] ?? "Profissional";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";

  const statCards = [
    {
      label: "Pacientes Ativos",
      value: stats?.activePatients ?? 0,
      icon: Users,
      color: "#F4A7B9",
      change: "+12%",
    },
    {
      label: "Sessões Realizadas",
      value: stats?.completedSessions ?? 0,
      icon: Brain,
      color: "#C8A4D4",
      change: "+8%",
    },
    {
      label: "Consultas Agendadas",
      value: stats?.pendingAppointments ?? 0,
      icon: Calendar,
      color: "#6FCF97",
      change: "Esta semana",
    },
    {
      label: "Faturamento Total",
      value: `R$ ${(stats?.totalRevenue ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
      icon: DollarSign,
      color: "#F2C94C",
      change: "Este mês",
    },
  ];

  return (
    <DashboardLayout
      title={`${greeting}, ${firstName}`}
      subtitle="Aqui está o resumo da sua prática clínica hoje."
      actions={
        <Link href="/dashboard/patients/new">
          <button className="flex items-center gap-2 bg-rose-brand text-black text-sm font-semibold px-4 py-2 rounded-xl hover:bg-rose-brand/90 transition-colors">
            <Plus className="w-4 h-4" />
            Novo Paciente
          </button>
        </Link>
      }
    >
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {statCards.map((card, i) => (
          <div
            key={i}
            className="glass-card p-5 hover:-translate-y-0.5 transition-transform duration-200"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="flex items-start justify-between mb-4">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: `${card.color}20` }}
              >
                <card.icon className="w-5 h-5" style={{ color: card.color }} />
              </div>
              <span className="text-xs text-muted-foreground">{card.change}</span>
            </div>
            <p className="text-2xl font-bold text-foreground mb-1">{loading ? "—" : card.value}</p>
            <p className="text-xs text-muted-foreground">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent Patients */}
        <div className="xl:col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-bold text-foreground">Pacientes Recentes</h2>
            <Link href="/dashboard/patients">
              <span className="text-xs text-rose-brand hover:text-rose-brand/80 cursor-pointer flex items-center gap-1">
                Ver todos <ChevronRight className="w-3 h-3" />
              </span>
            </Link>
          </div>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-14 rounded-xl shimmer" />)}
            </div>
          ) : recentPatients.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-40" />
              <p className="text-sm text-muted-foreground">Nenhum paciente ainda</p>
              <Link href="/dashboard/patients/new">
                <button className="mt-3 text-xs text-rose-brand hover:text-rose-brand/80 font-semibold cursor-pointer">
                  + Adicionar primeiro paciente
                </button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {recentPatients.map((p) => (
                <Link key={p.id} href={`/dashboard/patients/${p.id}`}>
                  <div className="flex items-center gap-4 p-3 rounded-xl hover:bg-surface-2 transition-colors cursor-pointer group">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rose-brand to-lilac-brand flex items-center justify-center text-sm font-bold text-black flex-shrink-0">
                      {p.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{p.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(p.createdAt).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      p.status === "active"
                        ? "bg-green-500/10 text-green-400"
                        : "bg-muted text-muted-foreground"
                    }`}>
                      {p.status === "active" ? "Ativo" : p.status === "discharged" ? "Alta" : "Inativo"}
                    </span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-rose-brand transition-colors" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* Upcoming appointments */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-foreground text-sm">Próximas Consultas</h2>
              <Link href="/dashboard/schedule">
                <span className="text-xs text-rose-brand cursor-pointer">Ver agenda</span>
              </Link>
            </div>
            {loading ? (
              <div className="space-y-2">
                {[1, 2].map(i => <div key={i} className="h-12 rounded-xl shimmer" />)}
              </div>
            ) : upcomingAppointments.length === 0 ? (
              <div className="text-center py-6">
                <Calendar className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-40" />
                <p className="text-xs text-muted-foreground">Sem consultas agendadas</p>
              </div>
            ) : (
              <div className="space-y-2">
                {upcomingAppointments.map((apt) => (
                  <div key={apt.id} className="flex items-center gap-3 p-3 rounded-xl bg-surface-2">
                    <div className="w-8 h-8 rounded-lg bg-rose-brand/10 flex items-center justify-center flex-shrink-0">
                      <Clock className="w-4 h-4 text-rose-brand" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-foreground">
                        {new Date(apt.scheduledAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {new Date(apt.scheduledAt).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                    {apt.jitsiRoom && (
                      <Link href={`/dashboard/video/${apt.jitsiRoom}`}>
                        <div className="w-7 h-7 rounded-lg bg-lilac-brand/10 flex items-center justify-center cursor-pointer hover:bg-lilac-brand/20 transition-colors">
                          <Video className="w-3.5 h-3.5 text-lilac-brand" />
                        </div>
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick actions */}
          <div className="glass-card p-6">
            <h2 className="font-bold text-foreground text-sm mb-4">Ações Rápidas</h2>
            <div className="space-y-2">
              {[
                { label: "Novo paciente", href: "/dashboard/patients/new", icon: Users },
                { label: "Agendar consulta", href: "/dashboard/schedule", icon: Calendar },
                { label: "Iniciar videochamada", href: "/dashboard/video", icon: Video },
                { label: "Ver financeiro", href: "/dashboard/finance", icon: DollarSign },
              ].map(({ label, href, icon: Icon }, i) => (
                <Link key={i} href={href}>
                  <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-2 transition-colors cursor-pointer group">
                    <div className="w-7 h-7 rounded-lg bg-rose-brand/10 flex items-center justify-center">
                      <Icon className="w-3.5 h-3.5 text-rose-brand" />
                    </div>
                    <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">{label}</span>
                    <ChevronRight className="w-3 h-3 text-muted-foreground ml-auto group-hover:text-rose-brand transition-colors" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
