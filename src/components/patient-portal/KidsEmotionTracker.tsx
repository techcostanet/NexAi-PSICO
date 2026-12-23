import React, { useState, useEffect } from 'react';
import { NivelHumor, RegistroEmocao } from '../../types';
import { Sparkles, Heart, Star, Palette, Users, Smile, Check } from 'lucide-react';
import { TEMAS_KIDS, resolveTheme } from './diaryThemes';

interface KidsEmotionTrackerProps {
  pacienteNome: string;
  onSalvar: (dados: Omit<RegistroEmocao, 'id'>) => void;
  temaPadrao?: string;
  mascotePadrao?: string;
  onAtualizarPreferencia?: (tema: string, mascote: string) => void;
}

interface EmotionOption {
  nivel: NivelHumor;
  nome: string;
  emoji: string;
  corBg: string;
  corBorda: string;
  descricao: string;
}

const KIDS_EMOTIONS: EmotionOption[] = [
  {
    nivel: 5,
    nome: 'Super Feliz',
    emoji: '⭐',
    corBg: 'from-amber-400 to-yellow-300',
    corBorda: 'border-amber-400',
    descricao: 'Muito animado e alegre hoje!',
  },
  {
    nivel: 4,
    nome: 'Contente',
    emoji: '😊',
    corBg: 'from-emerald-400 to-teal-300',
    corBorda: 'border-emerald-400',
    descricao: 'Dia calmo, em paz e relaxado.',
  },
  {
    nivel: 3,
    nome: 'Neutro',
    emoji: '😐',
    corBg: 'from-blue-300 to-cyan-300',
    corBorda: 'border-blue-400',
    descricao: 'Nem triste, nem alegre. Normal.',
  },
  {
    nivel: 2,
    nome: 'Chateado',
    emoji: '🌧️',
    corBg: 'from-indigo-400 to-blue-400',
    corBorda: 'border-indigo-400',
    descricao: 'Vontade de ficar no meu cantinho.',
  },
  {
    nivel: 1,
    nome: 'Zangado',
    emoji: '🌋',
    corBg: 'from-rose-500 to-red-500',
    corBorda: 'border-rose-500',
    descricao: 'Muita raiva ou irritação.',
  },
];

const MASCOTES = [
  { id: 'leao', nome: 'Leo', emoji: '🦁', frase: 'Você é muito corajoso hoje!' },
  { id: 'sapo', nome: 'Pepe', emoji: '🐸', frase: 'Respire fundo e pule de alegria!' },
  { id: 'urso', nome: 'Tobi', emoji: '🐻', frase: 'Um abraço bem fofinho para você!' },
  { id: 'dragao', nome: 'Pipoca', emoji: '🐲', frase: 'Juntos superamos qualquer desafio!' },
  { id: 'estrela', nome: 'Luna', emoji: '⭐', frase: 'Você tem um brilho especial!' },
];

const SENSACOES_CORPO_KIDS = [
  '🦋 Borboletas na barriga',
  '💓 Coração rápido',
  '💤 Preguicinha',
  '🤕 Dor de cabeça',
  '🧸 Corpo leve',
  '⚡ Muita energia',
  '😭 Vontade de chorar',
  '😬 Corpo tenso',
  '🤢 Dor de barriga',
];

const ATIVIDADES_LUDICAS = [
  '🎨 Desenhei',
  '🎮 Joguei',
  '⚽ Amigos',
  '📚 Escola',
  '🌳 Parque',
  '📺 Desenho na TV',
  '🧩 Quebra-cabeça',
  '🐾 Meu pet',
  '🎵 Música',
  '📖 Histórias',
  '🚴 Bicicleta',
  '🧸 Brinquedos',
];

const CONQUISTAS_KIDS = [
  '⭐ Fui corajoso',
  '🌬️ Respirei fundo',
  '🥗 Comi tudinho',
  '🧸 Arrumei brinquedos',
  '🛏️ Dormi na minha cama',
  '🤝 Ajudei em casa',
  '😄 Fiz amigo novo',
  '✏️ Terminei a lição',
  '🗣️ Falei o que senti',
  '⏳ Esperei minha vez',
];

const COMPANHIAS_KIDS = [
  '👩 Mamãe',
  '👨 Papai',
  '👵 Avós',
  '🏫 Professora',
  '👫 Amigos',
  '🐶 Meu Pet',
  '👧 Irmãos',
  '🏠 Sozinho',
];

