import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { DashboardLayout } from "../../components/dashboard-layout";
import {
  Calendar, Plus, ChevronLeft, ChevronRight, Clock,
  User, Video, MapPin, Loader2, X, CheckCircle2, AlertCircle
} from "lucide-react";

interface Appointment {
  id: number;
  patientId: number;
  patientName?: string;
  scheduledAt: string;
  duration: number;
  modality: string;
  status: string;
  jitsiRoom: string | null;
  notes: string | null;
}

interface NewAppt {
  patientId: string;
  scheduledAt: string;
  duration: number;
  modality: string;
  notes: string;
}

const WEEK_DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

const STATUS_STYLE: Record<string, string> = {
  scheduled: "bg-lilac-brand/10 text-lilac-brand border-lilac-brand/20",
  confirmed: "bg-green-500/10 text-green-400 border-green-500/20",
  completed: "bg-surface text-muted-foreground border-border",
  cancelled: "bg-red-500/10 text-red-400 border-red-500/20",
  no_show: "bg-orange-500/10 text-orange-400 border-orange-500/20",
};
const STATUS_LABEL: Record<string, string> = {
  scheduled: "Agendado",
  confirmed: "Confirmado",
  completed: "Concluído",
  cancelled: "Cancelado",
  no_show: "Falta",
};

