import { useState } from "react";
import { useLocation } from "wouter";
import { DashboardLayout } from "../../../components/dashboard-layout";
import { api } from "../../../lib/api";
import { ArrowLeft, User, Save } from "lucide-react";

const inputClass = "w-full bg-surface-2 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-rose-brand transition-colors";
const labelClass = "text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2";

export default function NewPatientPage() {
  const [, navigate] = useLocation();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    birthDate: "",
    gender: "",
    occupation: "",
    emergencyContact: "",
    notes: "",
  });

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.api.patients.$post({ json: form });
      const data = await res.json();
      navigate(`/dashboard/patients/${data.patient.id}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout
      title="Novo Paciente"
      subtitle="Cadastre um novo paciente na plataforma"
      actions={
        <button onClick={() => navigate("/dashboard/patients")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" /> Voltar
        </button>
      }
    >
      <div className="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 rounded-lg bg-rose-brand/10 flex items-center justify-center">
                <User className="w-4 h-4 text-rose-brand" />
              </div>
              <h2 className="font-bold text-foreground">Dados Pessoais</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className={labelClass}>Nome Completo <span className="text-rose-brand">*</span></label>
                <input type="text" value={form.name} onChange={set("name")} placeholder="Nome do paciente" required className={inputClass} />
              </div>

              <div>
                <label className={labelClass}>Email</label>
                <input type="email" value={form.email} onChange={set("email")} placeholder="email@exemplo.com" className={inputClass} />
              </div>

              <div>
                <label className={labelClass}>Telefone</label>
                <input type="text" value={form.phone} onChange={set("phone")} placeholder="(11) 99999-9999" className={inputClass} />
              </div>

              <div>
                <label className={labelClass}>Data de Nascimento</label>
                <input type="date" value={form.birthDate} onChange={set("birthDate")} className={inputClass} />
              </div>

              <div>
                <label className={labelClass}>Gênero</label>
                <select value={form.gender} onChange={set("gender")} className={inputClass}>
                  <option value="">Selecionar</option>
                  <option value="feminino">Feminino</option>
                  <option value="masculino">Masculino</option>
                  <option value="nao_binario">Não binário</option>
                  <option value="prefiro_nao_dizer">Prefiro não dizer</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Ocupação</label>
                <input type="text" value={form.occupation} onChange={set("occupation")} placeholder="Profissão do paciente" className={inputClass} />
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>Contato de Emergência</label>
                <input type="text" value={form.emergencyContact} onChange={set("emergencyContact")} placeholder="Nome e telefone" className={inputClass} />
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>Observações Iniciais</label>
                <textarea value={form.notes} onChange={set("notes")} placeholder="Anotações importantes sobre o paciente..." rows={3} className={`${inputClass} resize-none`} />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 bg-rose-brand text-black font-semibold px-6 py-3 rounded-xl hover:bg-rose-brand/90 transition-all duration-200 disabled:opacity-50"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
            ) : (
              <><Save className="w-4 h-4" /> Cadastrar Paciente</>
            )}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
