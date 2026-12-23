import React, { useState, useEffect } from 'react';
import { NivelHumor, RegistroEmocao, SpecialtyType } from '../../types';
import { getSpecialtyConfig } from '../../config/specialtyConfig';
import { Zap, Moon, BatteryCharging, MessageSquare, Sparkles, Palette, Clock, Activity, Pill, CheckCircle2, Check } from 'lucide-react';
import { TEMAS_TEEN, resolveTheme } from './diaryThemes';

interface TeenEmotionTrackerProps {
  pacienteNome: string;
  onSalvar: (dados: Omit<RegistroEmocao, 'id'>) => void;
  temaPadrao?: string;
  specialty?: SpecialtyType;
  onAtualizarPreferencia?: (tema: string) => void;
}

const TEEN_MOODS: { nivel: NivelHumor; emoji: string; label: string; desc: string; color: string }[] = [
  { nivel: 5, emoji: '⚡', label: 'No Topo', desc: 'Energia alta e focado', color: 'from-fuchsia-500 to-purple-600' },
  { nivel: 4, emoji: '✨', label: 'Suave', desc: 'Tranquilo e sob controle', color: 'from-cyan-500 to-blue-600' },
  { nivel: 3, emoji: '😐', label: 'Automático', desc: 'Dia neutro e comum', color: 'from-slate-500 to-zinc-600' },
  { nivel: 2, emoji: '🌧️', label: 'Desanimado', desc: 'Pesado ou frustrado', color: 'from-amber-500 to-orange-600' },
  { nivel: 1, emoji: '💥', label: 'Esgotado', desc: 'Bateria zerada ou crise', color: 'from-rose-500 to-red-600' },
];

const ESTILOS_TEEN = [
  { id: 'gamer', label: '⚡ Gamer' },
  { id: 'lofi', label: '🎧 Lo-Fi' },
  { id: 'indie', label: '🪐 Indie' },
  { id: 'criativo', label: '🎨 Criativo' },
  { id: 'street', label: '🛹 Street' },
];

const ENERGIA_TEEN = [
  '🔋 Alta',
  '⚖️ Média',
  '🪫 Baixa',
  '🛌 Exausto',
  '⚡ Agitado',
  '🌀 Oscilando',
];

const TEEN_TAGS = [
  'Música me salvou',
  'Rolando feed por horas',
  'Estudos e provas',
  'Pensamentos acelerados',
  'Bateria social zerada',
  'Conversa com amigos',
  'Clima pesado em casa',
  'Exercício físico',
  'Insônia de madrugada',
  'Alimentação irregular',
  'Foco excelente hoje',
  'Sentimento de solidão',
  'Pressão por resultados',
  'Ansiedade social',
  'Conquista pessoal',
  'Tempo para mim',
  'Comparação nas redes',
  'Coração acelerado',
  'Desabafo sincero',
  'Hobby que curto',
];