export const KidsEmotionTracker: React.FC<KidsEmotionTrackerProps> = ({
  pacienteNome,
  onSalvar,
  temaPadrao = 'safari',
  mascotePadrao = 'leao',
  onAtualizarPreferencia,
}) => {
  const [selectedHumor, setSelectedHumor] = useState<NivelHumor | null>(null);
  const [selectedSensacoes, setSelectedSensacoes] = useState<string[]>([]);
  const [selectedAtividades, setSelectedAtividades] = useState<string[]>([]);
  const [selectedConquistas, setSelectedConquistas] = useState<string[]>([]);
  const [selectedCompanhias, setSelectedCompanhias] = useState<string[]>([]);
  const [qualidadeSono, setQualidadeSono] = useState<'bom' | 'regular' | 'pessimo' | undefined>(undefined);
  const [recadinho, setRecadinho] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const [temaAtivo, setTemaAtivo] = useState(resolveTheme('kids', temaPadrao).id);
  const [mascoteAtivo, setMascoteAtivo] = useState(mascotePadrao);
  const [mostrarPersonalizacao, setMostrarPersonalizacao] = useState(false);
  const [personalizacaoSalva, setPersonalizacaoSalva] = useState(false);

  useEffect(() => {
    setTemaAtivo(resolveTheme('kids', temaPadrao).id);
  }, [temaPadrao]);

  useEffect(() => {
    if (mascotePadrao) {
      setMascoteAtivo(mascotePadrao);
    }
  }, [mascotePadrao]);

  const mascoteAtual = MASCOTES.find((m) => m.id === mascoteAtivo) || MASCOTES[0];
  const temaAtual = resolveTheme('kids', temaAtivo);

  const handleTrocarTema = (novoTema: string) => {
    setTemaAtivo(novoTema);
    if (onAtualizarPreferencia) {
      onAtualizarPreferencia(novoTema, mascoteAtivo);
    }
  };

  const handleTrocarMascote = (novoMascote: string) => {
    setMascoteAtivo(novoMascote);
    if (onAtualizarPreferencia) {
      onAtualizarPreferencia(temaAtivo, novoMascote);
    }
  };

  const handleSalvarPersonalizacao = () => {
    if (onAtualizarPreferencia) {
      onAtualizarPreferencia(temaAtivo, mascoteAtivo);
    }
    setMostrarPersonalizacao(false);
    setPersonalizacaoSalva(true);
    setTimeout(() => setPersonalizacaoSalva(false), 2500);
  };

  const toggleLista = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    item: string
  ) => {
    setter((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHumor) return;

    const opcao = KIDS_EMOTIONS.find((e) => e.nivel === selectedHumor);

    onSalvar({
      pacienteId: '',
      dataHora: new Date().toISOString(),
      nivelHumor: selectedHumor,
      emocoesPrimarias: [opcao ? opcao.nome : ''],
      gatilhos: [...selectedAtividades, ...selectedConquistas],
      ...(qualidadeSono ? { qualidadeSono } : {}),
      anotacaoLivre: recadinho.trim() || undefined,
      modoUsado: 'kids',
      atividadesLudicas: selectedAtividades,
      sensacoesFisicas: selectedSensacoes,
      companhia: selectedCompanhias,
      mascoteEscolhido: mascoteAtivo,
      temaVisual: temaAtivo,
    });

    setIsSubmitted(true);
  };

  if (isSubmitted) {
    return (
      <div className={`border-2 rounded-3xl p-6 sm:p-8 text-center space-y-4 shadow-xl transition-all ${temaAtual.cardClass}`}>
        <div className="text-6xl animate-bounce">🎉</div>
        <div className="text-5xl">{mascoteAtual.emoji}</div>
        <h2 className="text-2xl font-black tracking-tight">
          Registro Incrível, {pacienteNome.split(' ')[0]}!
        </h2>
        <p className="text-base font-semibold opacity-85 max-w-sm mx-auto">
          {mascoteAtual.nome} guardou tudinho em segredo para mostrar ao seu terapeuta!
        </p>
        <button
          type="button"
          onClick={() => {
            setIsSubmitted(false);
            setSelectedHumor(null);
            setSelectedSensacoes([]);
            setSelectedAtividades([]);
            setSelectedConquistas([]);
            setSelectedCompanhias([]);
            setQualidadeSono(undefined);
            setRecadinho('');
          }}
          className={`mt-4 px-6 py-3 rounded-full font-black text-base shadow-md transition-all ${temaAtual.saveButton}`}
        >
          Registrar Novamente
        </button>
      </div>
    );
  }

  return (
    <div className={`p-4 sm:p-6 rounded-3xl border-2 shadow-xl space-y-5 transition-all duration-300 ${temaAtual.cardClass}`}>
      
      {/* Topo com Mascote e Botão Personalizar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`text-3xl sm:text-4xl p-2 rounded-2xl shadow-sm border shrink-0 ${temaAtual.panelClass}`}>
            {mascoteAtual.emoji}
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 truncate">
              Oi, {pacienteNome.split(' ')[0]}!
            </h2>
            <p className="text-sm font-semibold text-slate-700 leading-snug">
              {mascoteAtual.frase}
            </p>
          </div>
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
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-sm font-bold shadow-sm border flex items-center gap-1.5 transition-all shrink-0 ${
              mostrarPersonalizacao ? temaAtual.chipActive : temaAtual.chipIdle
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Personalizar</span>
          </button>
        </div>
      </div>

      {/* Painel Expansível de Personalização Kids */}
      {mostrarPersonalizacao && (
        <div className={`p-4 rounded-2xl border shadow-sm space-y-4 transition-all ${temaAtual.panelClass}`}>
          <div>
            <label className="text-sm font-extrabold text-slate-800 block mb-2">
              Escolha seu Mascote Amigo:
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {MASCOTES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleTrocarMascote(m.id)}
                  className={`min-h-[58px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all ${
                    mascoteAtivo === m.id
                      ? `${temaAtual.chipActive} ring-2 ${temaAtual.ringColor}`
                      : temaAtual.chipIdle
                  }`}
                >
                  <span className="text-2xl">{m.emoji}</span>
                  <span className="text-xs font-bold truncate w-full text-center">
                    {m.nome}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-extrabold text-slate-800 block mb-2">
              Escolha o Tema do seu Diário:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TEMAS_KIDS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTrocarTema(t.id)}
                  className={`min-h-[44px] p-2.5 rounded-xl text-sm font-bold border transition-all flex items-center justify-center gap-2 ${
                    temaAtivo === t.id
                      ? `${t.chipActive} ring-2 ${t.ringColor}`
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center -space-x-1 shrink-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white shadow-xs"
                      style={{ backgroundColor: t.swatches[0] }}
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-slate-200 shadow-xs"
                      style={{ backgroundColor: t.swatches[1] }}
                    />
                  </span>
                  <span>{t.nome}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200/70 flex justify-end">
            <button
              type="button"
              onClick={handleSalvarPersonalizacao}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-sm font-bold shadow-sm flex items-center gap-1.5 transition-all ${temaAtual.saveButton}`}
            >
              <Check className="w-4 h-4" />
              <span>Salvar Personalização</span>
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        
        {/* 1. Como você está se sentindo? */}
        <div className="space-y-2">
          <label className="text-sm font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <Heart className="w-4 h-4 text-rose-500" />
            <span>1. Como você está se sentindo agora?</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {KIDS_EMOTIONS.map((opcao) => (
              <button
                key={opcao.nivel}
                type="button"
                onClick={() => setSelectedHumor(opcao.nivel)}
                className={`min-h-[56px] p-3 rounded-2xl border text-center transition-all flex sm:flex-col items-center justify-between sm:justify-center gap-2 ${
                  selectedHumor === opcao.nivel
                    ? `bg-gradient-to-tr ${opcao.corBg} ${opcao.corBorda} shadow-md sm:scale-105 ring-2 ${temaAtual.ringColor} font-black text-slate-950`
                    : temaAtual.chipIdle
                }`}
              >
                <span className="text-3xl shrink-0">{opcao.emoji}</span>
                <div className="text-left sm:text-center flex-1 sm:flex-initial">
                  <p className="text-sm font-bold leading-tight">{opcao.nome}</p>
                  <p className="text-xs opacity-80 font-medium sm:hidden">{opcao.descricao}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 2. Sensações no corpo (1 toque) */}
        <div className="space-y-2">
          <label className="text-sm font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <Smile className={`w-4 h-4 ${temaAtual.accentText}`} />
            <span>2. O que você sentiu no corpo?</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {SENSACOES_CORPO_KIDS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => toggleLista(setSelectedSensacoes, item)}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-sm leading-snug font-bold border transition-all text-left flex items-center ${
                  selectedSensacoes.includes(item) ? temaAtual.chipActive : temaAtual.chipIdle
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* 3. Atividades de Hoje */}
        <div className="space-y-2">
          <label className="text-sm font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <Sparkles className={`w-4 h-4 ${temaAtual.accentText}`} />
            <span>3. O que você fez hoje?</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ATIVIDADES_LUDICAS.map((atv) => (
              <button
                key={atv}
                type="button"
                onClick={() => toggleLista(setSelectedAtividades, atv)}
                className={`min-h-[44px] px-2.5 py-2 rounded-xl text-sm leading-snug font-bold border transition-all text-left flex items-center ${
                  selectedAtividades.includes(atv) ? temaAtual.chipActive : temaAtual.chipIdle
                }`}
              >
                {atv}
              </button>
            ))}
          </div>
        </div>

        {/* 4. Vitórias do Dia */}
        <div className="space-y-2">
          <label className="text-sm font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <Star className="w-4 h-4 text-amber-500" />
            <span>4. Suas Vitórias do Dia</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {CONQUISTAS_KIDS.map((cq) => (
              <button
                key={cq}
                type="button"
                onClick={() => toggleLista(setSelectedConquistas, cq)}
                className={`min-h-[44px] px-2.5 py-2 rounded-xl text-sm leading-snug font-bold border transition-all text-left flex items-center ${
                  selectedConquistas.includes(cq)
                    ? 'bg-emerald-500 border-emerald-600 text-white shadow-sm'
                    : temaAtual.chipIdle
                }`}
              >
                {cq}
              </button>
            ))}
          </div>
        </div>

        {/* 5. Com quem esteve hoje */}
        <div className="space-y-2">
          <label className="text-sm font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <Users className={`w-4 h-4 ${temaAtual.accentText}`} />
            <span>5. Com quem você ficou hoje?</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {COMPANHIAS_KIDS.map((comp) => (
              <button
                key={comp}
                type="button"
                onClick={() => toggleLista(setSelectedCompanhias, comp)}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-sm leading-snug font-bold border transition-all text-left flex items-center ${
                  selectedCompanhias.includes(comp) ? temaAtual.chipActive : temaAtual.chipIdle
                }`}
              >
                {comp}
              </button>
            ))}
          </div>
        </div>

        {/* 6. Sono */}
        <div className="space-y-2">
          <label className="text-sm font-black uppercase tracking-wider text-slate-800 block">
            6. Como foi o seu soninho?
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setQualidadeSono((prev) => (prev === 'bom' ? undefined : 'bom'))}
              className={`min-h-[44px] p-2.5 rounded-xl text-sm leading-snug font-bold border text-center transition-all ${
                qualidadeSono === 'bom'
                  ? 'bg-emerald-500 border-emerald-600 text-white shadow-sm'
                  : temaAtual.chipIdle
              }`}
            >
              😴 Dormi Bem
            </button>
            <button
              type="button"
              onClick={() => setQualidadeSono((prev) => (prev === 'regular' ? undefined : 'regular'))}
              className={`min-h-[44px] p-2.5 rounded-xl text-sm leading-snug font-bold border text-center transition-all ${
                qualidadeSono === 'regular'
                  ? 'bg-amber-400 border-amber-500 text-amber-950 shadow-sm'
                  : temaAtual.chipIdle
              }`}
            >
              😐 Acordei à Noite
            </button>
            <button
              type="button"
              onClick={() => setQualidadeSono((prev) => (prev === 'pessimo' ? undefined : 'pessimo'))}
              className={`min-h-[44px] p-2.5 rounded-xl text-sm leading-snug font-bold border text-center transition-all ${
                qualidadeSono === 'pessimo'
                  ? 'bg-rose-500 border-rose-600 text-white shadow-sm'
                  : temaAtual.chipIdle
              }`}
            >
              🌩️ Tive Pesadelo
            </button>
          </div>
        </div>

        {/* 7. Recadinho opcional */}
        <div className="space-y-1.5">
          <label className="text-sm font-black uppercase tracking-wider text-slate-800 block">
            7. Quer escrever algo para o terapeuta?
          </label>
          <textarea
            rows={2}
            value={recadinho}
            onChange={(e) => setRecadinho(e.target.value)}
            placeholder="Conte algo legal ou difícil que aconteceu hoje..."
            className={`w-full px-3.5 py-2.5 text-base sm:text-sm border rounded-2xl focus:outline-none focus:ring-2 ${temaAtual.inputClass}`}
          />
        </div>

        <button
          type="submit"
          disabled={!selectedHumor}
          className={`w-full min-h-[48px] py-3.5 rounded-2xl font-black text-base transition-all shadow-md flex items-center justify-center gap-2 ${
            selectedHumor
              ? temaAtual.saveButton
              : 'bg-slate-300/80 text-slate-500 cursor-not-allowed'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Salvar Meu Dia</span>
        </button>

      </form>
    </div>
  );
};
