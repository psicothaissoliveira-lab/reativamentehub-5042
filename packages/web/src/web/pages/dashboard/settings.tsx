import { useState } from "react";
import { authClient, clearToken } from "../../lib/auth";
import { useLocation } from "wouter";

export default function Settings() {
  const { data: session } = authClient.useSession();
  const user = session?.user;
  const [, navigate] = useLocation();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");

  async function signOut() {
    await authClient.signOut();
    clearToken();
    navigate("/");
  }
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await new Promise((r) => setTimeout(r, 800));
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="p-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-white mb-6">Configurações</h1>

      <div className="space-y-6">
        {/* Perfil */}
        <div className="bg-[var(--surface-2)] rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Perfil Profissional</h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="text-sm text-gray-400 block mb-1">Nome completo</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[var(--surface)] border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[var(--rose-brand)]"
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 block mb-1">E-mail</label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                className="w-full bg-[var(--surface)] border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[var(--rose-brand)]"
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 block mb-1">Especialidade</label>
              <select className="w-full bg-[var(--surface)] border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[var(--rose-brand)]">
                <option>Neuropsicologia</option>
                <option>Psicologia Clínica</option>
                <option>Reabilitação Neurocognitiva</option>
                <option>Regulação Neuroemocional</option>
                <option>Terapia Cognitivo-Comportamental</option>
              </select>
            </div>
            <div>
              <label className="text-sm text-gray-400 block mb-1">Registro profissional (CRP)</label>
              <input
                placeholder="Ex: CRP 06/12345"
                className="w-full bg-[var(--surface)] border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[var(--rose-brand)]"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="bg-[var(--rose-brand)] text-white px-6 py-2 rounded-lg font-semibold hover:opacity-90 disabled:opacity-50 transition-all"
            >
              {saving ? "Salvando..." : saved ? "Salvo!" : "Salvar alterações"}
            </button>
          </form>
        </div>

        {/* Notificações */}
        <div className="bg-[var(--surface-2)] rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Notificações</h2>
          <div className="space-y-3">
            {[
              { label: "Lembrete de sessão (24h antes)", def: true },
              { label: "Notificação de nova tarefa concluída", def: true },
              { label: "Resumo semanal por e-mail", def: false },
              { label: "Alertas de inadimplência", def: true },
            ].map((item) => (
              <label key={item.label} className="flex items-center justify-between">
                <span className="text-gray-300 text-sm">{item.label}</span>
                <input type="checkbox" defaultChecked={item.def} className="w-4 h-4 accent-[var(--rose-brand)]" />
              </label>
            ))}
          </div>
        </div>

        {/* IA */}
        <div className="bg-[var(--surface-2)] rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Preferências de IA</h2>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-400 block mb-1">Modelo padrão</label>
              <select className="w-full bg-[var(--surface)] border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-[var(--rose-brand)]">
                <option value="openai/gpt-5.4">GPT-5.4 (OpenAI)</option>
                <option value="anthropic/claude-sonnet-4.6">Claude Sonnet 4.6 (Anthropic)</option>
              </select>
            </div>
            <p className="text-xs text-gray-500">O modelo pode ser alterado por solicitação individualmente.</p>
          </div>
        </div>

        {/* Conta */}
        <div className="bg-[var(--surface-2)] rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Conta</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-gray-300 text-sm">Plano atual</span>
              <span className="text-[var(--rose-brand)] font-semibold text-sm">Pro — R$ 97/mês</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-300 text-sm">Próxima cobrança</span>
              <span className="text-gray-400 text-sm">15 Jun 2026</span>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-white/10">
            <button
              onClick={signOut}
              className="text-red-400 text-sm hover:text-red-300 transition-colors"
            >
              Sair da conta
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