export default function Schedule() {
  const [, navigate] = useLocation();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<{ id: number; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [form, setForm] = useState<NewAppt>({
    patientId: "",
    scheduledAt: "",
    duration: 50,
    modality: "online",
    notes: "",
  });

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const token = localStorage.getItem("rm_bearer_token") ?? "";
      const [apptRes, patRes] = await Promise.all([
        fetch("/api/appointments", { headers: { Authorization: `Bearer ${token}` } }),
        fetch("/api/patients", { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      if (apptRes.ok) {
        const d = await apptRes.json() as any;
        setAppointments(d.appointments || []);
      }
      if (patRes.ok) {
        const d = await patRes.json() as any;
        setPatients(d.patients || []);
      }
    } finally {
      setLoading(false);
    }
  }

  async function createAppointment() {
    setSaving(true);
    setSaveError("");
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("rm_bearer_token") ?? ""}`,
        },
        body: JSON.stringify({ ...form, patientId: Number(form.patientId) }),
      });
      if (!res.ok) throw new Error("Falha ao criar agendamento");
      setShowModal(false);
      setForm({ patientId: "", scheduledAt: "", duration: 50, modality: "online", notes: "" });
      await loadData();
    } catch (e: any) {
      setSaveError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(id: number, status: string) {
    await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("rm_bearer_token") ?? ""}`,
      },
      body: JSON.stringify({ status }),
    });
    setAppointments(prev => prev.map(a => a.id === id ? { ...a, status } : a));
  }

  // Calendar grid
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarCells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const apptsByDay: Record<number, Appointment[]> = {};
  appointments.forEach(a => {
    const d = new Date(a.scheduledAt);
    if (d.getFullYear() === year && d.getMonth() === month) {
      const day = d.getDate();
      if (!apptsByDay[day]) apptsByDay[day] = [];
      apptsByDay[day].push(a);
    }
  });

  const today = new Date();
  const todayAppts = appointments
    .filter(a => {
      const d = new Date(a.scheduledAt);
      return d.toDateString() === today.toDateString();
    })
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());

  const upcomingAppts = appointments
    .filter(a => new Date(a.scheduledAt) > new Date() && a.status === "scheduled")
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
    .slice(0, 8);

  return (
    <DashboardLayout
      title="Agenda"
      subtitle="Gerencie seus agendamentos"
      actions={
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-rose-brand text-white text-sm font-semibold rounded-xl hover:bg-rose-brand/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Novo Agendamento
        </button>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-6 h-6 animate-spin text-rose-brand" />
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-6">
          {/* Calendar */}
          <div className="col-span-2 bg-surface-2 rounded-2xl border border-border p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-semibold text-foreground">
                {MONTHS[month]} {year}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentDate(new Date(year, month - 1))}
                  className="w-8 h-8 rounded-lg border border-border flex items-center justify-center hover:border-rose-brand/40 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4 text-muted-foreground" />
                </button>
                <button
                  onClick={() => setCurrentDate(new Date())}
                  className="px-3 py-1.5 text-xs font-medium text-rose-brand border border-rose-brand/30 rounded-lg hover:bg-rose-brand/10 transition-colors"
                >
                  Hoje
                </button>
                <button
                  onClick={() => setCurrentDate(new Date(year, month + 1))}
                  className="w-8 h-8 rounded-lg border border-border flex items-center justify-center hover:border-rose-brand/40 transition-colors"
                >
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-2">
              {WEEK_DAYS.map(d => (
                <div key={d} className="text-xs text-muted-foreground text-center py-1 font-medium">{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((day, i) => {
                const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
                const dayAppts = day ? apptsByDay[day] || [] : [];
                return (
                  <div
                    key={i}
                    className={`min-h-14 p-1.5 rounded-lg ${day ? "hover:bg-surface cursor-pointer" : ""} ${isToday ? "bg-rose-brand/10 ring-1 ring-rose-brand/30" : ""}`}
                  >
                    {day && (
                      <>
                        <span className={`text-xs font-medium ${isToday ? "text-rose-brand" : "text-muted-foreground"}`}>
                          {day}
                        </span>
                        <div className="space-y-0.5 mt-1">
                          {dayAppts.slice(0, 2).map(a => (
                            <div
                              key={a.id}
                              className={`text-[10px] px-1 py-0.5 rounded truncate ${STATUS_STYLE[a.status] ?? "bg-surface-2 text-muted-foreground"}`}
                            >
                              {new Date(a.scheduledAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                            </div>
                          ))}
                          {dayAppts.length > 2 && (
                            <span className="text-[10px] text-muted-foreground">+{dayAppts.length - 2}</span>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sidebar: today + upcoming */}
          <div className="space-y-4">
            <div className="bg-surface-2 rounded-2xl border border-border p-5">
              <h3 className="font-semibold text-foreground text-sm mb-4">Hoje</h3>
              {todayAppts.length === 0 ? (
                <p className="text-xs text-muted-foreground">Nenhum agendamento hoje.</p>
              ) : (
                <div className="space-y-2">
                  {todayAppts.map(a => (
                    <div key={a.id} className="p-3 rounded-xl bg-surface border border-border space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-xs font-medium text-foreground">{a.patientName || `Paciente #${a.patientId}`}</p>
                          <div className="flex items-center gap-1.5 mt-1">
                            <Clock className="w-3 h-3 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">
                              {new Date(a.scheduledAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} • {a.duration}min
                            </span>
                          </div>
                        </div>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-md border font-medium ${STATUS_STYLE[a.status]}`}>
                          {STATUS_LABEL[a.status]}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {a.modality === "online" && a.jitsiRoom ? (
                          <button
                            onClick={() => navigate(`/dashboard/video?room=${a.jitsiRoom}`)}
                            className="flex items-center gap-1 text-[10px] px-2 py-1 bg-lilac-brand/10 text-lilac-brand rounded-lg hover:bg-lilac-brand/20 transition-colors"
                          >
                            <Video className="w-3 h-3" /> Entrar
                          </button>
                        ) : (
                          <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                            <MapPin className="w-3 h-3" /> Presencial
                          </span>
                        )}
                        {a.status === "scheduled" && (
                          <button
                            onClick={() => updateStatus(a.id, "completed")}
                            className="text-[10px] px-2 py-1 bg-green-500/10 text-green-400 rounded-lg hover:bg-green-500/20 transition-colors"
                          >
                            Concluir
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-surface-2 rounded-2xl border border-border p-5">
              <h3 className="font-semibold text-foreground text-sm mb-4">Próximos</h3>
              {upcomingAppts.length === 0 ? (
                <p className="text-xs text-muted-foreground">Sem agendamentos futuros.</p>
              ) : (
                <div className="space-y-2">
                  {upcomingAppts.map(a => (
                    <div key={a.id} className="flex items-center justify-between p-2.5 rounded-xl bg-surface">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-surface-2 flex items-center justify-center">
                          <User className="w-3.5 h-3.5 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-foreground truncate max-w-28">
                            {a.patientName || `#${a.patientId}`}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {new Date(a.scheduledAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} {" "}
                            {new Date(a.scheduledAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                      </div>
                      {a.modality === "online" ? (
                        <Video className="w-3.5 h-3.5 text-lilac-brand" />
                      ) : (
                        <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* New appointment modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-surface-2 rounded-2xl border border-border w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-foreground">Novo Agendamento</h3>
              <button onClick={() => setShowModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Paciente</label>
                <select
                  value={form.patientId}
                  onChange={e => setForm(f => ({ ...f, patientId: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-surface rounded-xl border border-border text-sm text-foreground focus:outline-none focus:border-rose-brand/50"
                >
                  <option value="">Selecionar paciente...</option>
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Data e Hora</label>
                <input
                  type="datetime-local"
                  value={form.scheduledAt}
                  onChange={e => setForm(f => ({ ...f, scheduledAt: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-surface rounded-xl border border-border text-sm text-foreground focus:outline-none focus:border-rose-brand/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Duração (min)</label>
                  <select
                    value={form.duration}
                    onChange={e => setForm(f => ({ ...f, duration: Number(e.target.value) }))}
                    className="w-full px-4 py-2.5 bg-surface rounded-xl border border-border text-sm text-foreground focus:outline-none focus:border-rose-brand/50"
                  >
                    <option value={30}>30 min</option>
                    <option value={50}>50 min</option>
                    <option value={60}>60 min</option>
                    <option value={90}>90 min</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Modalidade</label>
                  <select
                    value={form.modality}
                    onChange={e => setForm(f => ({ ...f, modality: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-surface rounded-xl border border-border text-sm text-foreground focus:outline-none focus:border-rose-brand/50"
                  >
                    <option value="online">Online</option>
                    <option value="presencial">Presencial</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Observações</label>
                <textarea
                  value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  rows={2}
                  className="w-full px-4 py-2.5 bg-surface rounded-xl border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-rose-brand/50 resize-none"
                />
              </div>

              {saveError && (
                <p className="text-red-400 text-xs flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" /> {saveError}
                </p>
              )}

              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl border border-border text-sm text-muted-foreground hover:text-foreground transition-colors">
                  Cancelar
                </button>
                <button
                  onClick={createAppointment}
                  disabled={saving || !form.patientId || !form.scheduledAt}
                  className="flex-1 py-2.5 bg-rose-brand text-white text-sm font-semibold rounded-xl hover:bg-rose-brand/90 transition-colors disabled:opacity-50"
                >
                  {saving ? "Salvando..." : "Agendar"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
