import { useState } from "react";

const CATEGORIES = [
  { id: "all", label: "Todos" },
  { id: "atencao", label: "Atenção" },
  { id: "memoria", label: "Memória" },
  { id: "emocional", label: "Regulação Emocional" },
  { id: "executivo", label: "Funções Executivas" },
  { id: "sono", label: "Sono & Descanso" },
];

const CONTENT = [
  // ATENÇÃO
  {
    id: 1,
    category: "atencao",
    type: "exercicio",
    title: "Foco de 5 minutos",
    emoji: "🎯",
    time: "5 min",
    description:
      "Escolha um objeto à sua frente. Durante 5 minutos, observe cada detalhe — textura, cor, forma, sombra. Quando a mente divagar, gentilmente traga o foco de volta ao objeto.",
    dica: "Faça isso ao acordar para ativar a atenção antes das atividades do dia.",
  },
  {
    id: 2,
    category: "atencao",
    type: "dica",
    title: "Elimine multitarefas",
    emoji: "🧩",
    time: null,
    description:
      "O cérebro não foi feito para fazer várias coisas ao mesmo tempo. Cada troca de tarefa consome energia cognitiva. Defina blocos de tempo para uma única atividade — sua concentração vai melhorar em semanas.",
    dica: null,
  },
  {
    id: 3,
    category: "atencao",
    type: "exercicio",
    title: "Técnica Pomodoro adaptada",
    emoji: "⏱️",
    time: "25 min",
    description:
      "Trabalhe com foco total por 25 minutos, sem celular ou interrupções. Depois, descanse 5 minutos completamente (não use telas). Repita 3–4 ciclos. A neurociência confirma: pausas curtas protegem a capacidade atencional.",
    dica: "Use um timer físico em vez do celular para evitar distrações.",
  },

  // MEMÓRIA
  {
    id: 4,
    category: "memoria",
    type: "exercicio",
    title: "Revisão espaçada",
    emoji: "🔁",
    time: "10 min",
    description:
      "Ao aprender algo novo, revise após 1 dia, depois 3 dias, depois 1 semana, depois 1 mês. Essa progressão fortalece o traço de memória no hipocampo e reduz o esquecimento natural.",
    dica: "Anote o que quer lembrar logo após aprender — o ato de escrever já reforça a memória.",
  },
  {
    id: 5,
    category: "memoria",
    type: "exercicio",
    title: "Técnica do palácio da memória",
    emoji: "🏛️",
    time: "15 min",
    description:
      "Imagine um lugar que você conhece bem (sua casa, por exemplo). Associe cada informação que precisa lembrar a um cômodo específico, com uma imagem visual marcante. Para recuperar, 'passeie' pelo lugar mentalmente.",
    dica: "Quanto mais absurda ou engraçada a imagem, mais fácil será lembrar.",
  },
  {
    id: 6,
    category: "memoria",
    type: "dica",
    title: "Sono e memória são inseparáveis",
    emoji: "😴",
    time: null,
    description:
      "Durante o sono profundo, o hipocampo transfere memórias para o córtex — consolidando o que foi aprendido. Dormir mal é uma das maiores causas de falhas de memória. Priorizar o sono não é preguiça, é neurociência.",
    dica: null,
  },

  // REGULAÇÃO EMOCIONAL
  {
    id: 7,
    category: "emocional",
    type: "exercicio",
    title: "Respiração 4-7-8",
    emoji: "🌬️",
    time: "5 min",
    description:
      "Inspire pelo nariz contando 4 segundos. Segure contando 7 segundos. Expire lentamente pela boca contando 8 segundos. Repita 4 vezes. Essa técnica ativa o sistema nervoso parassimpático e reduz a ativação do estresse em minutos.",
    dica: "Use sempre que sentir ansiedade, irritação ou sobrecarga.",
  },
  {
    id: 8,
    category: "emocional",
    type: "exercicio",
    title: "Diário de emoções",
    emoji: "📓",
    time: "10 min",
    description:
      "Ao final do dia, escreva: (1) Qual emoção predominou hoje? (2) O que a desencadeou? (3) Como seu corpo reagiu? (4) O que você fez com ela? Nomear emoções reduz a ativação da amígdala — isso é neurociência aplicada.",
    dica: "Não julgue o que escrever. O objetivo é observar, não corrigir.",
  },
  {
    id: 9,
    category: "emocional",
    type: "dica",
    title: "Emoções são informação, não problema",
    emoji: "💡",
    time: null,
    description:
      "Emoções difíceis — ansiedade, tristeza, raiva — existem para comunicar algo. Tentar suprimi-las aumenta sua intensidade. A regulação emocional começa em reconhecer, nomear e acolher o que sente antes de tentar mudar.",
    dica: null,
  },
  {
    id: 10,
    category: "emocional",
    type: "exercicio",
    title: "Grounding 5-4-3-2-1",
    emoji: "🌱",
    time: "3 min",
    description:
      "Quando sentir ansiedade ou dissociação: nomeie 5 coisas que vê, 4 que pode tocar, 3 que ouve, 2 que cheira, 1 que pode saborear. Essa técnica ancora o sistema nervoso no momento presente, interrompendo o ciclo de ruminação.",
    dica: "Especialmente útil em crises de ansiedade ou pânico.",
  },

  // FUNÇÕES EXECUTIVAS
  {
    id: 11,
    category: "executivo",
    type: "exercicio",
    title: "Planejamento reverso",
    emoji: "🗺️",
    time: "10 min",
    description:
      "Escolha uma meta ou tarefa. Comece pelo resultado final e vá voltando: o que precisa acontecer logo antes? E antes disso? Continue até chegar ao que pode fazer agora. Isso ativa o córtex pré-frontal e torna planos abstratos em passos concretos.",
    dica: "Escreva no papel — externalizar o planejamento reduz a carga cognitiva.",
  },
  {
    id: 12,
    category: "executivo",
    type: "dica",
    title: "Reduza decisões irrelevantes",
    emoji: "⚡",
    time: null,
    description:
      "Cada decisão — mesmo pequena — consome recursos executivos. Automatize o que puder: mesma rotina matinal, refeições planejadas, roupa preparada à noite. Isso preserva energia cognitiva para decisões que realmente importam.",
    dica: null,
  },
  {
    id: 13,
    category: "executivo",
    type: "exercicio",
    title: "Regra dos 2 minutos",
    emoji: "⚙️",
    time: "contínuo",
    description:
      "Se uma tarefa leva menos de 2 minutos para ser feita, faça agora. Se leva mais, agende ou delegue. Essa regra simples reduz a pilha de pendências que sobrecarrega a memória de trabalho e gera procrastinação.",
    dica: "Aplique na caixa de entrada de e-mails, mensagens e pequenas tarefas do dia.",
  },

  // SONO
  {
    id: 14,
    category: "sono",
    type: "dica",
    title: "Higiene do sono",
    emoji: "🌙",
    time: null,
    description:
      "Mantenha horários regulares de dormir e acordar — mesmo nos fins de semana. O relógio circadiano é treinável. Evite telas 1h antes de dormir, mantenha o quarto escuro e fresco. Pequenas mudanças têm impacto enorme na qualidade cognitiva do dia seguinte.",
    dica: null,
  },
  {
    id: 15,
    category: "sono",
    type: "exercicio",
    title: "Relaxamento muscular progressivo",
    emoji: "💆",
    time: "10 min",
    description:
      "Deite-se. Tensione cada grupo muscular por 5 segundos e solte — começa pelos pés, sobe pelas pernas, abdômen, braços, ombros, rosto. Esse contraste tensão-relaxamento sinaliza ao sistema nervoso que é seguro descansar.",
    dica: "Faça na cama, logo antes de dormir.",
  },
  {
    id: 16,
    category: "sono",
    type: "exercicio",
    title: "Técnica 4-7-8 para dormir",
    emoji: "🌌",
    time: "5 min",
    description:
      "Na cama, com os olhos fechados: inspire 4 segundos, segure 7, expire 8. Repita até adormecer. Essa respiração reduz a frequência cardíaca e os níveis de cortisol, preparando o sistema nervoso para o sono profundo.",
    dica: "Combine com um ambiente completamente escuro para melhores resultados.",
  },
];

