import React, { useState, useEffect } from 'react';
import { useDatabase } from '../../context/DatabaseContext';
import { useAuth } from '../../context/AuthContext';
import { Paciente, ModoInterfaceEmocao, RegistroEmocao, SpecialtyType } from '../../types';
import { KidsEmotionTracker } from './KidsEmotionTracker';
import { TeenEmotionTracker } from './TeenEmotionTracker';
import { AdultEmotionTracker } from './AdultEmotionTracker';
import { InstallPwaBanner } from './InstallPwaBanner';
import { resolveTheme } from './diaryThemes';
import { Brain, Heart, Sparkles, ArrowLeft, LogOut, Lock, History, ShieldCheck } from 'lucide-react';

interface PatientPortalContainerProps {
  onBackToClinic?: () => void;
  initialPacienteId?: string;
}

export const PatientPortalContainer: React.FC<PatientPortalContainerProps> = ({
  onBackToClinic,
  initialPacienteId,
}) => {
  const {
    pacientes,
    obterPacientePorCpfOuToken,
    adicionarRegistroEmocao,
    obterEmocoesDoPaciente,
    atualizarConfiguracaoDiario,
  } = useDatabase();
  const { activeSpecialty } = useAuth();

  const [inputTermo, setInputTermo] = useState('');
  const [erroLogin, setErroLogin] = useState<string | null>(null);
  const [pacienteAtivoId, setPacienteAtivoId] = useState<string | null>(initialPacienteId || null);
  const [modoAtivo, setModoAtivo] = useState<ModoInterfaceEmocao>('adulto');
  const [temaPorModo, setTemaPorModo] = useState<Record<ModoInterfaceEmocao, string>>({
    kids: 'safari',
    teen: 'cyberpunk',
    adulto: 'zen_sage',
  });
  const [showHistory, setShowHistory] = useState(false);
  const [abaDemo, setAbaDemo] = useState<'kids' | 'teen' | 'adulto'>('kids');

  // Sempre obtém o paciente atualizado do contexto (para refletir preferências salvas)
  const pacienteAtivo = pacienteAtivoId
    ? pacientes.find((item) => item.id === pacienteAtivoId) || null
    : null;

  // Sincronização caso venha initialPacienteId de fora
  useEffect(() => {
    if (initialPacienteId) {
      const p = pacientes.find((item) => item.id === initialPacienteId);
      if (p) {
        const modo = p.configuracaoDiario?.modoInterfaceDefault || 'adulto';
        setPacienteAtivoId(p.id);
        setModoAtivo(modo);
        if (p.configuracaoDiario?.temaVisual) {
          const resolvido = resolveTheme(modo, p.configuracaoDiario.temaVisual).id;
          setTemaPorModo((prev) => ({ ...prev, [modo]: resolvido }));
        }
      }
    }
  }, [initialPacienteId, pacientes]);

  const ativarPaciente = (pac: Paciente) => {
    const modo = pac.configuracaoDiario?.modoInterfaceDefault || 'adulto';
    setPacienteAtivoId(pac.id);
    setModoAtivo(modo);
    setErroLogin(null);
    if (pac.configuracaoDiario?.temaVisual) {
      const resolvido = resolveTheme(modo, pac.configuracaoDiario.temaVisual).id;
      setTemaPorModo((prev) => ({ ...prev, [modo]: resolvido }));
    }
  };

  const handleBuscarPaciente = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErroLogin(null);

    const pac = obterPacientePorCpfOuToken(inputTermo);
    if (!pac) {
      setErroLogin('Paciente não encontrado. Verifique seu CPF ou o código recebido no WhatsApp da clínica.');
      return;
    }

    ativarPaciente(pac);
  };

  const handleSelecionarDemo = (pacienteId: string) => {
    const pac = pacientes.find((p) => p.id === pacienteId);
    if (pac) {
      ativarPaciente(pac);
    }
  };

  const handleSalvarEmocao = (dados: Omit<RegistroEmocao, 'id'>) => {
    if (!pacienteAtivo) return;

    adicionarRegistroEmocao({
      ...dados,
      pacienteId: pacienteAtivo.id,
      modoUsado: modoAtivo,
    });
  };

  const handleAtualizarPreferencia = (modo: ModoInterfaceEmocao, tema: string, mascote?: string) => {
    const temaResolvido = resolveTheme(modo, tema).id;
    setTemaPorModo((prev) => ({ ...prev, [modo]: temaResolvido }));
    if (pacienteAtivo) {
      atualizarConfiguracaoDiario(pacienteAtivo.id, {
        temaVisual: temaResolvido,
        ...(mascote ? { mascote } : {}),
      });
    }
  };

  const pacienteSpecialty: SpecialtyType =
    pacienteAtivo?.criadoPor === 'usr_psico_1'
      ? 'psicologia'
      : pacienteAtivo?.criadoPor === 'usr_terap_1'
      ? 'terapia'
      : pacienteAtivo?.criadoPor === 'usr_medico_1'
      ? 'psiquiatria'
      : activeSpecialty;

  const temaAtivoAtual = resolveTheme(modoAtivo, temaPorModo[modoAtivo]);
  const emocoesDoPaciente = pacienteAtivo ? obterEmocoesDoPaciente(pacienteAtivo.id) : [];

  const pageBackgroundClass = pacienteAtivo
    ? temaAtivoAtual.pageBg
    : 'bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-100';

  const headerClass = pacienteAtivo && temaAtivoAtual.isDark
    ? 'bg-slate-950/85 border-white/10 text-white'
    : 'bg-white/90 dark:bg-slate-900/90 border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-white';

  return (
    <div className={`min-h-[100dvh] flex flex-col font-sans transition-colors duration-300 ${pageBackgroundClass}`}>
      
      {/* Barra de Topo com suporte à Ilha Dinâmica e Safe Area do iPhone */}
      <header className={`sticky top-0 z-30 backdrop-blur-md border-b safe-top safe-x pb-3 shadow-sm transition-colors duration-300 ${headerClass}`}>
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-700 to-teal-500 flex items-center justify-center text-white shadow-md shadow-brand-500/20 shrink-0">
              <Heart className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <span className="font-extrabold text-sm sm:text-base tracking-tight block truncate">
                Meu Diário <span className="text-teal-500 font-bold">NexAi</span>
              </span>
              <p className="text-[10px] opacity-65 truncate">Portal do Paciente</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onBackToClinic && (
              <button
                type="button"
                onClick={onBackToClinic}
                className={`min-h-[38px] text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5 font-semibold transition-colors ${
                  pacienteAtivo && temaAtivoAtual.isDark
                    ? 'bg-white/10 hover:bg-white/20 text-white'
                    : 'bg-slate-200/80 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                }`}
                title="Voltar ao Painel Médico"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Painel</span>
              </button>
            )}

            {pacienteAtivo && (
              <button
                type="button"
                onClick={() => setPacienteAtivoId(null)}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center text-xs text-rose-500 hover:bg-rose-500/10 rounded-xl transition-colors"
                title="Sair do Diário"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>

        </div>
      </header>

      {/* Conteúdo Centralizado Responsivo (Mobile, Tablet e Desktop) */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-3 sm:px-6 pt-4 sm:pt-6 safe-bottom">
        
        {/* Banner PWA de Instalação no Celular */}
        <InstallPwaBanner />

        {!pacienteAtivo ? (
          /* TELA DE LOGIN DO PACIENTE */
          <div className="bg-white dark:bg-slate-900 p-5 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-6">
            
            <div className="text-center space-y-2">
              <div className="w-14 h-14 bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
                <Brain className="w-8 h-8" />
              </div>
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Bem-vindo ao seu Diário de Emoções
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                Digite seu CPF ou código de acesso fornecido pelo seu terapeuta para abrir seu espaço.
              </p>
            </div>

            <form onSubmit={handleBuscarPaciente} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Identificação de Acesso
                </label>
                <input
                  type="text"
                  value={inputTermo}
                  onChange={(e) => setInputTermo(e.target.value)}
                  placeholder="Ex: 128.459.789-02 ou helena-2026"
                  className="w-full min-h-[46px] px-4 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 dark:text-white text-slate-900"
                />
              </div>

              {erroLogin && (
                <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 p-2.5 rounded-xl border border-rose-200 dark:border-rose-800">
                  {erroLogin}
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[48px] py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-lg shadow-brand-500/20 transition-all flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>ACESSAR MEU DIÁRIO</span>
              </button>
            </form>

            {/* Demonstração Rápida para o Profissional */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Teste Rápido por Perfil
                </p>
                <span className="text-[11px] font-bold text-brand-600 bg-brand-50 dark:bg-brand-950/50 px-2 py-0.5 rounded-md">
                  {pacientes.length} Pacientes
                </span>
              </div>

              {/* Seletor de Categoria de Diário */}
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setAbaDemo('kids')}
                  className={`min-h-[40px] py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    abaDemo === 'kids'
                      ? 'bg-amber-400 text-amber-950 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                  }`}
                >
                  <span>🦁</span>
                  <span>Kids ({pacientes.filter((p) => p.configuracaoDiario?.modoInterfaceDefault === 'kids').length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAbaDemo('teen')}
                  className={`min-h-[40px] py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    abaDemo === 'teen'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                  }`}
                >
                  <span>⚡</span>
                  <span>Teen ({pacientes.filter((p) => p.configuracaoDiario?.modoInterfaceDefault === 'teen').length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAbaDemo('adulto')}
                  className={`min-h-[40px] py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    abaDemo === 'adulto'
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                  }`}
                >
                  <span>🌿</span>
                  <span>Adulto ({pacientes.filter((p) => p.configuracaoDiario?.modoInterfaceDefault === 'adulto').length})</span>
                </button>
              </div>

              {/* Lista dos Pacientes da Categoria Selecionada */}
              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {pacientes
                  .filter((p) => p.configuracaoDiario?.modoInterfaceDefault === abaDemo)
                  .map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelecionarDemo(p.id)}
                      className="w-full min-h-[54px] p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-left flex items-center justify-between gap-2 transition-colors group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {p.fotoUrl ? (
                          <img
                            src={p.fotoUrl}
                            alt={p.nomeCompleto}
                            className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shadow-sm shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-200 shrink-0">
                            {p.nomeCompleto.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-brand-600 transition-colors truncate">
                            {p.nomeCompleto}
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {p.alertasMedicos?.[0] || 'Acompanhamento clínico'}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 shrink-0">
                        Abrir →
                      </span>
                    </button>
                  ))}
              </div>
            </div>

          </div>
        ) : (
          /* DIÁRIO ATIVO DO PACIENTE */
          <div className="space-y-4 sm:space-y-5">
            
            {/* Cartão de Identificação do Paciente e Seletor de Experiência */}
            <div className={`p-3.5 sm:p-4 rounded-3xl border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors duration-300 ${
              temaAtivoAtual.isDark
                ? 'bg-slate-900/80 border-white/10 text-white'
                : 'bg-white/90 border-slate-200 text-slate-900'
            }`}>
              <div className="flex items-center gap-3 min-w-0">
                {pacienteAtivo.fotoUrl && (
                  <img
                    src={pacienteAtivo.fotoUrl}
                    alt={pacienteAtivo.nomeCompleto}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-[10px] opacity-65 font-medium uppercase tracking-wider">
                    Paciente Identificado
                  </p>
                  <h3 className="text-sm sm:text-base font-bold truncate">
                    {pacienteAtivo.nomeCompleto}
                  </h3>
                  <p className={`text-[11px] flex items-center gap-1 mt-0.5 ${temaAtivoAtual.accentText}`}>
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>Diário Sigiloso</span>
                  </p>
                </div>
              </div>

              {/* Alternador de Modo de Experiência (Kids, Teen, Adulto) */}
              <div className={`grid grid-cols-3 gap-1 p-1 rounded-2xl border w-full sm:w-auto shrink-0 ${
                temaAtivoAtual.isDark
                  ? 'bg-black/30 border-white/10'
                  : 'bg-slate-100 border-slate-200'
              }`}>
                <button
                  type="button"
                  onClick={() => setModoAtivo('kids')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                    modoAtivo === 'kids'
                      ? 'bg-amber-400 text-amber-950 shadow-sm'
                      : temaAtivoAtual.isDark
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>🦁</span>
                  <span>Kids</span>
                </button>

                <button
                  type="button"
                  onClick={() => setModoAtivo('teen')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                    modoAtivo === 'teen'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : temaAtivoAtual.isDark
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>⚡</span>
                  <span>Teen</span>
                </button>

                <button
                  type="button"
                  onClick={() => setModoAtivo('adulto')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                    modoAtivo === 'adulto'
                      ? 'bg-teal-600 text-white shadow-sm'
                      : temaAtivoAtual.isDark
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>🌿</span>
                  <span>Adulto</span>
                </button>
              </div>
            </div>

            {/* Verificação de Permissão SaaS */}
            {pacienteAtivo.configuracaoDiario?.habilitado === false ? (
              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 p-6 rounded-3xl text-center space-y-3">
                <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900 text-amber-600 rounded-full flex items-center justify-center mx-auto">
                  <Lock className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-amber-900 dark:text-amber-200">Diário Temporariamente Bloqueado</h4>
                <p className="text-xs text-amber-800 dark:text-amber-300 max-w-sm mx-auto">
                  O seu profissional de saúde ainda não habilitou o acesso ao seu Diário de Emoções. Converse com ele na próxima sessão para liberação.
                </p>
              </div>
            ) : (
              /* RENDERIZAÇÃO DIRETA DO TRACKER TEMÁTICO (SEM CAIXA BRANCA DUPLICADA) */
              <>
                {modoAtivo === 'kids' && (
                  <KidsEmotionTracker
                    pacienteNome={pacienteAtivo.nomeCompleto}
                    onSalvar={handleSalvarEmocao}
                    temaPadrao={temaPorModo.kids}
                    mascotePadrao={pacienteAtivo.configuracaoDiario?.mascote || 'leao'}
                    onAtualizarPreferencia={(tema, mascote) =>
                      handleAtualizarPreferencia('kids', tema, mascote)
                    }
                  />
                )}
                {modoAtivo === 'teen' && (
                  <TeenEmotionTracker
                    pacienteNome={pacienteAtivo.nomeCompleto}
                    onSalvar={handleSalvarEmocao}
                    temaPadrao={temaPorModo.teen}
                    specialty={pacienteSpecialty}
                    onAtualizarPreferencia={(tema) => handleAtualizarPreferencia('teen', tema)}
                  />
                )}
                {modoAtivo === 'adulto' && (
                  <AdultEmotionTracker
                    pacienteNome={pacienteAtivo.nomeCompleto}
                    onSalvar={handleSalvarEmocao}
                    temaPadrao={temaPorModo.adulto}
                    specialty={pacienteSpecialty}
                    onAtualizarPreferencia={(tema) => handleAtualizarPreferencia('adulto', tema)}
                  />
                )}
              </>
            )}

            {/* Histórico Recente do Paciente */}
            {emocoesDoPaciente.length > 0 && (
              <div className={`p-4 sm:p-5 rounded-3xl border shadow-sm space-y-3 transition-colors duration-300 ${
                temaAtivoAtual.isDark
                  ? 'bg-slate-900/80 border-white/10 text-white'
                  : 'bg-white/90 border-slate-200 text-slate-900'
              }`}>
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold opacity-75 uppercase tracking-wider flex items-center gap-1.5">
                    <History className={`w-3.5 h-3.5 ${temaAtivoAtual.accentText}`} />
                    <span>Seus Registros ({emocoesDoPaciente.length})</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowHistory(!showHistory)}
                    className={`min-h-[34px] px-2 text-xs hover:underline font-bold ${temaAtivoAtual.accentText}`}
                  >
                    {showHistory ? 'Ocultar' : 'Ver Todos'}
                  </button>
                </div>

                <div className="space-y-2">
                  {emocoesDoPaciente.slice(0, showHistory ? undefined : 3).map((item) => {
                    const dataFormatada = new Date(item.dataHora).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    });

                    return (
                      <div
                        key={item.id}
                        className={`p-3 rounded-2xl border flex items-center justify-between gap-3 text-xs ${temaAtivoAtual.panelClass}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-lg shrink-0">
                            {item.nivelHumor === 5 && '⭐'}
                            {item.nivelHumor === 4 && '😊'}
                            {item.nivelHumor === 3 && '😐'}
                            {item.nivelHumor === 2 && '🌧️'}
                            {item.nivelHumor === 1 && '🌋'}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold truncate">
                              {item.emocoesPrimarias.join(', ') || `Humor ${item.nivelHumor}`}
                            </p>
                            {item.gatilhos.length > 0 && (
                              <p className="text-[11px] opacity-65 truncate">
                                {item.gatilhos.slice(0, 3).join(', ')}
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="text-[10px] font-mono opacity-60 shrink-0">
                          {dataFormatada}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </div>
        )}

      </main>
    </div>
  );
};
