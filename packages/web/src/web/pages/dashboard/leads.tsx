import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { DashboardLayout } from "../../components/dashboard-layout";
import { Users, Send, Eye, RefreshCw, CheckCircle, Clock, MessageCircle, ChevronDown, ChevronUp, UserPlus } from "lucide-react";
import { authClient } from "../../lib/auth";

interface Lead {
  id: number;
  name: string;
  phone: string;
  email: string;
  age: string;
  occupation: string;
  city: string;
  suggestedProtocol: string | null;
  protocolSessions: number | null;
  protocolValue: string | null;
  aiSummary: string | null;
  whatsappMessage: string | null;
  status: string;
  createdAt: number;
  formData: string;
}

const protocolColors: Record<string, string> = {
  essencial: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  avancado: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  intensivo: "bg-rose-500/10 text-rose-400 border-rose-500/20",
};

const protocolLabels: Record<string, string> = {
  essencial: "Essencial",
  avancado: "Avançado",
  intensivo: "Intensivo",
};

const statusColors: Record<string, string> = {
  new: "bg-blue-500/10 text-blue-400",
  reviewed: "bg-yellow-500/10 text-yellow-400",
  sent: "bg-purple-500/10 text-purple-400",
  converted: "bg-emerald-500/10 text-emerald-400",
  lost: "bg-red-500/10 text-red-400",
};

const statusLabels: Record<string, string> = {
  new: "Novo",
  reviewed: "Revisado",
  sent: "Enviado",
  converted: "Convertido",
  lost: "Perdido",
};

