import { useEffect, useState } from "react";
import { Link } from "wouter";
import { DashboardLayout } from "../../../components/dashboard-layout";
import { api } from "../../../lib/api";
import { Users, Plus, Search, ChevronRight, Phone, Mail, Activity } from "lucide-react";

type Patient = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  status: string;
  createdAt: string;
};

const STATUS_LABELS: Record<string, { label: string; class: string }> = {
  active: { label: "Ativo", class: "bg-green-500/10 text-green-400 border-green-500/20" },
  inactive: { label: "Inativo", class: "bg-muted text-muted-foreground border-border" },
  discharged: { label: "Alta", class: "bg-lilac-brand/10 text-lilac-brand border-lilac-brand/20" },
};

export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.api.patients.$get();
        const data = await res.json();
        setPatients(data.patients as Patient[]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtered = patients.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout
      title="Pacientes"
      subtitle={`${patients.length} pacientes cadastrados`}
      actions={
        <Link href="/dashboard/patients/new">
          <button className="flex items-center gap-2 bg-rose-brand text-black text-sm font-semibold px-4 py-2 rounded-xl hover:bg-rose-brand/90 transition-colors">
            <Plus className="w-4 h-4" />
            Novo Paciente
          </button>
        </Link>
      }
    >
      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Buscar por nome ou email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-surface-2 border border-border rounded-xl pl-11 pr-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-rose-brand transition-colors max-w-md"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-40 rounded-2xl shimmer" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 glass-card">
          <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-30" />
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {search ? "Nenhum paciente encontrado" : "Nenhum paciente ainda"}
          </h3>
          <p className="text-muted-foreground text-sm mb-6">
            {search ? "Tente outro termo de busca" : "Comece adicionando seu primeiro paciente"}
          </p>
          {!search && (
            <Link href="/dashboard/patients/new">
              <button className="bg-rose-brand text-black font-semibold px-6 py-2.5 rounded-xl text-sm hover:bg-rose-brand/90 transition-colors">
                + Adicionar Paciente
              </button>
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((patient) => {
            const statusInfo = STATUS_LABELS[patient.status] ?? STATUS_LABELS.active;
            return (
              <Link key={patient.id} href={`/dashboard/patients/${patient.id}`}>
                <div className="glass-card p-5 cursor-pointer hover:-translate-y-1 transition-all duration-200 group">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-brand to-lilac-brand flex items-center justify-center text-lg font-bold text-black flex-shrink-0">
                      {patient.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-foreground truncate">{patient.name}</h3>
                      <span className={`inline-flex mt-1 items-center text-[10px] font-semibold px-2 py-0.5 rounded-full border ${statusInfo.class}`}>
                        {statusInfo.label}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {patient.email && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Mail className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{patient.email}</span>
                      </div>
                    )}
                    {patient.phone && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Phone className="w-3 h-3 flex-shrink-0" />
                        <span>{patient.phone}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Activity className="w-3 h-3 flex-shrink-0" />
                      <span>Desde {new Date(patient.createdAt).toLocaleDateString("pt-BR")}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-end mt-4 pt-3 border-t border-border">
                    <span className="text-xs text-rose-brand group-hover:text-rose-brand/80 flex items-center gap-1 font-medium transition-colors">
                      Ver prontuário <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
