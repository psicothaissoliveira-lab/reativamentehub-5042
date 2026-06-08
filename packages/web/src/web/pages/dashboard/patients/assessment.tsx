import { useState } from "react";
import { useLocation } from "wouter";
import { DashboardLayout } from "../../../components/dashboard-layout";
import { api } from "../../../lib/api";
import {
  ArrowLeft, Brain, ChevronRight, ChevronLeft,
  Sparkles, AlertCircle, CheckCircle2, Loader2
} from "lucide-react";

const MECHANISMS = [
  { key: "desorganizacao_cognitiva", label: "Desorganização Cognitiva", color: "#F4A7B9" },
  { key: "deficit_atencao", label: "Déficit de Atenção", color: "#C8A4D4" },
  { key: "interferencia_emocional", label: "Interferência Emocional", color: "#F2C94C" },
  { key: "sobrecarga_executiva", label: "Sobrecarga Executiva", color: "#EB5757" },
  { key: "fadiga_neural", label: "Fadiga Neural", color: "#8A8A9E" },
  { key: "hipervigilancia_corporal", label: "Hipervigilância Corporal", color: "#6FCF97" },
];

const SCALE_LABELS = [
  "Sem impacto",
  "Mínimo",
  "Leve",
  "Leve-moderado",
  "Moderado",
  "Moderado-alto",
  "Alto",
  "Intenso",
  "Muito intenso",
  "Extremo",
  "Incapacitante",
];

type Analysis = {
  id: number;
  mechanisms: { name: string; type: string; intensity: number; description: string }[];
  overallIntensity: number;
  recommendedSessions: number;
  clinicalJustification: string;
  therapeuticApproach: string;
  riskFactors: string[];
  strengths: string[];
};