export default function LeadsPage() {
  const [, navigate] = useLocation();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Lead | null>(null);
  const [editedMessage, setEditedMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<string | null>(null);
  const [expandedForm, setExpandedForm] = useState(false);
  const [converting, setConverting] = useState(false);

  function getToken() {
    return localStorage.getItem("rm_bearer_token") ?? "";
  }

  function authHeaders() {
    const token = getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/leads", { headers: authHeaders(), credentials: "include" });
      const data = await res.json();
      setLeads(data.leads ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function openLead(lead: Lead) {
    setSelected(lead);
    setEditedMessage(lead.whatsappMessage ?? "");
    setSendResult(null);
    setExpandedForm(false);
  }

  async function saveMessage() {
    if (!selected) return;
    await fetch(`/api/leads/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      credentials: "include",
      body: JSON.stringify({ whatsappMessage: editedMessage, status: "reviewed" }),
    });
    setSelected(prev => prev ? { ...prev, whatsappMessage: editedMessage, status: "reviewed" } : null);
    setLeads(prev => prev.map(l => l.id === selected.id ? { ...l, whatsappMessage: editedMessage, status: "reviewed" } : l));
  }

  async function sendWhatsApp() {
    if (!selected) return;
    setSending(true);
    setSendResult(null);
    try {
      // Salva mensagem editada antes
      await fetch(`/api/leads/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        credentials: "include",
        body: JSON.stringify({ whatsappMessage: editedMessage }),
      });
      const res = await fetch(`/api/leads/${selected.id}/send`, {
        method: "POST",
        headers: authHeaders(),
        credentials: "include",
      });
      if (res.ok) {
        setSendResult("ok");
        setSelected(prev => prev ? { ...prev, status: "sent" } : null);
        setLeads(prev => prev.map(l => l.id === selected!.id ? { ...l, status: "sent" } : l));
      } else {
        const err = await res.json();
        setSendResult(err.error ?? "Erro ao enviar");
      }
    } finally {
      setSending(false);
    }
  }

  async function convertToPatient() {
    if (!selected) return;
    setConverting(true);
    try {
      const res = await fetch(`/api/leads/${selected.id}/convert`, {
        method: "POST",
        headers: authHeaders(),
        credentials: "include",
      });
      const data = await res.json();
      if (res.ok && data.patientId) {
        setLeads(prev => prev.map(l => l.id === selected.id ? { ...l, status: "converted" } : l));
        navigate(`/dashboard/patients/${data.patientId}/assessment`);
      } else {
        // Já convertido — navega direto
        if (data.patientId) navigate(`/dashboard/patients/${data.patientId}/assessment`);
        else alert(data.error ?? "Erro ao converter");
      }
    } finally {
      setConverting(false);
    }
  }

  const formData = selected?.formData ? JSON.parse(selected.formData) : {};

  return (
    <DashboardLayout
      title="Leads & Protocolos"
      subtitle="Formulários recebidos — revise e envie o protocolo ao paciente"
      actions={
        <button onClick={load} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <RefreshCw className="w-4 h-4" /> Atualizar
        </button>
      }
    >
      <div className="flex gap-6 h-[calc(100vh-160px)]">
        {/* Lista */}
        <div className="w-80 flex-shrink-0 flex flex-col gap-3 overflow-y-auto pr-1">
          {loading ? (
            <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">Carregando...</div>
          ) : leads.length === 0 ? (
            <div className="glass-card p-8 text-center">
              <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">Nenhum lead ainda</p>
              <p className="text-xs text-muted-foreground mt-1">Quando alguém preencher o formulário, aparece aqui</p>
            </div>
          ) : leads.map(lead => (
            <button
              key={lead.id}
              onClick={() => openLead(lead)}
              className={`glass-card p-4 text-left transition-all border ${selected?.id === lead.id ? "border-rose-brand/40" : "border-border hover:border-rose-brand/20"}`}
            >
              <div className="flex items-start justify-between mb-2">
                <p className="text-sm font-semibold text-foreground">{lead.name}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full ${statusColors[lead.status] ?? ""}`}>
                  {statusLabels[lead.status] ?? lead.status}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">{lead.phone} · {lead.city}</p>
              {lead.suggestedProtocol ? (
                <span className={`mt-2 inline-block text-xs px-2 py-0.5 rounded-full border ${protocolColors[lead.suggestedProtocol] ?? ""}`}>
                  Protocolo {protocolLabels[lead.suggestedProtocol] ?? lead.suggestedProtocol} · {lead.protocolSessions} sessões
                </span>
              ) : (
                <span className="mt-2 inline-block text-xs text-muted-foreground">Analisando com IA...</span>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                {lead.createdAt ? new Date(lead.createdAt * 1000).toLocaleDateString("pt-BR") : "—"}
              </p>
            </button>
          ))}
        </div>

        {/* Detalhe */}
        {selected ? (
          <div className="flex-1 overflow-y-auto space-y-4">
            {/* Header */}
            <div className="glass-card p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-bold text-foreground text-lg">{selected.name}</h2>
                  <p className="text-sm text-muted-foreground">{selected.occupation} · {selected.age} anos · {selected.city}</p>
                </div>
                {selected.suggestedProtocol && (
                  <span className={`text-sm px-3 py-1 rounded-full border font-semibold ${protocolColors[selected.suggestedProtocol]}`}>
                    Protocolo {protocolLabels[selected.suggestedProtocol]}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3 text-sm">
                <div className="bg-surface-2 rounded-xl p-3">
                  <p className="text-xs text-muted-foreground mb-1">Telefone</p>
                  <p className="font-medium text-foreground">{selected.phone || "—"}</p>
                </div>
                <div className="bg-surface-2 rounded-xl p-3">
                  <p className="text-xs text-muted-foreground mb-1">Sessões</p>
                  <p className="font-medium text-foreground">{selected.protocolSessions ?? "—"}</p>
                </div>
                <div className="bg-surface-2 rounded-xl p-3">
                  <p className="text-xs text-muted-foreground mb-1">Investimento</p>
                  <p className="font-medium text-foreground">{selected.protocolValue ?? "—"}</p>
                </div>
              </div>
            </div>

            {/* Resumo da IA */}
            {selected.aiSummary && (
              <div className="glass-card p-5">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-lg bg-lilac-brand/10 flex items-center justify-center">
                    <Eye className="w-3 h-3 text-lilac-brand" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">Análise da IA</h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">{selected.aiSummary}</p>
              </div>
            )}

            {/* Respostas do formulário */}
            <div className="glass-card p-5">
              <button
                onClick={() => setExpandedForm(f => !f)}
                className="flex items-center justify-between w-full"
              >
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-rose-brand/10 flex items-center justify-center">
                    <Users className="w-3 h-3 text-rose-brand" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">Respostas do Formulário</h3>
                </div>
                {expandedForm ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
              </button>
              {expandedForm && (
                <div className="mt-4 space-y-2">
                  {Object.entries(formData).map(([key, val]) => (
                    <div key={key} className="bg-surface-2 rounded-lg px-3 py-2">
                      <p className="text-xs text-muted-foreground">{key}</p>
                      <p className="text-sm text-foreground">{Array.isArray(val) ? val.join(", ") : String(val)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Converter em Paciente */}
            <div className="glass-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-lg bg-lilac-brand/10 flex items-center justify-center">
                  <UserPlus className="w-3 h-3 text-lilac-brand" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">Próximo passo</h3>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Após confirmar o interesse do paciente, converta o lead para iniciar a avaliação clínica e geração do plano terapêutico com IA.
              </p>
              {selected.status === "converted" ? (
                <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium">
                  <CheckCircle className="w-4 h-4" /> Lead convertido em paciente
                </div>
              ) : (
                <button
                  onClick={convertToPatient}
                  disabled={converting}
                  className="flex items-center gap-2 bg-gradient-to-r from-rose-brand to-lilac-brand text-black font-semibold text-sm px-5 py-2.5 rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  <UserPlus className="w-4 h-4" />
                  {converting ? "Convertendo..." : "Converter em Paciente"}
                </button>
              )}
            </div>

            {/* Mensagem WhatsApp */}
            <div className="glass-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                  <MessageCircle className="w-3 h-3 text-emerald-400" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">Mensagem WhatsApp</h3>
                <span className="text-xs text-muted-foreground ml-auto">Edite antes de enviar</span>
              </div>

              {selected.whatsappMessage ? (
                <>
                  <textarea
                    value={editedMessage}
                    onChange={(e) => setEditedMessage(e.target.value)}
                    rows={10}
                    className="w-full bg-surface-2 border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-rose-brand transition-colors resize-none"
                  />
                  <div className="flex gap-3 mt-3">
                    <button
                      onClick={saveMessage}
                      className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground border border-border rounded-xl px-4 py-2 transition-colors"
                    >
                      <CheckCircle className="w-4 h-4" /> Salvar edição
                    </button>
                    <button
                      onClick={sendWhatsApp}
                      disabled={sending || selected.status === "sent"}
                      className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold px-5 py-2 rounded-xl transition-all disabled:opacity-50"
                    >
                      {sending ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      {selected.status === "sent" ? "Enviado!" : "Enviar WhatsApp"}
                    </button>
                  </div>
                  {sendResult === "ok" && (
                    <p className="text-emerald-400 text-sm mt-2 flex items-center gap-1">
                      <CheckCircle className="w-4 h-4" /> WhatsApp enviado com sucesso!
                    </p>
                  )}
                  {sendResult && sendResult !== "ok" && (
                    <p className="text-red-400 text-sm mt-2">Erro: {sendResult}</p>
                  )}
                </>
              ) : (
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <Clock className="w-4 h-4" /> IA ainda analisando... Aguarde alguns segundos e atualize.
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
            <div className="text-center">
              <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Selecione um lead para ver os detalhes</p>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
