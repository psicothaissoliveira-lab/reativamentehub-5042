import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { DashboardLayout } from "../../../components/dashboard-layout";
import {
  ArrowLeft, Plus, MessageCircle, CheckCircle2, Loader2,
  AlertCircle, Package, Banknote, CreditCard, X, ChevronDown,
  Clock, TrendingUp, Trash2
} from "lucide-react";

const fmt = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

const fmtDate = (d: Date | string | null) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("pt-BR");
};

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  paid: "bg-green-500/10 text-green-400 border-green-500/20",
  overdue: "bg-red-500/10 text-red-400 border-red-500/20",
  cancelled: "bg-surface text-muted-foreground border-border",
};
const STATUS_LABEL: Record<string, string> = {
  pending: "Pendente",
  paid: "Pago",
  overdue: "Vencido",
  cancelled: "Cancelado",
};

// Protocolos predefinidos
const PRESETS = [
  { label: "Protocolo Essencial — 6 sessões", totalAmount: 720, totalInstallments: 6 },
  { label: "Protocolo Avançado — 8 sessões", totalAmount: 960, totalInstallments: 8 },
  { label: "Protocolo Intensivo — 10 sessões", totalAmount: 1400, totalInstallments: 10 },
  { label: "Personalizado", totalAmount: 0, totalInstallments: 1 },
];

type Pkg = {
  id: number;
  description: string;
  totalAmount: number;
  totalInstallments: number;
  paidInstallments: number;
  status: string;
  createdAt: string | null;
};

type Inst = {
  id: number;
  packageId: number;
  installmentNumber: number;
  amount: number;
  status: string;
  paymentMethod: string | null;
  dueAt: string | null;
  paidAt: string | null;
  infinitypayLink?: string | null;
};

type Patient = { id: number; name: string; phone: string | null };

