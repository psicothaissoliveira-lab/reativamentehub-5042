import { useState, useEffect } from "react";
import { Link } from "wouter";
import { DashboardLayout } from "../../components/dashboard-layout";
import {
  TrendingUp, Clock, AlertCircle, Loader2, MessageCircle,
  CheckCircle2, CreditCard, ChevronRight, X, Banknote, Package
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

type Installment = {
  id: number;
  packageId: number;
  patientId: number;
  patientName: string;
  patientPhone: string;
  packageDescription: string;
  installmentNumber: number;
  totalInstallments: number;
  amount: number;
  status: string;
  paymentMethod: string | null;
  dueAt: string | null;
  paidAt: string | null;
  infinitypayLink?: string | null;
};

type DashData = {
  paidThisMonth: number;
  pendingTotal: number;
  overdueCount: number;
  installments: Installment[];
  pixKey: string;
};

export default function Finance() {
  const [data, setData] = useState<DashData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const [charging, setCharging] = useState<number | null>(null);
  const [markingPaid, setMarkingPaid] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);

  const token = () => localStorage.getItem("rm_bearer_token") ?? "";

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/finance/dashboard", {
        headers: { Authorization: `Bearer ${token()}` },
      });
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }

  function showToast(msg: string, type: "ok" | "err" = "ok") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  async function charge(inst: Installment) {
    setCharging(inst.id);
    try {
      const res = await fetch(`/api/finance/installments/${inst.id}/charge`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token()}` },
      });
      if (!res.ok) throw new Error("Erro ao gerar link");
      const d = await res.json() as any;
      if (d.whatsappUrl) {
        window.open(d.whatsappUrl, "_blank");
        showToast("WhatsApp aberto com a cobrança!");
      } else {
        showToast("Link gerado, mas sem telefone do paciente.", "err");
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
      if (!res.ok) throw new Error("Erro");
      showToast("Parcela marcada como paga!");
      await load();
    } catch {
      showToast("Erro ao marcar como pago.", "err");
    } finally {
      setMarkingPaid(null);
    }
  }

  const filtered = (data?.installments ?? []).filter(i =>
    filter === "all" || i.status === filter
  );

  return (
    <DashboardLayout
      title="Financeiro"
      subtitle="Cobranças e recebimentos"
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
                <span className="text-xs text-muted-foreground">Recebido este mês</span>
              </div>
              <p className="text-2xl font-bold text-green-400">{fmt(data?.paidThisMonth ?? 0)}</p>
            </div>
            <div className="bg-surface-2 rounded-2xl p-5 border border-border">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4 text-yellow-400" />
                <span className="text-xs text-muted-foreground">A receber</span>
              </div>
              <p className="text-2xl font-bold text-yellow-400">{fmt(data?.pendingTotal ?? 0)}</p>
            </div>
            <div className="bg-surface-2 rounded-2xl p-5 border border-border">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="w-4 h-4 text-red-400" />
                <span className="text-xs text-muted-foreground">Inadimplentes</span>
              </div>
              <p className="text-2xl font-bold text-red-400">{data?.overdueCount ?? 0} parcelas</p>
            </div>
          </div>

          {/* PIX info */}
          {data?.pixKey && (
            <div className="mb-5 flex items-center gap-3 px-4 py-3 bg-surface-2 rounded-xl border border-border text-sm text-muted-foreground">
              <Banknote className="w-4 h-4 text-green-400 shrink-0" />
              <span>Chave Pix: <span className="font-mono text-foreground">{data.pixKey}</span></span>
            </div>
          )}

          {/* Filter */}
          <div className="flex items-center gap-2 mb-4">
            {["all", "pending", "overdue", "paid"].map(s => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  filter === s
                    ? "bg-rose-brand text-white border-rose-brand"
                    : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {s === "all" ? "Todas" : STATUS_LABEL[s]}
              </button>
            ))}
          </div>

          {/* Table */}
          {filtered.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground">
              <Package className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Nenhuma parcela encontrada.</p>
              <p className="text-xs mt-1">Acesse a ficha de um paciente para criar um pacote de pagamento.</p>
            </div>
          ) : (
            <div className="bg-surface-2 rounded-2xl border border-border overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left text-xs font-medium text-muted-foreground px-5 py-3">Paciente</th>
                    <th className="text-left text-xs font-medium text-muted-foreground px-5 py-3">Pacote / Parcela</th>
                    <th className="text-left text-xs font-medium text-muted-foreground px-5 py-3">Vencimento</th>
                    <th className="text-left text-xs font-medium text-muted-foreground px-5 py-3">Valor</th>
                    <th className="text-left text-xs font-medium text-muted-foreground px-5 py-3">Status</th>
                    <th className="text-left text-xs font-medium text-muted-foreground px-5 py-3">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(inst => (
                    <tr key={inst.id} className="border-b border-border last:border-0 hover:bg-surface/50 transition-colors">
                      <td className="px-5 py-3.5">
                        <Link href={`/dashboard/patients/${inst.patientId}/finance`}>
                          <span className="text-sm font-medium text-foreground hover:text-rose-brand transition-colors cursor-pointer">
                            {inst.patientName}
                          </span>
                        </Link>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-sm text-foreground">{inst.packageDescription}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Parcela {inst.installmentNumber}/{inst.totalInstallments}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-muted-foreground">
                        {fmtDate(inst.dueAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-sm font-semibold text-foreground">{fmt(inst.amount)}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`text-xs px-2 py-1 rounded-lg border font-medium ${STATUS_STYLE[inst.status] ?? ""}`}>
                          {STATUS_LABEL[inst.status] ?? inst.status}
                        </span>
                        {inst.status === "paid" && inst.paidAt && (
                          <p className="text-xs text-muted-foreground mt-0.5">{fmtDate(inst.paidAt)}</p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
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
                                Cobrar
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
                                Pago
                              </button>
                            </>
                          )}
                          {inst.status === "paid" && (
                            <span className="flex items-center gap-1 text-xs text-green-400">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {inst.paymentMethod === "credit_card" ? "Cartão" : "Pix"}
                            </span>
                          )}
                          <Link href={`/dashboard/patients/${inst.patientId}/finance`}>
                            <ChevronRight className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-pointer transition-colors" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
