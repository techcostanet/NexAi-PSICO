import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useDatabase } from '../../context/DatabaseContext';
import { useAuth } from '../../context/AuthContext';
import { useSaasPlan } from '../../context/SaasPlanContext';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../ui/Modal';
import { AudioConsultationRecorder, RecorderSessionMeta, RecorderLiveState } from './AudioConsultationRecorder';
import { SoapEvolutionEditor } from './SoapEvolutionEditor';
import { SessionFocusOverlay } from './SessionFocusOverlay';
import { EmotionAnalyticsView } from '../emotions/EmotionAnalyticsView';
import { TeleatendimentoRoom } from '../telehealth/TeleatendimentoRoom';
import { ConteudoClinicoSOAP } from '../../types';
import { GeminiSOAPResponse } from '../../services/geminiService';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import {
  User,
  Heart,
  TrendingUp,
  AlertTriangle,
  ArrowLeft,
  ExternalLink,
  Eye,
  Moon,
  Sparkles,
  FileEdit,
  Mic,
  Clock,
  Play,
  Pause,
} from 'lucide-react';

interface ConsultationSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPacienteId?: string;
  onFinishedSession?: (pacienteId: string) => void;
  onOpenPatientPortal?: (pacienteId: string) => void;
  onOpenApiSettings?: () => void;
}

const EMPTY_SOAP: ConteudoClinicoSOAP = {
  subjetivo: '',
  objetivo: '',
  avaliacao: '',
  planoTerapeutico: '',
  medicacoesPrescritas: [],
  alertasRisco: '',
};

const HUMOR_LABEL: Record<number, { emoji: string; texto: string }> = {
  5: { emoji: '⭐', texto: 'Muito Bem' },
  4: { emoji: '😊', texto: 'Bem' },
  3: { emoji: '😐', texto: 'Neutro' },
  2: { emoji: '🌧️', texto: 'Difícil' },
  1: { emoji: '🌋', texto: 'Crise' },
};