export default function PatientFinancePage() {
  const [, navigate] = useLocation();
  // Get patient ID from URL
  const patientId = window.location.pathname.split("/")[3];

  const [patient, setPatient] = useState<Patient | null>(null);
  const [packages, setPackages] = useState<Pkg[]>([]);
  const [installments, setInstallments] = useState<Inst[]>([]);
  const [pixKey, setPixKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [charging, setCharging] = useState<number | null>(null);
  const [markingPaid, setMarkingPaid] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);
  const [expandedPkg, setExpandedPkg] = useState<number | null>(null);
  const [deletingInst, setDeletingInst] = useState<number | null>(null);
  const [confirmDeleteInst, setConfirmDeleteInst] = useState<number | null>(null);
  const [deletingPkg, setDeletingPkg] = useState<number | null>(null);
  const [confirmDeletePkg, setConfirmDeletePkg] = useState<number | null>(null);

  const [form, setForm] = useState({
    description: "",
    totalAmount: "",
    totalInstallments: "1",
    firstDueAt: new Date().toISOString().split("T")[0],
  });

  const token = () => localStorage.getItem("rm_bearer_token") ?? "";

  useEffect(() => { load(); }, [patientId]);

  async function load() {
    setLoading(true);
    try {
      const [patRes, finRes, dashRes] = await Promise.all([
        fetch(`/api/patients/${patientId}`, { headers: { Authorization: `Bearer ${token()}` } }),
        fetch(`/api/finance/packages/patient/${patientId}`, { headers: { Authorization: `Bearer ${token()}` } }),
        fetch(`/api/finance/dashboard`, { headers: { Authorization: `Bearer ${token()}` } }),
      ]);
      if (patRes.ok) {
        const d = await patRes.json() as any;
        setPatient(d.patient);
      }
      if (finRes.ok) {
        const d = await finRes.json() as any;
        setPackages(d.packages ?? []);
        setInstallments(d.installments ?? []);
        if (d.packages?.length > 0) setExpandedPkg(d.packages[0].id);
      }
      if (dashRes.ok) {
        const d = await dashRes.json() as any;
        setPixKey(d.pixKey ?? "");
      }
    } finally {
      setLoading(false);
    }
  }

  function showToast(msg: string, type: "ok" | "err" = "ok") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  function applyPreset(preset: typeof PRESETS[0]) {
    if (preset.label === "Personalizado") {
      setForm(f => ({ ...f, description: "" }));
    } else {
      setForm(f => ({
        ...f,
        description: preset.label,
        totalAmount: String(preset.totalAmount),
        totalInstallments: String(preset.totalInstallments),
      }));
    }
  }

  async function createPackage() {
    if (!form.description || !form.totalAmount) return;
    setSaving(true);
    try {
      const res = await fetch("/api/finance/packages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token()}`,
        },
        body: JSON.stringify({
          patientId: Number(patientId),
          description: form.description,
          totalAmount: parseFloat(form.totalAmount),
          totalInstallments: parseInt(form.totalInstallments),
          firstDueAt: form.firstDueAt,
        }),
      });
      if (!res.ok) throw new Error("Erro ao criar pacote");
      setShowModal(false);
      setForm({ description: "", totalAmount: "", totalInstallments: "1", firstDueAt: new Date().toISOString().split("T")[0] });
      showToast("Pacote criado com sucesso!");
      await load();
    } catch {
      showToast("Erro ao criar pacote.", "err");
    } finally {
      setSaving(false);
    }
  }

  async function charge(inst: Inst) {
    setCharging(inst.id);
    try {
      const res = await fetch(`/api/finance/installments/${inst.id}/charge`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token()}` },
      });
      if (!res.ok) throw new Error();
      const d = await res.json() as any;
      if (d.whatsappUrl) {
        window.open(d.whatsappUrl, "_blank");
        showToast("WhatsApp aberto com a cobrança!");
      } else {
        showToast("Sem telefone cadastrado para esse paciente.", "err");
      }
      await load();
    } catch {
      showToast("Erro ao gerar cobrança.", "err");
    } finally {
      setCharging(null);
    }
  }

  async function markPaid(id: number) {
    setMarkingPaid(id);
    try {
      const res = await fetch(`/api/finance/installments/${id}/paid`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token()}`,
        },
        body: JSON.stringify({ paymentMethod: "pix" }),
      });
      if (!res.ok) throw new Error();
      showToast("Parcela marcada como paga!");
      await load();
    } catch {
      showToast("Erro ao marcar como pago.", "err");
    } finally {
      setMarkingPaid(null);
    }
  }

  async function deleteInstallment(id: number) {
    setDeletingInst(id);
    try {
      const res = await fetch(`/api/finance/installments/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token()}` },
      });
      if (!res.ok) throw new Error();
      showToast("Parcela apagada.");
      setConfirmDeleteInst(null);
      await load();
    } catch {
      showToast("Erro ao apagar parcela.", "err");
    } finally {
      setDeletingInst(null);
    }
  }

  async function deletePackage(id: number) {
    setDeletingPkg(id);
    try {
      const res = await fetch(`/api/finance/packages/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token()}` },
      });
      if (!res.ok) throw new Error();
      showToast("Pacote apagado.");
      setConfirmDeletePkg(null);
      await load();
    } catch {
      showToast("Erro ao apagar pacote.", "err");
    } finally {
      setDeletingPkg(null);
    }
  }

  // Stats por paciente
  const totalPaid = installments.filter(i => i.status === "paid").reduce((s, i) => s + i.amount, 0);
  const totalPending = installments.filter(i => i.status === "pending" || i.status === "overdue").reduce((s, i) => s + i.amount, 0);

  return (
    <DashboardLayout
      title={patient ? `Financeiro — ${patient.name}` : "Financeiro"}
      subtitle="Pacotes de pagamento e parcelas"
      actions={
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(`/dashboard/patients/${patientId}`)}
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Ficha
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-rose-brand text-white text-sm font-semibold rounded-xl hover:bg-rose-brand/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Novo Pacote
          </button>
        </div>
      }
    >
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2 ${
          toast.type === "ok"
            ? "bg-green-500/20 text-green-400 border border-green-500/30"
            : "bg-red-500/20 text-red-400 border border-red-500/30"
        }`}>
          {toast.type === "ok" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {toast.msg}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-60">
          <Loader2 className="w-6 h-6 animate-spin text-rose-brand" />
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-surface-2 rounded-2xl p-5 border border-border">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-green-400" />
                <span className="text-xs text-muted-foreground">Total pago</span>
              </div>
              <p className="text-2xl font-bold text-green-400">{fmt(totalPaid)}</p>
            </div>
            <div className="bg-surface-2 rounded-2xl p-5 border border-border">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4 text-yellow-400" />
                <span className="text-xs text-muted-foreground">A receber</span>
              </div>
              <p className="text-2xl font-bold text-yellow-400">{fmt(totalPending)}</p>
            </div>
            <div className="bg-surface-2 rounded-2xl p-5 border border-border">
              <div className="flex items-center gap-2 mb-2">
                <Package className="w-4 h-4 text-[var(--rose-brand)]" />
                <span className="text-xs text-muted-foreground">Pacotes ativos</span>
              </div>
              <p className="text-2xl font-bold text-foreground">
                {packages.filter(p => p.status === "active").length}
              </p>
            </div>
          </div>

          {/* PIX */}
          {pixKey && (
            <div className="mb-5 flex items-center gap-3 px-4 py-3 bg-surface-2 rounded-xl border border-border text-sm text-muted-foreground">
              <Banknote className="w-4 h-4 text-green-400 shrink-0" />
              <span>Chave Pix: <span className="font-mono text-foreground">{pixKey}</span></span>
            </div>
          )}

          {/* Packages */}
          {packages.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground">
              <Package className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Nenhum pacote de pagamento criado ainda.</p>
              <button
                onClick={() => setShowModal(true)}
                className="mt-4 px-4 py-2 bg-rose-brand text-white text-sm font-semibold rounded-xl hover:bg-rose-brand/90 transition-colors"
              >
                Criar primeiro pacote
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {packages.map(pkg => {
                const pkgInst = installments.filter(i => i.packageId === pkg.id);
                const isExpanded = expandedPkg === pkg.id;

                return (
                  <div key={pkg.id} className="bg-surface-2 rounded-2xl border border-border overflow-hidden">
                    {/* Package header */}
                    <button
                      onClick={() => setExpandedPkg(isExpanded ? null : pkg.id)}
                      className="w-full flex items-center justify-between px-5 py-4 hover:bg-surface/40 transition-colors"
                    >
                      <div className="flex items-center gap-3 text-left">
                        <div className={`w-2 h-2 rounded-full shrink-0 ${
                          pkg.status === "completed" ? "bg-green-400" :
                          pkg.status === "active" ? "bg-rose-brand" : "bg-muted-foreground"
                        }`} />
                        <div>
                          <p className="text-sm font-semibold text-foreground">{pkg.description}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {fmt(pkg.totalAmount)} · {pkg.paidInstallments}/{pkg.totalInstallments} parcelas pagas
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-xs px-2 py-1 rounded-lg border font-medium ${
                          pkg.status === "completed"
                            ? "bg-green-500/10 text-green-400 border-green-500/20"
                            : pkg.status === "active"
                            ? "bg-rose-brand/10 text-rose-brand border-rose-brand/20"
                            : "border-border text-muted-foreground"
                        }`}>
                          {pkg.status === "completed" ? "Concluído" : pkg.status === "active" ? "Ativo" : "Cancelado"}
                        </span>
                        {/* Botão apagar pacote */}
                        {confirmDeletePkg === pkg.id ? (
                          <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                            <span className="text-xs text-red-400">Apagar tudo?</span>
                            <button
                              onClick={() => deletePackage(pkg.id)}
                              disabled={deletingPkg === pkg.id}
                              className="text-xs px-2 py-1 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors"
                            >
                              {deletingPkg === pkg.id ? <Loader2 className="w-3 h-3 animate-spin" /> : "Confirmar"}
                            </button>
                            <button
                              onClick={() => setConfirmDeletePkg(null)}
                              className="text-xs px-2 py-1 text-muted-foreground hover:text-foreground"
                            >
                              Não
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={e => { e.stopPropagation(); setConfirmDeletePkg(pkg.id); }}
                            className="p-1.5 text-muted-foreground hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-colors"
                            title="Apagar pacote"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                      </div>
                    </button>

                    {/* Installments */}
                    {isExpanded && (
                      <div className="border-t border-border">
                        {pkgInst.map(inst => (
                          <div key={inst.id} className="flex items-center justify-between px-5 py-3.5 border-b border-border last:border-0 hover:bg-surface/30 transition-colors">
                            <div className="flex items-center gap-4">
                              <span className="text-xs font-mono text-muted-foreground w-16">
                                {inst.installmentNumber}/{pkg.totalInstallments}
                              </span>
                              <div>
                                <p className="text-sm font-semibold text-foreground">{fmt(inst.amount)}</p>
                                <p className="text-xs text-muted-foreground">
                                  Vence {fmtDate(inst.dueAt)}
                                  {inst.status === "paid" && inst.paidAt && ` · Pago em ${fmtDate(inst.paidAt)}`}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`text-xs px-2 py-1 rounded-lg border font-medium ${STATUS_STYLE[inst.status] ?? ""}`}>
                                {STATUS_LABEL[inst.status] ?? inst.status}
                              </span>
                              {(inst.status === "pending" || inst.status === "overdue") && (
                                <>
                                  <button
                                    onClick={() => charge(inst)}
                                    disabled={charging === inst.id}
                                    className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 bg-[#25D366]/10 text-[#25D366] rounded-lg hover:bg-[#25D366]/20 transition-colors disabled:opacity-50"
                                  >
                                    {charging === inst.id ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <MessageCircle className="w-3 h-3" />
                                    )}
                                    Cobrar via WhatsApp
                                  </button>
                                  <button
                                    onClick={() => markPaid(inst.id)}
                                    disabled={markingPaid === inst.id}
                                    className="flex items-center gap-1 text-xs px-2.5 py-1.5 bg-green-500/10 text-green-400 rounded-lg hover:bg-green-500/20 transition-colors disabled:opacity-50"
                                  >
                                    {markingPaid === inst.id ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <CheckCircle2 className="w-3 h-3" />
                                    )}
                                    Marcar pago
                                  </button>
                                </>
                              )}
                              {inst.status === "paid" && (
                                <span className="flex items-center gap-1 text-xs text-green-400">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  {inst.paymentMethod === "credit_card" ? "Cartão" : "Pix"}
                                </span>
                              )}
                              {/* Apagar parcela */}
                              {confirmDeleteInst === inst.id ? (
                                <div className="flex items-center gap-1">
                                  <span className="text-xs text-red-400">Apagar?</span>
                                  <button
                                    onClick={() => deleteInstallment(inst.id)}
                                    disabled={deletingInst === inst.id}
                                    className="text-xs px-2 py-1 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors"
                                  >
                                    {deletingInst === inst.id ? <Loader2 className="w-3 h-3 animate-spin" /> : "Sim"}
                                  </button>
                                  <button
                                    onClick={() => setConfirmDeleteInst(null)}
                                    className="text-xs px-2 py-1 text-muted-foreground hover:text-foreground"
                                  >
                                    Não
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setConfirmDeleteInst(inst.id)}
                                  className="p-1.5 text-muted-foreground hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-colors"
                                  title="Apagar parcela"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Modal — Criar Pacote */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-surface-2 rounded-2xl border border-border w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-foreground">Novo Pacote de Pagamento</h3>
              <button onClick={() => setShowModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Presets */}
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-2">Protocolo</label>
                <div className="grid grid-cols-2 gap-2">
                  {PRESETS.map(p => (
                    <button
                      key={p.label}
                      onClick={() => applyPreset(p)}
                      className={`text-left px-3 py-2.5 rounded-xl border text-xs transition-colors ${
                        form.description === p.label
                          ? "border-rose-brand bg-rose-brand/10 text-foreground"
                          : "border-border text-muted-foreground hover:text-foreground hover:border-border/80"
                      }`}
                    >
                      <span className="font-medium block">
                        {p.label === "Personalizado" ? "Personalizado" : p.label.split("—")[0]}
                      </span>
                      {p.totalAmount > 0 && (
                        <span className="text-[11px] opacity-70">{fmt(p.totalAmount)} · {p.totalInstallments}x</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Descrição</label>
                <input
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Ex: Protocolo Avançado — 8 sessões"
                  className="w-full px-4 py-2.5 bg-surface rounded-xl border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-rose-brand/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Valor Total (R$)</label>
                  <input
                    type="number"
                    value={form.totalAmount}
                    onChange={e => setForm(f => ({ ...f, totalAmount: e.target.value }))}
                    placeholder="0,00"
                    className="w-full px-4 py-2.5 bg-surface rounded-xl border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-rose-brand/50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Parcelas</label>
                  <input
                    type="number"
                    min="1"
                    max="24"
                    value={form.totalInstallments}
                    onChange={e => setForm(f => ({ ...f, totalInstallments: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-surface rounded-xl border border-border text-sm text-foreground focus:outline-none focus:border-rose-brand/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Vencimento da 1ª parcela</label>
                <input
                  type="date"
                  value={form.firstDueAt}
                  onChange={e => setForm(f => ({ ...f, firstDueAt: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-surface rounded-xl border border-border text-sm text-foreground focus:outline-none focus:border-rose-brand/50"
                />
              </div>

              {form.totalAmount && form.totalInstallments && Number(form.totalInstallments) > 0 && (
                <div className="px-4 py-3 bg-surface rounded-xl border border-border text-xs text-muted-foreground">
                  Valor por parcela:{" "}
                  <span className="font-semibold text-foreground">
                    {fmt(parseFloat(form.totalAmount || "0") / parseInt(form.totalInstallments || "1"))}
                  </span>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-border text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={createPackage}
                  disabled={saving || !form.description || !form.totalAmount}
                  className="flex-1 py-2.5 bg-rose-brand text-white text-sm font-semibold rounded-xl hover:bg-rose-brand/90 transition-colors disabled:opacity-50"
                >
                  {saving ? "Criando..." : "Criar Pacote"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