export default function AssessmentPage({ params }: { params: { id: string } }) {
  const [, navigate] = useLocation();
  const patientId = params.id;
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [aiModel, setAiModel] = useState<"openai" | "claude">("openai");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [planGenerated, setPlanGenerated] = useState(false);

  const [form, setForm] = useState({
    mainComplaints: "",
    symptomDuration: "",
    symptomTriggers: "",
    intensityScore: 5,
    energyScore: 5,
    anxietyScore: 5,
    focusScore: 5,
    memoryScore: 5,
    painScore: 0,
    functionalImpact: 5,
    sleepQuality: 5,
    previousTherapy: "",
    previousTherapyDuration: "",
    previousTherapyReport: "",
    medications: "",
    lifeContext: "",
    goals: "",
  });

  const [specialists, setSpecialists] = useState([
    { specialty: "", diagnosis: "", report: "" }
  ]);

  function addSpecialist() {
    setSpecialists(prev => [...prev, { specialty: "", diagnosis: "", report: "" }]);
  }

  function removeSpecialist(i: number) {
    setSpecialists(prev => prev.filter((_, idx) => idx !== i));
  }

  function updateSpecialist(i: number, field: string, value: string) {
    setSpecialists(prev => prev.map((s, idx) => idx === i ? { ...s, [field]: value } : s));
  }

  const steps = ["Queixas", "Escalas", "Contexto", "IA Analisa"];

  const ScaleInput = ({ label, name, description }: { label: string; name: keyof typeof form; description?: string }) => {
    const value = form[name] as number;
    return (
      <div className="mb-5">
        <div className="flex justify-between items-center mb-2">
          <label className="text-sm font-semibold text-foreground">{label}</label>
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold text-rose-brand">{value}</span>
            <span className="text-xs text-muted-foreground">/10</span>
          </div>
        </div>
        {description && <p className="text-xs text-muted-foreground mb-2">{description}</p>}
        <div className="relative">
          <input
            type="range"
            min={0}
            max={10}
            value={value}
            onChange={(e) => setForm(prev => ({ ...prev, [name]: parseInt(e.target.value) }))}
            className="w-full h-2 bg-surface-2 rounded-full appearance-none cursor-pointer"
            style={{
              background: `linear-gradient(to right, #F4A7B9 0%, #C8A4D4 ${value * 10}%, #1C1C26 ${value * 10}%, #1C1C26 100%)`
            }}
          />
          <div className="flex justify-between mt-1">
            <span className="text-[10px] text-muted-foreground">0</span>
            <span className="text-[10px] text-muted-foreground text-center text-rose-brand font-medium">
              {SCALE_LABELS[value]}
            </span>
            <span className="text-[10px] text-muted-foreground">10</span>
          </div>
        </div>
      </div>
    );
  };

  const handleAnalyze = async () => {
    setLoading(true);
    try {
      // First create assessment
      const aRes = await fetch(`/api/patients/${patientId}/assessment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("rm_bearer_token") ?? ""}`,
        },
        body: JSON.stringify({ ...form, specialists: JSON.stringify(specialists) }),
      });
      const aData = await aRes.json();

      // Then analyze with AI
      const res = await fetch(`/api/patients/${patientId}/analyze`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("rm_bearer_token") ?? ""}`,
        },
        body: JSON.stringify({ assessmentId: aData.assessment.id, model: aiModel }),
      });
      const data = await res.json();
      const parsed = data.analysis?.parsed ?? JSON.parse(data.analysis?.mechanisms ?? "{}");
      setAnalysis({
        id: data.analysis.id,
        mechanisms: parsed.mechanisms ?? [],
        overallIntensity: data.analysis.overallIntensity,
        recommendedSessions: data.analysis.recommendedSessions,
        clinicalJustification: data.analysis.clinicalJustification,
        therapeuticApproach: data.analysis.therapeuticApproach ?? "",
        riskFactors: parsed.riskFactors ?? [],
        strengths: parsed.strengths ?? [],
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePlan = async () => {
    if (!analysis) return;
    setGeneratingPlan(true);
    try {
      await fetch(`/api/patients/${patientId}/generate-plan`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("rm_bearer_token") ?? ""}`,
        },
        body: JSON.stringify({ aiAnalysisId: analysis.id, model: aiModel }),
      });
      setPlanGenerated(true);
    } finally {
      setGeneratingPlan(false);
    }
  };

  const MECHANISM_COLORS: Record<string, string> = {
    desorganizacao_cognitiva: "#F4A7B9",
    deficit_atencao: "#C8A4D4",
    interferencia_emocional: "#F2C94C",
    sobrecarga_executiva: "#EB5757",
    fadiga_neural: "#8A8A9E",
    hipervigilancia_corporal: "#6FCF97",
  };

  return (
    <DashboardLayout
      title="Formulário Clínico"
      subtitle="Avaliação inteligente com IA"
      actions={
        <button onClick={() => navigate(`/dashboard/patients/${patientId}`)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" /> Voltar
        </button>
      }
    >
      <div className="max-w-2xl mx-auto">
        {/* Progress steps */}
        <div className="flex items-center gap-2 mb-8">
          {steps.map((s, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold transition-all ${
                i < step ? "bg-rose-brand text-black" :
                i === step ? "bg-rose-brand/20 text-rose-brand border border-rose-brand" :
                "bg-surface-2 text-muted-foreground"
              }`}>
                {i < step ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`text-xs font-medium hidden sm:block ${i === step ? "text-foreground" : "text-muted-foreground"}`}>{s}</span>
              {i < steps.length - 1 && <div className={`flex-1 h-px mx-1 ${i < step ? "bg-rose-brand" : "bg-border"}`} style={{ minWidth: "24px" }} />}
            </div>
          ))}
        </div>

        {/* Step 0 - Queixas */}
        {step === 0 && (
          <div className="glass-card p-6 space-y-4 fade-in-up">
            <h2 className="font-bold text-foreground text-lg mb-4">Queixas Principais</h2>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">
                Descreva os principais sintomas e queixas <span className="text-rose-brand">*</span>
              </label>
              <textarea
                value={form.mainComplaints}
                onChange={(e) => setForm(prev => ({ ...prev, mainComplaints: e.target.value }))}
                placeholder="Ex: Dificuldade para se concentrar, pensamentos acelerados, esquecimentos frequentes, sensação de mente 'travada'..."
                rows={4}
                required
                className="w-full bg-surface-2 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-rose-brand transition-colors resize-none"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Há quanto tempo?</label>
                <input
                  type="text"
                  value={form.symptomDuration}
                  onChange={(e) => setForm(prev => ({ ...prev, symptomDuration: e.target.value }))}
                  placeholder="Ex: 6 meses, 2 anos..."
                  className="w-full bg-surface-2 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-rose-brand transition-colors"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Gatilhos identificados</label>
                <input
                  type="text"
                  value={form.symptomTriggers}
                  onChange={(e) => setForm(prev => ({ ...prev, symptomTriggers: e.target.value }))}
                  placeholder="Situações que pioram..."
                  className="w-full bg-surface-2 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-rose-brand transition-colors"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 1 - Escalas */}
        {step === 1 && (
          <div className="glass-card p-6 fade-in-up">
            <h2 className="font-bold text-foreground text-lg mb-6">Escalas de Intensidade</h2>
            <ScaleInput label="Intensidade Geral dos Sintomas" name="intensityScore" description="Como você avalia o impacto geral dos seus sintomas?" />
            <ScaleInput label="Nível de Energia Mental" name="energyScore" description="Quanto de energia mental você tem disponível?" />
            <ScaleInput label="Ansiedade" name="anxietyScore" description="Nível de ansiedade percebida" />
            <ScaleInput label="Foco e Concentração" name="focusScore" description="Capacidade de manter atenção em tarefas" />
            <ScaleInput label="Memória" name="memoryScore" description="Funcionamento da memória no dia a dia" />
            <ScaleInput label="Dores Físicas/Corporais" name="painScore" description="Presença de dores físicas relacionadas ao estado emocional" />
            <ScaleInput label="Impacto Funcional" name="functionalImpact" description="Quanto isso afeta sua vida profissional e pessoal?" />
            <ScaleInput label="Qualidade do Sono" name="sleepQuality" description="Como está seu sono? (10 = excelente)" />
          </div>
        )}

        {/* Step 2 - Contexto */}
        {step === 2 && (
          <div className="glass-card p-6 space-y-4 fade-in-up">
            <h2 className="font-bold text-foreground text-lg mb-4">Contexto de Vida</h2>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Contexto de vida atual</label>
              <textarea
                value={form.lifeContext}
                onChange={(e) => setForm(prev => ({ ...prev, lifeContext: e.target.value }))}
                placeholder="Situação familiar, profissional, relacionamentos, eventos recentes..."
                rows={3}
                className="w-full bg-surface-2 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-rose-brand transition-colors resize-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Objetivos com o Reativamente</label>
              <textarea
                value={form.goals}
                onChange={(e) => setForm(prev => ({ ...prev, goals: e.target.value }))}
                placeholder="O que a paciente espera alcançar com o Reativamente?"
                rows={3}
                className="w-full bg-surface-2 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-rose-brand transition-colors resize-none"
              />
            </div>
            {/* Histórico terapêutico */}
            <div className="border border-border rounded-xl p-4 space-y-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Histórico de Acompanhamento</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Passou por acompanhamento anterior?</label>
                  <select
                    value={form.previousTherapy}
                    onChange={(e) => setForm(prev => ({ ...prev, previousTherapy: e.target.value }))}
                    className="w-full bg-surface-2 border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-rose-brand transition-colors"
                  >
                    <option value="">Selecione</option>
                    <option value="nao">Não</option>
                    <option value="sim">Sim</option>
                  </select>
                </div>
                {form.previousTherapy === "sim" && (
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Há quanto tempo / duração</label>
                    <input
                      type="text"
                      value={form.previousTherapyDuration}
                      onChange={(e) => setForm(prev => ({ ...prev, previousTherapyDuration: e.target.value }))}
                      placeholder="Ex: 2 anos, há 6 meses, 1 ano há 3 anos atrás..."
                      className="w-full bg-surface-2 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-rose-brand transition-colors"
                    />
                  </div>
                )}
              </div>
              {form.previousTherapy === "sim" && (
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Breve relato da experiência</label>
                  <textarea
                    value={form.previousTherapyReport}
                    onChange={(e) => setForm(prev => ({ ...prev, previousTherapyReport: e.target.value }))}
                    placeholder="Como foi? O que trabalhou? Teve resultado?"
                    rows={2}
                    className="w-full bg-surface-2 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-rose-brand transition-colors resize-none"
                  />
                </div>
              )}
            </div>

            {/* Histórico médico */}
            <div className="border border-border rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Histórico Médico</p>
                <button
                  type="button"
                  onClick={addSpecialist}
                  className="text-xs text-rose-brand font-semibold flex items-center gap-1 hover:opacity-80 transition-opacity"
                >
                  + Adicionar especialista
                </button>
              </div>
              {specialists.map((sp, i) => (
                <div key={i} className="bg-surface-2 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground">Especialista {i + 1}</p>
                    {specialists.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSpecialist(i)}
                        className="text-xs text-red-400 hover:text-red-300 transition-colors"
                      >
                        Remover
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Especialidade</label>
                      <select
                        value={sp.specialty}
                        onChange={(e) => updateSpecialist(i, "specialty", e.target.value)}
                        className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-rose-brand transition-colors"
                      >
                        <option value="">Selecione</option>
                        <option value="neurologista">Neurologista</option>
                        <option value="psiquiatra">Psiquiatra</option>
                        <option value="clinico_geral">Clínico Geral</option>
                        <option value="neuropediatra">Neuropediatra</option>
                        <option value="endocrinologista">Endocrinologista</option>
                        <option value="outro">Outro</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Diagnóstico</label>
                      <input
                        type="text"
                        value={sp.diagnosis}
                        onChange={(e) => updateSpecialist(i, "diagnosis", e.target.value)}
                        placeholder="Ex: TDAH, ansiedade, burnout, nenhum..."
                        className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-rose-brand transition-colors"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Como foi / o que foi indicado</label>
                    <textarea
                      value={sp.report}
                      onChange={(e) => updateSpecialist(i, "report", e.target.value)}
                      placeholder="Tratamentos, medicamentos prescritos, resultado..."
                      rows={2}
                      className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-rose-brand transition-colors resize-none"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Medicamentos */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Medicamentos em uso atualmente</label>
              <input
                type="text"
                value={form.medications}
                onChange={(e) => setForm(prev => ({ ...prev, medications: e.target.value }))}
                placeholder="Nome e dosagem, ou 'nenhum'"
                className="w-full bg-surface-2 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-rose-brand transition-colors"
              />
            </div>

            {/* Model selector */}
            <div className="pt-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-3">Modelo de IA para análise</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: "openai" as const, label: "GPT-4o", desc: "OpenAI — rápido e preciso" },
                  { key: "claude" as const, label: "Claude 3.5", desc: "Anthropic — análise profunda" },
                ].map(({ key, label, desc }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setAiModel(key)}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      aiModel === key
                        ? "border-rose-brand bg-rose-brand/10"
                        : "border-border bg-surface-2 hover:border-rose-brand/40"
                    }`}
                  >
                    <p className={`font-semibold text-sm ${aiModel === key ? "text-rose-brand" : "text-foreground"}`}>{label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 3 - AI Results */}
        {step === 3 && (
          <div className="space-y-4 fade-in-up">
            {!analysis && !loading && (
              <div className="glass-card p-8 text-center">
                <div className="w-16 h-16 rounded-2xl bg-rose-brand/10 flex items-center justify-center mx-auto mb-4">
                  <Brain className="w-8 h-8 text-rose-brand" />
                </div>
                <h2 className="text-xl font-bold text-foreground mb-2">Pronto para análise</h2>
                <p className="text-muted-foreground text-sm mb-6">
                  A IA irá analisar as respostas, identificar mecanismos cognitivos e recomendar o plano ideal.
                </p>
                <button
                  onClick={handleAnalyze}
                  className="flex items-center gap-3 bg-rose-brand text-black font-semibold px-8 py-3 rounded-xl hover:bg-rose-brand/90 transition-all mx-auto"
                >
                  <Sparkles className="w-5 h-5" />
                  Analisar com {aiModel === "openai" ? "GPT-4o" : "Claude 3.5"}
                </button>
              </div>
            )}

            {loading && (
              <div className="glass-card p-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-rose-brand/10 flex items-center justify-center mx-auto mb-4 pulse-rose">
                  <Brain className="w-8 h-8 text-rose-brand" />
                </div>
                <h2 className="text-lg font-bold text-foreground mb-2">IA analisando o caso...</h2>
                <p className="text-muted-foreground text-sm">Identificando mecanismos cognitivos e padrões neurológicos</p>
                <div className="flex justify-center gap-1 mt-6">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="w-2 h-2 rounded-full bg-rose-brand animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
                  ))}
                </div>
              </div>
            )}

            {analysis && !loading && (
              <div className="space-y-4">
                {/* Intensity + sessions */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="glass-card p-5 text-center">
                    <p className="text-xs text-muted-foreground mb-1">Intensidade Geral</p>
                    <p className="text-4xl font-bold text-rose-brand">{analysis.overallIntensity}</p>
                    <p className="text-xs text-muted-foreground mt-1">/10</p>
                  </div>
                  <div className="glass-card p-5 text-center">
                    <p className="text-xs text-muted-foreground mb-1">Sessões Recomendadas</p>
                    <p className="text-4xl font-bold gradient-text">{analysis.recommendedSessions}</p>
                    <p className="text-xs text-muted-foreground mt-1">sessões</p>
                  </div>
                </div>

                {/* Mechanisms */}
                <div className="glass-card p-6">
                  <h3 className="font-bold text-foreground mb-4 flex items-center gap-2">
                    <Brain className="w-4 h-4 text-rose-brand" />
                    Mecanismos Identificados
                  </h3>
                  <div className="space-y-3">
                    {analysis.mechanisms.map((m, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ backgroundColor: MECHANISM_COLORS[m.type] ?? "#F4A7B9" }} />
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold text-foreground">{m.name}</p>
                            <span className="text-xs font-bold" style={{ color: MECHANISM_COLORS[m.type] ?? "#F4A7B9" }}>
                              {m.intensity}/10
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">{m.description}</p>
                          <div className="mt-1.5 h-1 bg-surface-2 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${m.intensity * 10}%`,
                                backgroundColor: MECHANISM_COLORS[m.type] ?? "#F4A7B9"
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Clinical justification */}
                <div className="glass-card p-6">
                  <h3 className="font-bold text-foreground mb-3">Justificativa Clínica</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{analysis.clinicalJustification}</p>
                  {analysis.therapeuticApproach && (
                    <div className="mt-4 p-3 rounded-xl bg-rose-brand/5 border border-rose-brand/10">
                      <p className="text-xs font-semibold text-rose-brand mb-1">Abordagem Recomendada</p>
                      <p className="text-xs text-muted-foreground">{analysis.therapeuticApproach}</p>
                    </div>
                  )}
                </div>

                {/* Risk/Strengths */}
                <div className="grid grid-cols-2 gap-4">
                  {analysis.riskFactors.length > 0 && (
                    <div className="glass-card p-5">
                      <h4 className="text-xs font-bold text-destructive uppercase tracking-wider mb-3">⚠ Fatores de Risco</h4>
                      <ul className="space-y-1">
                        {analysis.riskFactors.map((f, i) => <li key={i} className="text-xs text-muted-foreground">• {f}</li>)}
                      </ul>
                    </div>
                  )}
                  {analysis.strengths.length > 0 && (
                    <div className="glass-card p-5">
                      <h4 className="text-xs font-bold text-green-400 uppercase tracking-wider mb-3">✓ Recursos do Paciente</h4>
                      <ul className="space-y-1">
                        {analysis.strengths.map((s, i) => <li key={i} className="text-xs text-muted-foreground">• {s}</li>)}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Generate plan button */}
                {!planGenerated ? (
                  <button
                    onClick={handleGeneratePlan}
                    disabled={generatingPlan}
                    className="w-full flex items-center justify-center gap-3 bg-gradient-to-r from-rose-brand to-lilac-brand text-black font-bold py-4 rounded-xl hover:opacity-90 transition-all disabled:opacity-50"
                  >
                    {generatingPlan ? (
                      <><Loader2 className="w-5 h-5 animate-spin" /> Gerando plano terapêutico completo...</>
                    ) : (
                      <><Sparkles className="w-5 h-5" /> Gerar Plano Terapêutico Completo</>
                    )}
                  </button>
                ) : (
                  <div className="glass-card p-6 text-center border-green-500/20">
                    <CheckCircle2 className="w-10 h-10 text-green-400 mx-auto mb-3" />
                    <h3 className="font-bold text-foreground mb-2">Plano gerado com sucesso!</h3>
                    <p className="text-sm text-muted-foreground mb-4">Todas as sessões foram criadas automaticamente.</p>
                    <button
                      onClick={() => navigate(`/dashboard/patients/${patientId}/plan`)}
                      className="bg-rose-brand text-black font-semibold px-6 py-2.5 rounded-xl hover:bg-rose-brand/90 transition-colors"
                    >
                      Ver Plano Terapêutico
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Navigation buttons */}
        <div className="flex justify-between mt-6">
          <button
            onClick={() => setStep(s => Math.max(0, s - 1))}
            disabled={step === 0}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors disabled:opacity-30"
          >
            <ChevronLeft className="w-4 h-4" /> Anterior
          </button>
          {step < 3 && (
            <button
              onClick={() => setStep(s => Math.min(3, s + 1))}
              disabled={step === 0 && !form.mainComplaints}
              className="flex items-center gap-2 bg-rose-brand text-black font-semibold px-5 py-2.5 rounded-xl hover:bg-rose-brand/90 transition-colors disabled:opacity-50"
            >
              Próximo <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
