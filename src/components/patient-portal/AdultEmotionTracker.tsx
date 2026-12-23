import React, { useState, useEffect } from 'react';
import { NivelHumor, RegistroEmocao, SpecialtyType } from '../../types';
import { getSpecialtyConfig } from '../../config/specialtyConfig';
import { Moon, Pill, Sparkles, CheckCircle2, Palette, Activity, Brain, Battery, Utensils, Check } from 'lucide-react';
import { TEMAS_ADULTO, resolveTheme } from './diaryThemes';

interface AdultEmotionTrackerProps {
  pacienteNome: string;
  onSalvar: (dados: Omit<RegistroEmocao, 'id'>) => void;
  temaPadrao?: string;
  specialty?: SpecialtyType;
  onAtualizarPreferencia?: (tema: string) => void;
}

const ADULT_MOODS: { nivel: NivelHumor; label: string; sublabel: string; color: string; border: string }[] = [
  { nivel: 5, label: 'Muito Bem', sublabel: 'Pleno e em equilíbrio', color: 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200', border: 'border-emerald-500' },
  { nivel: 4, label: 'Bem', sublabel: 'Disposto e calmo', color: 'bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-200', border: 'border-teal-500' },
  { nivel: 3, label: 'Neutro', sublabel: 'Dia equilibrado', color: 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100', border: 'border-slate-400' },
  { nivel: 2, label: 'Difícil', sublabel: 'Desânimo ou ansiedade', color: 'bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200', border: 'border-amber-500' },
  { nivel: 1, label: 'Muito Difícil', sublabel: 'Crise ou sobrecarga', color: 'bg-rose-50 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200', border: 'border-rose-500' },
];

const EMOCOES_LISTA = [
  'Ansiedade', 'Calma', 'Gratidão', 'Tristeza', 'Irritação',
  'Sobrecarga', 'Esperança', 'Entusiasmo', 'Vazio', 'Insegurança',
  'Foco', 'Cansaço Mental', 'Culpa', 'Alívio',
  'Frustração', 'Solidão', 'Medo', 'Orgulho'
];

const SINTOMAS_FISICOS = [
  'Tensão Muscular', 'Dor de Cabeça', 'Taquicardia', 'Aperto Torácico',
  'Fadiga Corporal', 'Falta de Ar', 'Nó na Garganta', 'Desconforto Gástrico',
  'Tontura', 'Tremores', 'Sudorese', 'Bruxismo', 'Sem Sintomas'
];

const GATILHOS_LISTA = [
  'Carreira', 'Família', 'Relacionamento', 'Sono Insuficiente',
  'Finanças', 'Saúde Física', 'Exercício Físico', 'Cobrança Interna',
  'Conflito Interpessoal', 'Lazer e Descanso', 'Sobrecarga Doméstica', 'Redes Sociais',
  'Isolamento', 'Notícias', 'Saudade', 'Mudança de Rotina'
];

const ENERGIA_OPCOES = ['Alta', 'Moderada', 'Baixa', 'Exaustão', 'Agitada', 'Oscilante'];
const ALIMENTACAO_OPCOES = ['Regular', 'Saudável', 'Desregulada', 'Sem Apetite', 'Compulsão', 'Pulei Refeições'];
const HORAS_SONO_OPCOES = ['Menos de 5h', '5 a 7h', '7 a 9h', 'Mais de 9h'];

export const AdultEmotionTracker: React.FC<AdultEmotionTrackerProps> = ({
  pacienteNome,
  onSalvar,
  temaPadrao = 'zen_sage',
  specialty = 'psiquiatria',
  onAtualizarPreferencia,
}) => {
  const specCfg = getSpecialtyConfig(specialty);
  const [humor, setHumor] = useState<NivelHumor | null>(null);
  const [nivelAnsiedade, setNivelAnsiedade] = useState<number>(3);
  const [nivelEstresse, setNivelEstresse] = useState<string>('moderado');
  const [energiaFisica, setEnergiaFisica] = useState<string>('Moderada');
  const [alimentacao, setAlimentacao] = useState<string>('Regular');
  const [emocoes, setEmocoes] = useState<string[]>([]);
  const [sintomasFisicos, setSintomasFisicos] = useState<string[]>([]);
  const [gatilhos, setGatilhos] = useState<string[]>([]);
  const [praticasRealizadas, setPraticasRealizadas] = useState<string[]>([]);
  const [sono, setSono] = useState<'bom' | 'regular' | 'pessimo' | undefined>(undefined);
  const [horasSono, setHorasSono] = useState<string | undefined>(undefined);
  const [medicacao, setMedicacao] = useState<boolean>(true);
  const [anotacao, setAnotacao] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const [temaAtivo, setTemaAtivo] = useState(resolveTheme('adulto', temaPadrao).id);
  const [mostrarPersonalizacao, setMostrarPersonalizacao] = useState(false);
  const [personalizacaoSalva, setPersonalizacaoSalva] = useState(false);

  useEffect(() => {
    setTemaAtivo(resolveTheme('adulto', temaPadrao).id);
  }, [temaPadrao]);

  const temaObj = resolveTheme('adulto', temaAtivo);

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

  const toggleItem = (lista: string[], setLista: React.Dispatch<React.SetStateAction<string[]>>, item: string) => {
    setLista((prev) => (prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!humor) return;

    onSalvar({
      pacienteId: '',
      dataHora: new Date().toISOString(),
      nivelHumor: humor,
      emocoesPrimarias: emocoes,
      gatilhos,
      ...(sono ? { qualidadeSono: sono } : {}),
      ...(horasSono ? { horasSono } : {}),
      ...(specCfg.diarioMostraMedicacaoPadrao ? { tomouMedicacao: medicacao } : {}),
      ...(praticasRealizadas.length > 0 ? { praticasRealizadas } : {}),
      nivelAnsiedade,
      nivelEstresse,
      energiaFisica,
      alimentacao,
      sintomasFisicos,
      anotacaoLivre: anotacao.trim() || undefined,
      modoUsado: 'adulto',
      temaVisual: temaAtivo,
    });

    setIsSubmitted(true);
  };

  if (isSubmitted) {
    return (
      <div className={`border-2 p-6 sm:p-8 rounded-3xl shadow-xl text-center space-y-4 transition-all ${temaObj.cardClass}`}>
        <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto shadow-sm ${temaObj.saveButton}`}>
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold">Registro Concluído</h2>
        <p className={`text-base max-w-sm mx-auto leading-relaxed ${temaObj.isDark ? 'text-slate-300' : 'text-slate-600'}`}>
          Obrigado, {pacienteNome}. Seus dados foram sincronizados com segurança no prontuário do seu profissional.
        </p>
        <button
          type="button"
          onClick={() => {
            setIsSubmitted(false);
            setHumor(null);
            setEmocoes([]);
            setGatilhos([]);
            setSintomasFisicos([]);
            setSono(undefined);
            setHorasSono(undefined);
            setAnotacao('');
          }}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${temaObj.saveButton}`}
        >
          Fazer Novo Registro
        </button>
      </div>
    );
  }

  return (
    <div className={`p-4 sm:p-6 rounded-3xl border-2 shadow-xl space-y-6 transition-all duration-300 ${temaObj.cardClass}`}>
      
      {/* Topo com Título e Personalização de Tema */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <span className={`text-xs font-bold uppercase tracking-wider block ${temaObj.isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {specCfg.id === 'psiquiatria'
              ? 'Acompanhamento Psiquiátrico'
              : specCfg.id === 'psicologia'
              ? 'Acompanhamento Psicológico'
              : 'Acompanhamento Comportamental'}
          </span>
          <h2 className="text-xl sm:text-2xl font-bold mt-0.5 truncate">
            Olá, {pacienteNome.split(' ')[0]}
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
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-sm font-bold border shadow-sm flex items-center gap-1.5 transition-all shrink-0 ${
              mostrarPersonalizacao ? temaObj.chipActive : temaObj.chipIdle
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Personalizar</span>
          </button>
        </div>
      </div>

      {/* Seletor de Tema Adulto */}
      {mostrarPersonalizacao && (
        <div className={`p-4 rounded-2xl border space-y-2.5 transition-all ${temaObj.panelClass}`}>
          <label className={`text-sm font-bold block ${temaObj.isDark ? 'text-slate-200' : 'text-slate-700'}`}>
            Escolha o Tema do Ambiente:
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {TEMAS_ADULTO.map((t) => (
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
                    className="w-3.5 h-3.5 rounded-full border border-slate-300"
                    style={{ backgroundColor: t.swatches[1] }}
                  />
                </span>
                <span className="truncate">{t.nome}</span>
              </button>
            ))}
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
        
        {/* 1. Humor Geral */}
        <div className="space-y-2">
          <label className={`text-sm font-bold uppercase tracking-wider block ${temaObj.isDark ? 'text-slate-200' : 'text-slate-700'}`}>
            1. Como você avalia seu humor hoje?
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {ADULT_MOODS.map((opcao) => (
              <button
                key={opcao.nivel}
                type="button"
                onClick={() => setHumor(opcao.nivel)}
                className={`min-h-[52px] p-3 rounded-2xl border text-left sm:text-center transition-all flex sm:flex-col items-center sm:justify-center justify-between gap-2 ${
                  humor === opcao.nivel
                    ? `${opcao.color} ${opcao.border} shadow-md ring-2 ${temaObj.ringColor} font-bold`
                    : temaObj.chipIdle
                }`}
              >
                <div className="text-base font-bold">{opcao.label}</div>
                <div className="text-xs opacity-80">{opcao.sublabel}</div>
              </button>
            ))}
          </div>
        </div>

        {/* 2. Escala de Ansiedade e Estresse Percebido */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className={`p-3.5 rounded-2xl border space-y-2 ${temaObj.panelClass}`}>
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-amber-500" />
                <span>2. Ansiedade (0 a 10)</span>
              </label>
              <span className={`text-sm font-mono font-bold px-2 py-0.5 rounded-md ${
                nivelAnsiedade <= 3 ? 'bg-emerald-100 text-emerald-800' :
                nivelAnsiedade <= 6 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
              }`}>
                {nivelAnsiedade} de 10
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="10"
              value={nivelAnsiedade}
              onChange={(e) => setNivelAnsiedade(Number(e.target.value))}
              className="w-full accent-current cursor-pointer"
            />
            <div className="flex justify-between text-xs opacity-70 font-medium">
              <span>Sem Ansiedade</span>
              <span>Moderada</span>
              <span>Aguda</span>
            </div>
          </div>

          <div className={`p-3.5 rounded-2xl border space-y-2 ${temaObj.panelClass}`}>
            <label className="text-sm font-bold flex items-center gap-1.5">
              <Brain className="w-3.5 h-3.5 text-indigo-500" />
              <span>3. Estresse Percebido</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {['baixo', 'moderado', 'elevado', 'critico'].map((est) => (
                <button
                  key={est}
                  type="button"
                  onClick={() => setNivelEstresse(est)}
                  className={`min-h-[40px] p-2 rounded-xl text-sm leading-snug font-bold border capitalize transition-all ${
                    nivelEstresse === est ? temaObj.chipActive : temaObj.chipIdle
                  }`}
                >
                  {est === 'critico' ? 'Crítico' : est}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Energia e Alimentação (1 clique) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className={`p-3.5 rounded-2xl border space-y-2 ${temaObj.panelClass}`}>
            <label className="text-sm font-bold flex items-center gap-1.5">
              <Battery className={`w-3.5 h-3.5 ${temaObj.accentText}`} />
              <span>4. Energia Física</span>
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {ENERGIA_OPCOES.map((en) => (
                <button
                  key={en}
                  type="button"
                  onClick={() => setEnergiaFisica(en)}
                  className={`min-h-[40px] p-2 rounded-xl text-sm leading-snug font-bold border transition-all ${
                    energiaFisica === en ? temaObj.chipActive : temaObj.chipIdle
                  }`}
                >
                  {en}
                </button>
              ))}
            </div>
          </div>

          <div className={`p-3.5 rounded-2xl border space-y-2 ${temaObj.panelClass}`}>
            <label className="text-sm font-bold flex items-center gap-1.5">
              <Utensils className={`w-3.5 h-3.5 ${temaObj.accentText}`} />
              <span>5. Alimentação Hoje</span>
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {ALIMENTACAO_OPCOES.map((al) => (
                <button
                  key={al}
                  type="button"
                  onClick={() => setAlimentacao(al)}
                  className={`min-h-[40px] p-2 rounded-xl text-sm leading-snug font-bold border transition-all ${
                    alimentacao === al ? temaObj.chipActive : temaObj.chipIdle
                  }`}
                >
                  {al}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4. Sintomas Físicos */}
        <div className="space-y-2">
          <label className={`text-sm font-bold uppercase tracking-wider block ${temaObj.isDark ? 'text-slate-200' : 'text-slate-700'}`}>
            6. Sintomas Físicos
          </label>
          <div className="flex flex-wrap gap-2">
            {SINTOMAS_FISICOS.map((sintoma) => (
              <button
                key={sintoma}
                type="button"
                onClick={() => toggleItem(sintomasFisicos, setSintomasFisicos, sintoma)}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-sm leading-snug font-semibold border transition-all ${
                  sintomasFisicos.includes(sintoma) ? temaObj.chipActive : temaObj.chipIdle
                }`}
              >
                {sintoma}
              </button>
            ))}
          </div>
        </div>

        {/* 5. Sentimentos Predominantes */}
        <div className="space-y-2">
          <label className={`text-sm font-bold uppercase tracking-wider block ${temaObj.isDark ? 'text-slate-200' : 'text-slate-700'}`}>
            7. Sentimentos Predominantes
          </label>
          <div className="flex flex-wrap gap-2">
            {EMOCOES_LISTA.map((emocao) => (
              <button
                key={emocao}
                type="button"
                onClick={() => toggleItem(emocoes, setEmocoes, emocao)}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-sm leading-snug font-semibold border transition-all ${
                  emocoes.includes(emocao) ? temaObj.chipActive : temaObj.chipIdle
                }`}
              >
                {emocao}
              </button>
            ))}
          </div>
        </div>

        {/* 6. Gatilhos do Dia */}
        <div className="space-y-2">
          <label className={`text-sm font-bold uppercase tracking-wider block ${temaObj.isDark ? 'text-slate-200' : 'text-slate-700'}`}>
            8. Fatores e Gatilhos
          </label>
          <div className="flex flex-wrap gap-2">
            {GATILHOS_LISTA.map((gatilho) => (
              <button
                key={gatilho}
                type="button"
                onClick={() => toggleItem(gatilhos, setGatilhos, gatilho)}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-sm leading-snug font-semibold border transition-all ${
                  gatilhos.includes(gatilho) ? temaObj.chipActive : temaObj.chipIdle
                }`}
              >
                {gatilho}
              </button>
            ))}
          </div>
        </div>

        {/* 7. Sono, Duração e Medicamentos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className={`p-3.5 rounded-2xl border space-y-2.5 ${temaObj.panelClass}`}>
            <label className="text-sm font-bold flex items-center gap-1.5">
              <Moon className={`w-3.5 h-3.5 ${temaObj.accentText}`} />
              <span>9. Sono da Última Noite</span>
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setSono((prev) => (prev === 'bom' ? undefined : 'bom'))}
                className={`min-h-[40px] px-1.5 py-2 rounded-xl text-[13px] sm:text-sm font-bold border transition-all ${
                  sono === 'bom' ? temaObj.chipActive : temaObj.chipIdle
                }`}
              >
                Repousante
              </button>
              <button
                type="button"
                onClick={() => setSono((prev) => (prev === 'regular' ? undefined : 'regular'))}
                className={`min-h-[40px] px-1.5 py-2 rounded-xl text-[13px] sm:text-sm font-bold border transition-all ${
                  sono === 'regular'
                    ? 'bg-amber-500 text-white border-amber-500'
                    : temaObj.chipIdle
                }`}
              >
                Agitado
              </button>
              <button
                type="button"
                onClick={() => setSono((prev) => (prev === 'pessimo' ? undefined : 'pessimo'))}
                className={`min-h-[40px] px-1.5 py-2 rounded-xl text-[13px] sm:text-sm font-bold border transition-all ${
                  sono === 'pessimo'
                    ? 'bg-rose-600 text-white border-rose-600'
                    : temaObj.chipIdle
                }`}
              >
                Insônia
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
              {HORAS_SONO_OPCOES.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHorasSono((prev) => (prev === h ? undefined : h))}
                  className={`min-h-[36px] px-2 py-1 rounded-lg text-[13px] font-semibold border transition-all ${
                    horasSono === h ? temaObj.chipActive : temaObj.chipIdle
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          <div className={`p-3.5 rounded-2xl border space-y-2 ${temaObj.panelClass}`}>
            {specCfg.diarioMostraMedicacaoPadrao ? (
              <>
                <label className="text-sm font-bold flex items-center gap-1.5">
                  <Pill className={`w-3.5 h-3.5 ${temaObj.accentText}`} />
                  <span>10. Adesão Medicamentosa</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMedicacao(true)}
                    className={`min-h-[42px] p-2 rounded-xl text-sm leading-snug font-bold border transition-all ${
                      medicacao ? temaObj.chipActive : temaObj.chipIdle
                    }`}
                  >
                    Sim, tomei
                  </button>
                  <button
                    type="button"
                    onClick={() => setMedicacao(false)}
                    className={`min-h-[42px] p-2 rounded-xl text-sm leading-snug font-bold border transition-all ${
                      !medicacao
                        ? 'bg-rose-600 text-white border-rose-600'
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
                  <span>10. {specCfg.diarioLabelPraticas}</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {specCfg.diarioPraticasLista.map((pr) => (
                    <button
                      key={pr}
                      type="button"
                      onClick={() => toggleItem(praticasRealizadas, setPraticasRealizadas, pr)}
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

        {/* 8. Reflexão Livre */}
        <div className="space-y-1.5">
          <label className={`text-sm font-bold uppercase tracking-wider block ${temaObj.isDark ? 'text-slate-200' : 'text-slate-700'}`}>
            11. Reflexão Livre
          </label>
          <textarea
            rows={3}
            value={anotacao}
            onChange={(e) => setAnotacao(e.target.value)}
            placeholder="Qual pensamento predominou em sua mente hoje? Como ele fez você se sentir?"
            className={`w-full px-3.5 py-2.5 text-base sm:text-sm border rounded-2xl focus:outline-none focus:ring-2 ${temaObj.inputClass}`}
          />
        </div>

        <button
          type="submit"
          disabled={!humor}
          className={`w-full min-h-[48px] py-3.5 rounded-2xl font-bold text-base transition-all shadow-md flex items-center justify-center gap-2 ${
            humor
              ? temaObj.saveButton
              : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Salvar no Prontuário</span>
        </button>

      </form>
    </div>
  );
};