export default function PatientPortal() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [activeType, setActiveType] = useState<"all" | "exercicio" | "dica">("all");
  const [expanded, setExpanded] = useState<number | null>(null);

  const filtered = CONTENT.filter((c) => {
    const catOk = activeCategory === "all" || c.category === activeCategory;
    const typeOk = activeType === "all" || c.type === activeType;
    return catOk && typeOk;
  });

  return (
    <div className="min-h-screen bg-[var(--surface)] text-white">
      {/* Header */}
      <header className="bg-[var(--surface-2)] border-b border-white/10">
        <div className="max-w-3xl mx-auto px-6 py-6">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[var(--rose-brand)] to-[var(--lilac-brand)] flex items-center justify-center flex-shrink-0">
              <span className="text-white text-base">🧠</span>
            </div>
            <div>
              <h1 className="text-white font-bold text-lg leading-tight">Dra. Thaís Oliveira</h1>
              <p className="text-gray-400 text-xs">Neuropsicologia · Reabilitação Neurocognitiva · Regulação Neuroemocional</p>
            </div>
          </div>
          <p className="text-gray-400 text-sm mt-4 leading-relaxed">
            Aqui você encontra dicas e exercícios selecionados para apoiar sua jornada entre as sessões. Explore por tema e pratique no seu ritmo.
          </p>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">
        {/* Filtro tipo */}
        <div className="flex gap-2">
          {([["all", "Todos"], ["exercicio", "Exercícios"], ["dica", "Dicas"]] as const).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setActiveType(val)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all border ${
                activeType === val
                  ? "bg-[var(--rose-brand)] border-[var(--rose-brand)] text-white"
                  : "border-white/10 text-gray-400 hover:text-white hover:border-white/20"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Filtro categoria */}
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all border ${
                activeCategory === cat.id
                  ? "bg-[var(--lilac-brand)]/20 border-[var(--lilac-brand)]/60 text-[var(--lilac-brand)]"
                  : "border-white/10 text-gray-500 hover:text-gray-300 hover:border-white/20"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Cards */}
        <div className="space-y-3">
          {filtered.length === 0 && (
            <p className="text-gray-500 text-sm text-center py-12">Nenhum conteúdo encontrado para esse filtro.</p>
          )}
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-[var(--surface-2)] border border-white/8 rounded-2xl overflow-hidden"
            >
              <button
                className="w-full text-left px-5 py-4 flex items-start gap-4"
                onClick={() => setExpanded(expanded === item.id ? null : item.id)}
              >
                <span className="text-2xl flex-shrink-0 mt-0.5">{item.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        item.type === "exercicio"
                          ? "bg-[var(--rose-brand)]/15 text-[var(--rose-brand)]"
                          : "bg-[var(--lilac-brand)]/15 text-[var(--lilac-brand)]"
                      }`}
                    >
                      {item.type === "exercicio" ? "Exercício" : "Dica"}
                    </span>
                    {item.time && (
                      <span className="text-xs text-gray-500">⏱ {item.time}</span>
                    )}
                  </div>
                  <p className="text-white font-semibold text-sm">{item.title}</p>
                  {expanded !== item.id && (
                    <p className="text-gray-400 text-xs mt-1 line-clamp-1">{item.description}</p>
                  )}
                </div>
                <span className="text-gray-500 text-xs flex-shrink-0 mt-1">
                  {expanded === item.id ? "▲" : "▼"}
                </span>
              </button>

              {expanded === item.id && (
                <div className="px-5 pb-5 pt-0 border-t border-white/8">
                  <p className="text-gray-300 text-sm leading-relaxed mt-4">{item.description}</p>
                  {item.dica && (
                    <div className="mt-4 bg-[var(--rose-brand)]/8 border border-[var(--rose-brand)]/20 rounded-xl px-4 py-3">
                      <p className="text-[var(--rose-brand)] text-xs font-semibold mb-1">💬 Dica da Dra. Thaís</p>
                      <p className="text-gray-300 text-xs leading-relaxed">{item.dica}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-white/10 text-center">
          <p className="text-gray-600 text-xs">
            Este conteúdo é informativo e complementa, mas não substitui, o acompanhamento clínico individual.
          </p>
        </div>
      </div>
    </div>
  );
}