export const TeenEmotionTracker: React.FC<TeenEmotionTrackerProps> = ({
  pacienteNome,
  onSalvar,
  temaPadrao = 'cyberpunk',
  specialty = 'psiquiatria',
  onAtualizarPreferencia,
}) => {
  const specCfg = getSpecialtyConfig(specialty);
  const [humor, setHumor] = useState<NivelHumor | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [praticasRealizadas, setPraticasRealizadas] = useState<string[]>([]);
  const [bateriaSocial, setBateriaSocial] = useState<number>(75);
  const [energiaFisica, setEnergiaFisica] = useState<string>('⚖️ Média');
  const [tempoTela, setTempoTela] = useState<string>('2 a 4h');
  const [focoProdutividade, setFocoProdutividade] = useState<string>('Foco Estável');
  const [qualidadeSono, setQualidadeSono] = useState<'bom' | 'regular' | 'pessimo' | undefined>(undefined);
  const [tomouMedicacao, setTomouMedicacao] = useState<boolean>(true);
  const [desabafo, setDesabafo] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const [temaAtivo, setTemaAtivo] = useState(resolveTheme('teen', temaPadrao).id);
  const [estiloAtivo, setEstiloAtivo] = useState('⚡ Gamer');
  const [mostrarPersonalizacao, setMostrarPersonalizacao] = useState(false);
  const [personalizacaoSalva, setPersonalizacaoSalva] = useState(false);

  useEffect(() => {
    setTemaAtivo(resolveTheme('teen', temaPadrao).id);
  }, [temaPadrao]);

  const temaObj = resolveTheme('teen', temaAtivo);

  const handleTrocarTema = (novoTema: string) => {
    setTemaAtivo(novoTema);
    if (onAtualizarPreferencia) {
      onAtualizarPreferencia(novoTema);
    }
  };

  const handleSalvarPersonalizacao = () => {
    if (onAtualizarPreferencia) {
      onAtualizarPreferencia(temaAtivo);
    }
    setMostrarPersonalizacao(false);
    setPersonalizacaoSalva(true);
    setTimeout(() => setPersonalizacaoSalva(false), 2500);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!humor) return;

    const moodObj = TEEN_MOODS.find((m) => m.nivel === humor);

    onSalvar({
      pacienteId: '',
      dataHora: new Date().toISOString(),
      nivelHumor: humor,
      emocoesPrimarias: [moodObj ? moodObj.label : ''],
      gatilhos: selectedTags,
      ...(qualidadeSono ? { qualidadeSono } : {}),
      ...(specCfg.diarioMostraMedicacaoPadrao ? { tomouMedicacao } : {}),
      ...(praticasRealizadas.length > 0 ? { praticasRealizadas } : {}),
      anotacaoLivre: desabafo.trim() || undefined,
      modoUsado: 'teen',
      bateriaSocial,
      energiaFisica,
      tempoTela,
      focoProdutividade,
      estiloIdentidade: estiloAtivo,
      temaVisual: temaAtivo,
    });

    setIsSubmitted(true);
  };

  if (isSubmitted) {
    return (
      <div className={`p-6 sm:p-8 rounded-3xl text-center space-y-4 shadow-2xl border-2 transition-all ${temaObj.cardClass}`}>
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto shadow-lg ${temaObj.saveButton}`}>
          <Zap className="w-8 h-8 text-white" />
        </div>
        <h2 className="text-2xl font-black tracking-tight">Check-in Concluído! ⚡</h2>
        <p className={`text-base max-w-sm mx-auto ${temaObj.isDark ? 'text-slate-300' : 'text-slate-600'}`}>
          Valeu, {pacienteNome.split(' ')[0]}. Seu momento ficou registrado com sigilo para o seu terapeuta acompanhar.
        </p>
        <button
          type="button"
          onClick={() => {
            setIsSubmitted(false);
            setHumor(null);
            setSelectedTags([]);
            setQualidadeSono(undefined);
            setDesabafo('');
          }}
          className={`mt-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${temaObj.saveButton}`}
        >
          Fazer Novo Registro
        </button>
      </div>
    );
  }

  return (
    <div className={`p-4 sm:p-6 rounded-3xl border-2 shadow-xl space-y-6 transition-all duration-300 ${temaObj.cardClass}`}>
      
      {/* Topo com Vibe e Personalização */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs font-black uppercase tracking-wider ${temaObj.isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Diário Jovem
            </span>
            <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold border ${temaObj.headerBadge}`}>
              {estiloAtivo}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight mt-0.5 truncate">
            E aí, {pacienteNome.split(' ')[0]}?
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {personalizacaoSalva && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
              <Check className="w-3 h-3" />
              Salvo
            </span>
          )}
          <button
            type="button"
            onClick={() => setMostrarPersonalizacao(!mostrarPersonalizacao)}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-sm font-bold flex items-center gap-1.5 transition-all shrink-0 ${
              mostrarPersonalizacao ? temaObj.chipActive : temaObj.chipIdle
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Personalizar</span>
          </button>
        </div>
      </div>

      {/* Painel Expansível de Temas */}
      {mostrarPersonalizacao && (
        <div className={`p-4 rounded-2xl border space-y-4 transition-all ${temaObj.panelClass}`}>
          <div>
            <label className={`text-sm font-bold block mb-2 ${temaObj.isDark ? 'text-slate-200' : 'text-slate-700'}`}>
              Tema da Interface:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {TEMAS_TEEN.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTrocarTema(t.id)}
                  className={`min-h-[44px] p-2.5 rounded-xl text-sm font-bold border transition-all flex items-center justify-center gap-2 ${
                    temaAtivo === t.id
                      ? `${t.chipActive} ring-2 ${t.ringColor}`
                      : temaObj.chipIdle
                  }`}
                >
                  <span className="flex items-center -space-x-1 shrink-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/70"
                      style={{ backgroundColor: t.swatches[0] }}
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/40"
                      style={{ backgroundColor: t.swatches[1] }}
                    />
                  </span>
                  <span className="truncate">{t.nome}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={`text-sm font-bold block mb-2 ${temaObj.isDark ? 'text-slate-200' : 'text-slate-700'}`}>
              Seu Estilo:
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {ESTILOS_TEEN.map((est) => (
                <button
                  key={est.id}
                  type="button"
                  onClick={() => setEstiloAtivo(est.label)}
                  className={`min-h-[40px] p-2 rounded-xl text-sm font-bold border transition-all text-center ${
                    estiloAtivo === est.label ? temaObj.chipActive : temaObj.chipIdle
                  }`}
                >
                  {est.label}
                </button>
              ))}
            </div>
          </div>

          <div className={`pt-2 border-t flex justify-end ${temaObj.isDark ? 'border-white/10' : 'border-slate-200/70'}`}>
            <button
              type="button"
              onClick={handleSalvarPersonalizacao}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-sm font-bold shadow-sm flex items-center gap-1.5 transition-all ${temaObj.saveButton}`}
            >
              <Check className="w-4 h-4" />
              <span>Salvar Personalização</span>
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        
        {/* 1. Vibe Geral */}
        <div className="space-y-2">
          <label className={`text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 ${temaObj.isDark ? 'text-slate-200' : 'text-slate-800'}`}>
            <Zap className={`w-4 h-4 ${temaObj.accentText}`} />
            <span>1. Qual é a sua vibe geral agora?</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {TEEN_MOODS.map((m) => (
              <button
                key={m.nivel}
                type="button"
                onClick={() => setHumor(m.nivel)}
                className={`min-h-[54px] p-3 rounded-2xl border text-center transition-all flex sm:flex-col items-center justify-between sm:justify-center gap-2 ${
                  humor === m.nivel
                    ? `bg-gradient-to-tr ${m.color} border-white shadow-lg text-white sm:scale-105 ring-2 ${temaObj.ringColor} font-black`
                    : temaObj.chipIdle
                }`}
              >
                <span className="text-2xl shrink-0">{m.emoji}</span>
                <div className="text-left sm:text-center flex-1 sm:flex-initial">
                  <p className="text-sm font-bold">{m.label}</p>
                  <p className="text-xs opacity-80 sm:hidden">{m.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 2. Bateria Social & Energia Física */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className={`space-y-2.5 p-3.5 rounded-2xl border ${temaObj.panelClass}`}>
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5">
                <BatteryCharging className={`w-4 h-4 ${temaObj.accentText}`} />
                <span>2. Bateria Social</span>
              </label>
              <span className={`text-sm font-mono font-bold ${temaObj.accentText}`}>{bateriaSocial}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="25"
              value={bateriaSocial}
              onChange={(e) => setBateriaSocial(Number(e.target.value))}
              className="w-full accent-current cursor-pointer"
            />
            <div className={`flex justify-between text-xs font-semibold px-0.5 ${temaObj.isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              <span>0%</span>
              <span>25%</span>
              <span>50%</span>
              <span>75%</span>
              <span>100%</span>
            </div>
          </div>

          <div className={`p-3.5 rounded-2xl border space-y-2 ${temaObj.panelClass}`}>
            <label className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Activity className={`w-4 h-4 ${temaObj.accentText}`} />
              <span>Energia Física</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {ENERGIA_TEEN.map((en) => (
                <button
                  key={en}
                  type="button"
                  onClick={() => setEnergiaFisica(en)}
                  className={`min-h-[40px] p-2 rounded-xl text-sm leading-snug font-bold border text-center transition-all ${
                    energiaFisica === en ? temaObj.chipActive : temaObj.chipIdle
                  }`}
                >
                  {en}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Tempo de Tela & Foco */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className={`p-3.5 rounded-2xl border space-y-2 ${temaObj.panelClass}`}>
            <label className="text-sm font-bold flex items-center gap-1.5">
              <Clock className={`w-3.5 h-3.5 ${temaObj.accentText}`} />
              <span>3. Tempo de Tela</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {['Menos de 2h', '2 a 4h', '4 a 6h', 'Mais de 6h'].map((temp) => (
                <button
                  key={temp}
                  type="button"
                  onClick={() => setTempoTela(temp)}
                  className={`min-h-[40px] p-2 rounded-xl text-sm leading-snug font-bold border text-center transition-all ${
                    tempoTela === temp ? temaObj.chipActive : temaObj.chipIdle
                  }`}
                >
                  {temp}
                </button>
              ))}
            </div>
          </div>

          <div className={`p-3.5 rounded-2xl border space-y-2 ${temaObj.panelClass}`}>
            <label className="text-sm font-bold flex items-center gap-1.5">
              <Sparkles className={`w-3.5 h-3.5 ${temaObj.accentText}`} />
              <span>4. Foco</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {['Hiperfoco', 'Foco Estável', 'Disperso', 'Procrastinação', 'Mente acelerada', 'Bloqueio mental'].map((fc) => (
                <button
                  key={fc}
                  type="button"
                  onClick={() => setFocoProdutividade(fc)}
                  className={`min-h-[40px] p-2 rounded-xl text-sm leading-snug font-bold border text-center transition-all ${
                    focoProdutividade === fc ? temaObj.chipActive : temaObj.chipIdle
                  }`}
                >
                  {fc}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4. Sono & Medicação */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className={`p-3.5 rounded-2xl border space-y-2 ${temaObj.panelClass}`}>
            <label className="text-sm font-bold flex items-center gap-1.5">
              <Moon className={`w-3.5 h-3.5 ${temaObj.accentText}`} />
              <span>5. Sono da Noite</span>
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setQualidadeSono((prev) => (prev === 'bom' ? undefined : 'bom'))}
                className={`min-h-[42px] p-2 rounded-xl text-[13px] sm:text-sm font-bold border transition-all ${
                  qualidadeSono === 'bom'
                    ? 'bg-emerald-600 text-white border-emerald-400'
                    : temaObj.chipIdle
                }`}
              >
                Bom
              </button>
              <button
                type="button"
                onClick={() => setQualidadeSono((prev) => (prev === 'regular' ? undefined : 'regular'))}
                className={`min-h-[42px] p-2 rounded-xl text-[13px] sm:text-sm font-bold border transition-all ${
                  qualidadeSono === 'regular'
                    ? 'bg-amber-600 text-white border-amber-400'
                    : temaObj.chipIdle
                }`}
              >
                Agitado
              </button>
              <button
                type="button"
                onClick={() => setQualidadeSono((prev) => (prev === 'pessimo' ? undefined : 'pessimo'))}
                className={`min-h-[42px] p-2 rounded-xl text-[13px] sm:text-sm font-bold border transition-all ${
                  qualidadeSono === 'pessimo'
                    ? 'bg-rose-600 text-white border-rose-400'
                    : temaObj.chipIdle
                }`}
              >
                Insônia
              </button>
            </div>
          </div>

          <div className={`p-3.5 rounded-2xl border space-y-2 ${temaObj.panelClass}`}>
            {specCfg.diarioMostraMedicacaoPadrao ? (
              <>
                <label className="text-sm font-bold flex items-center gap-1.5">
                  <Pill className={`w-3.5 h-3.5 ${temaObj.accentText}`} />
                  <span>6. Medicação Hoje</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTomouMedicacao(true)}
                    className={`min-h-[42px] p-2 rounded-xl text-sm leading-snug font-bold border transition-all ${
                      tomouMedicacao ? temaObj.chipActive : temaObj.chipIdle
                    }`}
                  >
                    Sim, tomei
                  </button>
                  <button
                    type="button"
                    onClick={() => setTomouMedicacao(false)}
                    className={`min-h-[42px] p-2 rounded-xl text-sm leading-snug font-bold border transition-all ${
                      !tomouMedicacao
                        ? 'bg-rose-600 text-white border-rose-400'
                        : temaObj.chipIdle
                    }`}
                  >
                    Não tomei
                  </button>
                </div>
              </>
            ) : (
              <>
                <label className="text-sm font-bold flex items-center gap-1.5">
                  <CheckCircle2 className={`w-3.5 h-3.5 ${temaObj.accentText}`} />
                  <span>6. {specCfg.diarioLabelPraticas}</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {specCfg.diarioPraticasLista.map((pr) => (
                    <button
                      key={pr}
                      type="button"
                      onClick={() =>
                        setPraticasRealizadas((prev) =>
                          prev.includes(pr) ? prev.filter((x) => x !== pr) : [...prev, pr]
                        )
                      }
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl text-sm leading-snug font-semibold border transition-all ${
                        praticasRealizadas.includes(pr) ? temaObj.chipActive : temaObj.chipIdle
                      }`}
                    >
                      {pr}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* 5. Tags Rápidas */}
        <div className="space-y-2">
          <label className={`text-sm font-bold uppercase tracking-wider block ${temaObj.isDark ? 'text-slate-200' : 'text-slate-800'}`}>
            7. O que marcou o seu dia?
          </label>
          <div className="flex flex-wrap gap-2">
            {TEEN_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-sm leading-snug font-semibold border transition-all ${
                  selectedTags.includes(tag) ? temaObj.chipActive : temaObj.chipIdle
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* 6. Desabafo em Texto */}
        <div className="space-y-1.5">
          <label className={`text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 ${temaObj.isDark ? 'text-slate-200' : 'text-slate-800'}`}>
            <MessageSquare className={`w-3.5 h-3.5 ${temaObj.accentText}`} />
            <span>8. Desabafo Livre</span>
          </label>
          <textarea
            rows={2}
            value={desabafo}
            onChange={(e) => setDesabafo(e.target.value)}
            placeholder="Se quiser escrever algo sobre seu dia, fique à vontade..."
            className={`w-full px-3.5 py-2.5 text-base sm:text-sm border rounded-2xl focus:outline-none focus:ring-2 ${temaObj.inputClass}`}
          />
        </div>

        <button
          type="submit"
          disabled={!humor}
          className={`w-full min-h-[48px] py-3.5 rounded-2xl font-black text-base transition-all shadow-lg flex items-center justify-center gap-2 ${
            humor
              ? temaObj.saveButton
              : 'bg-slate-700/60 text-slate-400 cursor-not-allowed'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>Salvar Check-in</span>
        </button>

      </form>
    </div>
  );
};