export const ConsultationSessionModal: React.FC<ConsultationSessionModalProps> = ({
  isOpen,
  onClose,
  initialPacienteId,
  onFinishedSession,
  onOpenPatientPortal,
  onOpenApiSettings,
}) => {
  const {
    pacientes,
    agendamentos,
    adicionarProntuario,
    obterEmocoesDoPaciente,
    atualizarStatusAgendamento,
  } = useDatabase();
  const { currentUser, specialtyConfig, professionalProfile } = useAuth();
  const { modules, config: saasConfig } = useSaasPlan();
  const { showToast } = useToast();

  const targetSessionMinutes =
    professionalProfile.duracaoSessaoMinutos || saasConfig.duracaoPadraoSessaoMinutos || 50;

  const [selectedPacienteId, setSelectedPacienteId] = useState<string>(
    initialPacienteId || ''
  );

  const [soapData, setSoapData] = useState<ConteudoClinicoSOAP | null>(null);
  const [soapSyncKey, setSoapSyncKey] = useState<number>(0);
  const [isAiResult, setIsAiResult] = useState<boolean>(false);
  const [transcricao, setTranscricao] = useState<string | undefined>(undefined);
  const [audioDuracao, setAudioDuracao] = useState<number>(0);
  const [sessionMeta, setSessionMeta] = useState<RecorderSessionMeta>({
    modalidade: 'presencial',
    consentimentoPaciente: false,
    descartarAudioAposResumo: true,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [showDiaryDetails, setShowDiaryDetails] = useState(false);
  const [useAudioMode, setUseAudioMode] = useState<boolean>(modules.consultaIa);
  const [isVideoRoomOpen, setIsVideoRoomOpen] = useState(false);
  const [remoteAudioStream, setRemoteAudioStream] = useState<MediaStream | null>(null);
  const [isFocusOverlayOpen, setIsFocusOverlayOpen] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [isManualTimerRunning, setIsManualTimerRunning] = useState(false);
  const [sessionClockSeconds, setSessionClockSeconds] = useState(0);
  const [recorderLiveState, setRecorderLiveState] = useState<RecorderLiveState>({
    isRecording: false,
    isPaused: false,
    elapsedSeconds: 0,
    blocosTranscritos: 0,
  });

  const manualAccumulatedMsRef = useRef<number>(0);
  const manualStartedAtRef = useRef<number>(0);
  const wakeLockSentinelRef = useRef<any>(null);
  const recorderControlsRef = useRef<{ togglePause: () => void; stopRecording: () => void } | null>(null);

  const resetManualTimer = () => {
    manualAccumulatedMsRef.current = 0;
    manualStartedAtRef.current = 0;
    setIsManualTimerRunning(false);
    setSessionClockSeconds(0);
  };

  const handleToggleManualTimer = () => {
    if (!selectedPacienteId) return;
    if (isManualTimerRunning) {
      if (manualStartedAtRef.current > 0) {
        manualAccumulatedMsRef.current += Date.now() - manualStartedAtRef.current;
        manualStartedAtRef.current = 0;
      }
      setSessionClockSeconds(Math.floor(manualAccumulatedMsRef.current / 1000));
      setIsManualTimerRunning(false);
    } else {
      manualStartedAtRef.current = Date.now();
      setIsManualTimerRunning(true);
    }
  };

  // Sincroniza paciente e modo sempre que o modal abrir ou o ID inicial mudar
  useEffect(() => {
    if (isOpen) {
      const targetId = initialPacienteId || '';
      setSelectedPacienteId(targetId);
      setShowDiaryDetails(false);
      setIsVideoRoomOpen(false);
      setRemoteAudioStream(null);
      setIsFocusOverlayOpen(false);
      setRecorderLiveState({ isRecording: false, isPaused: false, elapsedSeconds: 0, blocosTranscritos: 0 });
      resetManualTimer();
      setTranscricao(undefined);
      setAudioDuracao(0);
      setUseAudioMode(modules.consultaIa);
      setSoapData(modules.consultaIa ? null : { ...EMPTY_SOAP });
      setIsAiResult(false);
      setSoapSyncKey((k) => k + 1);
    }
  }, [isOpen, initialPacienteId, modules.consultaIa]);

  // Cronômetro manual da sessão por timestamp real (só avança após clicar em Iniciar)
  useEffect(() => {
    if (!isOpen || !isManualTimerRunning || recorderLiveState.isRecording) return;
    const interval = setInterval(() => {
      const runningMs = manualStartedAtRef.current > 0 ? Date.now() - manualStartedAtRef.current : 0;
      setSessionClockSeconds(Math.floor((manualAccumulatedMsRef.current + runningMs) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen, isManualTimerRunning, recorderLiveState.isRecording]);

  // Screen Wake Lock API para evitar que celular, tablet ou notebook desligue a tela na sessão
  useEffect(() => {
    const shouldKeepAwake =
      isOpen && (recorderLiveState.isRecording || isManualTimerRunning || isFocusOverlayOpen);

    const releaseWakeLock = async () => {
      if (wakeLockSentinelRef.current) {
        try {
          await wakeLockSentinelRef.current.release();
        } catch {
          // ignore
        }
        wakeLockSentinelRef.current = null;
      }
      setWakeLockActive(false);
    };

    const requestWakeLock = async () => {
      if (!shouldKeepAwake) {
        await releaseWakeLock();
        return;
      }
      const navAny = navigator as any;
      if (!navAny.wakeLock?.request) return;
      try {
        const sentinel = await navAny.wakeLock.request('screen');
        wakeLockSentinelRef.current = sentinel;
        setWakeLockActive(true);
        sentinel.addEventListener?.('release', () => {
          setWakeLockActive(false);
        });
      } catch {
        setWakeLockActive(false);
      }
    };

    requestWakeLock();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && shouldKeepAwake) {
        requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      releaseWakeLock();
    };
  }, [isOpen, recorderLiveState.isRecording, isManualTimerRunning, isFocusOverlayOpen]);

  const selectedPaciente = pacientes.find((p) => p.id === selectedPacienteId);
  const emocoesPaciente = useMemo(
    () => (selectedPacienteId ? obterEmocoesDoPaciente(selectedPacienteId) : []),
    [selectedPacienteId, obterEmocoesDoPaciente]
  );

  // Resumo estatístico do Diário de Emoções
  const resumoDiario = useMemo(() => {
    const total = emocoesPaciente.length;
    if (total === 0) {
      return {
        total: 0,
        mediaHumor: null as string | null,
        ultimo: null,
        alertaCritico: false,
        topGatilhos: [] as [string, number][],
      };
    }

    const somaHumor = emocoesPaciente.reduce((acc, item) => acc + item.nivelHumor, 0);
    const mediaHumor = (somaHumor / total).toFixed(1);
    const ultimo = emocoesPaciente[0];
    const alertaCritico =
      emocoesPaciente.length >= 2 &&
      emocoesPaciente[0].nivelHumor <= 2 &&
      emocoesPaciente[1].nivelHumor <= 2;

    const gatilhosMap: Record<string, number> = {};
    emocoesPaciente.forEach((reg) => {
      reg.gatilhos.forEach((g) => {
        gatilhosMap[g] = (gatilhosMap[g] || 0) + 1;
      });
    });

    const topGatilhos = Object.entries(gatilhosMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    return {
      total,
      mediaHumor,
      ultimo,
      alertaCritico,
      topGatilhos,
    };
  }, [emocoesPaciente]);

  const handleSOAPGenerated = (
    result: GeminiSOAPResponse,
    _audioBlob: Blob | null,
    duracaoSegundos: number,
    meta: RecorderSessionMeta
  ) => {
    setSoapData({
      subjetivo: result.subjetivo,
      objetivo: result.objetivo,
      avaliacao: result.avaliacao,
      planoTerapeutico: result.planoTerapeutico,
      medicacoesPrescritas: result.medicacoesPrescritas || [],
      alertasRisco: result.alertasRisco,
      resumoOrganizado: result.resumoOrganizado,
    });
    setIsAiResult(true);
    setTranscricao(result.transcricaoDetectada);
    setAudioDuracao(duracaoSegundos);
    setSessionMeta(meta);
    setSoapSyncKey((k) => k + 1);
  };

  const handleSalvarEvolucao = async (finalSoap: ConteudoClinicoSOAP, transcricaoAtualizada?: string) => {
    if (!selectedPaciente) return;

    const transcricaoFinal = transcricaoAtualizada !== undefined ? transcricaoAtualizada : transcricao;

    setIsSaving(true);
    try {
      adicionarProntuario({
        pacienteId: selectedPaciente.id,
        profissionalId: currentUser.id,
        profissionalNome: currentUser.nome,
        profissionalRegistro: currentUser.registroProfissional || 'CRM',
        especialidade:
          specialtyConfig.id === 'psiquiatria'
            ? 'Psiquiatria'
            : specialtyConfig.id === 'psicologia'
            ? 'Psicologia'
            : 'Terapia Comportamental',
        dataAtendimento: new Date().toISOString(),
        tipoRegistro: isAiResult ? 'evolucao_ia' : 'evolucao_manual',
        conteudoClinico: finalSoap,
        ...(isAiResult
          ? {
              audioMetadados: {
                duracaoSegundos: audioDuracao,
                modalidade: sessionMeta.modalidade,
                consentimentoPaciente: sessionMeta.consentimentoPaciente,
                descartarAudioAposResumo: sessionMeta.descartarAudioAposResumo,
                transcricaoBruta: transcricaoFinal,
                resumoGeradoPorIA: true,
                aprovadoPeloMedico: true,
                editadoAposIA: true,
              },
            }
          : {}),
      });

      // Se houver agendamento aberto para hoje, marca como concluído
      const hojeStr = new Date().toISOString().split('T')[0];
      const agendamentoHoje = agendamentos.find(
        (a) =>
          a.pacienteId === selectedPaciente.id &&
          a.dataHoraInicio.startsWith(hojeStr) &&
          a.status !== 'realizado' &&
          a.status !== 'faltou'
      );
      if (agendamentoHoje) {
        atualizarStatusAgendamento(agendamentoHoje.id, 'realizado');
      }

      showToast(
        'Evolução Clínica Salva',
        'Registrada no prontuário e vinculada à ficha do paciente.',
        'success'
      );

      setSoapData(null);
      setTranscricao(undefined);
      onClose();

      if (onFinishedSession) {
        onFinishedSession(selectedPaciente.id);
      }
    } catch (e) {
      console.error(e);
      showToast('Erro ao salvar evolução', 'Tente novamente.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const modoDiarioLabel =
    selectedPaciente?.configuracaoDiario?.modoInterfaceDefault === 'kids'
      ? 'Infantil'
      : selectedPaciente?.configuracaoDiario?.modoInterfaceDefault === 'teen'
      ? 'Jovem'
      : 'Adulto';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        showDiaryDetails
          ? `Detalhes do Diário (${specialtyConfig.termoAtendidoSingular})`
          : `Atendimento Clínico`
      }
      subtitle={
        showDiaryDetails
          ? `Histórico emocional completo de ${selectedPaciente?.nomeCompleto || specialtyConfig.termoAtendidoSingular}`
          : modules.consultaIa
          ? `${specialtyConfig.evolucaoLabels.titulo} com suporte de áudio IA`
          : `${specialtyConfig.evolucaoLabels.titulo} e acompanhamento emocional`
      }
      maxWidth="4xl"
    >
      {showDiaryDetails && selectedPaciente ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="w-4 h-4" />}
              onClick={() => setShowDiaryDetails(false)}
            >
              Voltar ao Atendimento
            </Button>

            {onOpenPatientPortal && selectedPaciente.configuracaoDiario?.habilitado && (
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ExternalLink className="w-3.5 h-3.5 text-teal-600" />}
                onClick={() => onOpenPatientPortal(selectedPaciente.id)}
              >
                Abrir Portal
              </Button>
            )}
          </div>

          <EmotionAnalyticsView
            paciente={selectedPaciente}
            registros={emocoesPaciente}
            onOpenPatientPortal={onOpenPatientPortal}
          />
        </div>
      ) : (
        <div className="space-y-5">
          {/* Seletor do Paciente em Atendimento */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-3">
              {selectedPaciente?.fotoUrl ? (
                <img
                  src={selectedPaciente.fotoUrl}
                  alt={selectedPaciente.nomeCompleto}
                  className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300 flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" />
                </div>
              )}
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  {specialtyConfig.termoAtendidoSingular} em {specialtyConfig.termoSessaoSingular}
                </span>
                <select
                  value={selectedPacienteId}
                  onChange={(e) => {
                    setSelectedPacienteId(e.target.value);
                    resetManualTimer();
                    setIsVideoRoomOpen(false);
                    setRemoteAudioStream(null);
                    setSoapData(useAudioMode ? null : { ...EMPTY_SOAP });
                    setIsAiResult(false);
                    setTranscricao(undefined);
                    setSoapSyncKey((k) => k + 1);
                  }}
                  className="mt-0.5 px-2.5 py-1 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl font-bold text-slate-900 dark:text-white"
                >
                  <option value="">
                    Selecione {specialtyConfig.termoAtendidoSingular.toLowerCase()}...
                  </option>
                  {pacientes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nomeCompleto} ({p.cpf})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Cronômetro Regressivo e Atalho Tela Escura */}
            <div className="flex flex-wrap items-center gap-2">
              {(() => {
                const elapsed =
                  recorderLiveState.isRecording || recorderLiveState.elapsedSeconds > 0
                    ? recorderLiveState.elapsedSeconds
                    : sessionClockSeconds;
                const rem = targetSessionMinutes * 60 - elapsed;
                const abs = Math.abs(rem);
                const mm = Math.floor(abs / 60).toString().padStart(2, '0');
                const ss = (abs % 60).toString().padStart(2, '0');
                const timeText = `${rem < 0 ? '+' : ''}${mm}:${ss}`;
                const badgeStyle =
                  rem < 0
                    ? 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
                    : rem <= 300
                    ? 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                    : 'bg-white text-slate-700 border-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700';

                return (
                  <>
                    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-mono font-bold ${badgeStyle}`}>
                      <Clock className="w-3.5 h-3.5" />
                      <span>{timeText}</span>
                    </div>
                    {!recorderLiveState.isRecording && (
                      <button
                        type="button"
                        disabled={!selectedPaciente}
                        onClick={handleToggleManualTimer}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition disabled:opacity-40 disabled:cursor-not-allowed ${
                          isManualTimerRunning
                            ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        }`}
                        title={isManualTimerRunning ? 'Pausar cronômetro' : 'Iniciar cronômetro'}
                      >
                        {isManualTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        <span>{isManualTimerRunning ? 'Pausar' : 'Iniciar'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!selectedPaciente}
                      onClick={() => setIsFocusOverlayOpen(true)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed"
                      title="Abrir tela escura de foco"
                    >
                      <Moon className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Tela Escura</span>
                    </button>
                  </>
                );
              })()}

              {/* Alternar entre Áudio IA e Manual (quando módulo Consulta IA estiver ativo) */}
              {modules.consultaIa && (
              <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700 self-start sm:self-center">
                <button
                  type="button"
                  onClick={() => {
                    setUseAudioMode(true);
                    if (!isAiResult) setSoapData(null);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    useAudioMode
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Áudio IA</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUseAudioMode(false);
                    if (!soapData) {
                      setSoapData({ ...EMPTY_SOAP });
                      setIsAiResult(false);
                      setSoapSyncKey((k) => k + 1);
                    }
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    !useAudioMode
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                  }`}
                >
                  <FileEdit className="w-3.5 h-3.5" />
                  <span>Manual</span>
                </button>
              </div>
              )}
            </div>
          </div>

          {/* RESUMO DO DIÁRIO DO PACIENTE */}
          {selectedPaciente && (
            <div className="rounded-2xl border border-teal-200/80 dark:border-teal-900/50 bg-gradient-to-br from-teal-50/70 via-white to-slate-50 dark:from-teal-950/30 dark:via-slate-900 dark:to-slate-900 p-4 space-y-3 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-xs shrink-0">
                    <Heart className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
                        Resumo do Diário
                      </h4>
                      <Badge variant="brand" size="sm">
                        {modoDiarioLabel}
                      </Badge>
                      <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                        {resumoDiario.total} registros
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Panorama emocional recente informado pelo paciente antes da sessão
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<Eye className="w-3.5 h-3.5 text-teal-600" />}
                  onClick={() => setShowDiaryDetails(true)}
                  className="border-teal-300 dark:border-teal-800 text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/50 text-xs font-bold"
                >
                  Ver Detalhes
                </Button>
              </div>

              {resumoDiario.alertaCritico && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span className="font-semibold">
                    Atenção clínica: humor crítico registrado nos últimos dois dias consecutivos.
                  </span>
                </div>
              )}

              {resumoDiario.total === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 italic py-1">
                  Este paciente ainda não realizou registros no Diário de Emoções. Clique em Ver Detalhes para enviar o acesso.
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {/* Média de Humor */}
                    <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3 text-teal-600" />
                        Média de Humor
                      </span>
                      <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="text-xl font-extrabold text-slate-900 dark:text-white">
                          {resumoDiario.mediaHumor}
                        </span>
                        <span className="text-[11px] text-slate-400">escala 5</span>
                      </div>
                    </div>

                    {/* Último Registro */}
                    {resumoDiario.ultimo && (
                      <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Último Check-in
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {new Date(resumoDiario.ultimo.dataHora).toLocaleDateString('pt-BR', {
                              day: '2-digit',
                              month: 'short',
                            })}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                          <span className="text-base">
                            {HUMOR_LABEL[resumoDiario.ultimo.nivelHumor]?.emoji || '😐'}
                          </span>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                            {resumoDiario.ultimo.emocoesPrimarias.slice(0, 2).join(', ') ||
                              HUMOR_LABEL[resumoDiario.ultimo.nivelHumor]?.texto}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                          {resumoDiario.ultimo.qualidadeSono && (
                            <span className="inline-flex items-center gap-1">
                              <Moon className="w-3 h-3 text-indigo-500" />
                              Sono{' '}
                              {resumoDiario.ultimo.qualidadeSono === 'bom'
                                ? 'bom'
                                : resumoDiario.ultimo.qualidadeSono === 'pessimo'
                                ? 'ruim'
                                : 'regular'}
                            </span>
                          )}
                          {resumoDiario.ultimo.nivelAnsiedade !== undefined && (
                            <span>Ansiedade {resumoDiario.ultimo.nivelAnsiedade} de 10</span>
                          )}
                          {resumoDiario.ultimo.bateriaSocial !== undefined && (
                            <span>Bateria {resumoDiario.ultimo.bateriaSocial}%</span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Principais Gatilhos */}
                    <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Gatilhos Recorrentes
                      </span>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {resumoDiario.topGatilhos.length > 0 ? (
                          resumoDiario.topGatilhos.map(([gatilho, qtd]) => (
                            <span
                              key={gatilho}
                              className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                            >
                              {gatilho} ({qtd}x)
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-slate-400">Sem gatilhos frequentes</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Trecho do último relato do paciente */}
                  {resumoDiario.ultimo?.anotacaoLivre && (
                    <div className="p-2.5 rounded-xl bg-white/90 dark:bg-slate-800/70 border-l-2 border-teal-500 text-xs text-slate-700 dark:text-slate-300 italic flex items-start justify-between gap-3">
                      <span className="line-clamp-2">
                        "{resumoDiario.ultimo.anotacaoLivre}"
                      </span>
                      {soapData && (
                        <button
                          type="button"
                          onClick={() => {
                            const relato = `Relato do Diário (${new Date(
                              resumoDiario.ultimo!.dataHora
                            ).toLocaleDateString('pt-BR')}): ${resumoDiario.ultimo!.anotacaoLivre}`;
                            setSoapData((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    subjetivo: prev.subjetivo
                                      ? `${prev.subjetivo}\n${relato}`
                                      : relato,
                                  }
                                : { ...EMPTY_SOAP, subjetivo: relato }
                            );
                            setSoapSyncKey((k) => k + 1);
                            showToast('Relato inserido no Subjetivo', 'Pronto para edição no SOAP.', 'info');
                          }}
                          className="shrink-0 text-[11px] font-bold text-teal-700 dark:text-teal-300 hover:underline not-italic flex items-center gap-1"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Usar no SOAP</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Estado vazio quando nenhum paciente/cliente foi selecionado */}
          {!selectedPaciente && (
            <div className="p-8 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-brand-100 dark:bg-brand-900/40 text-brand-600 dark:text-brand-300 flex items-center justify-center mx-auto">
                <User className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Selecione {specialtyConfig.termoAtendidoSingular.toLowerCase()} para começar
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Escolha o nome acima. O cronômetro e o Copiloto só iniciam quando você clicar em <strong>Iniciar</strong> ou no botão de gravação.
              </p>
            </div>
          )}

          {/* Sala de Teleatendimento WebRTC Integrada (Opção 2) */}
          {selectedPaciente && modules.consultaIa && useAudioMode && isVideoRoomOpen && (
            <TeleatendimentoRoom
              pacienteNome={selectedPaciente?.nomeCompleto}
              pacienteTelefone={selectedPaciente?.telefone}
              profissionalNome={currentUser.nome}
              specialtyConfig={specialtyConfig}
              onRemoteStreamChange={setRemoteAudioStream}
              onClose={() => {
                setIsVideoRoomOpen(false);
                setRemoteAudioStream(null);
              }}
            />
          )}

          {/* 1. Gravador & IA (quando módulo Consulta IA ativo e selecionado modo áudio) */}
          {selectedPaciente && modules.consultaIa && useAudioMode && (
            <AudioConsultationRecorder
              pacienteId={selectedPaciente?.id}
              pacienteNome={selectedPaciente?.nomeCompleto}
              especialidade={currentUser.especialidade || 'Psiquiatria'}
              specialtyType={specialtyConfig.id}
              remoteAudioStream={remoteAudioStream}
              videoRoomOpen={isVideoRoomOpen}
              targetMinutes={targetSessionMinutes}
              autoOpenFocusMode={Boolean(professionalProfile.abrirTelaFocoAutomatica)}
              controlsRef={recorderControlsRef}
              onRecorderStateChange={setRecorderLiveState}
              onRequestOpenFocusMode={() => setIsFocusOverlayOpen(true)}
              onToggleVideoRoom={setIsVideoRoomOpen}
              onOpenApiSettings={onOpenApiSettings}
              onSOAPGenerated={handleSOAPGenerated}
            />
          )}

          {/* 2. Editor Estruturado SOAP + Resumo + Transcrição */}
          {selectedPaciente && soapData && (
            <div className={modules.consultaIa && useAudioMode ? 'pt-4 border-t border-slate-200 dark:border-slate-800' : ''}>
              <SoapEvolutionEditor
                key={`${selectedPacienteId}-${soapSyncKey}`}
                initialSoap={soapData}
                transcricao={transcricao}
                modalidade={isAiResult ? sessionMeta.modalidade : undefined}
                duracaoSegundos={isAiResult ? audioDuracao : undefined}
                onSave={handleSalvarEvolucao}
                isSaving={isSaving}
                isAiGenerated={isAiResult}
              />
            </div>
          )}
        </div>
      )}

      {/* Tela Foco Escura com Cronômetro Regressivo Gigante */}
      <SessionFocusOverlay
        isOpen={isFocusOverlayOpen}
        onClose={() => setIsFocusOverlayOpen(false)}
        pacienteNome={selectedPaciente?.nomeCompleto}
        targetMinutes={targetSessionMinutes}
        elapsedSeconds={
          recorderLiveState.isRecording || recorderLiveState.elapsedSeconds > 0
            ? recorderLiveState.elapsedSeconds
            : sessionClockSeconds
        }
        isRecording={recorderLiveState.isRecording}
        isPaused={recorderLiveState.isPaused}
        wakeLockActive={wakeLockActive}
        blocosProcessados={recorderLiveState.blocosTranscritos}
        onTogglePause={() => recorderControlsRef.current?.togglePause()}
        onStopAndSummarize={() => recorderControlsRef.current?.stopRecording()}
      />
    </Modal>
  );
};
