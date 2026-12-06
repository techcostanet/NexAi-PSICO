import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  Square,
  Play,
  Pause,
  Sparkles,
  RefreshCw,
  Volume2,
  AlertCircle,
  Monitor,
  ShieldCheck,
  Radio,
  MessageSquareText,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import {
  processarAudioComGemini,
  transcreverAudioChunkComGemini,
  getGeminiApiKey,
  GeminiSOAPResponse,
} from '../../services/geminiService';
import { ModalidadeAtendimento, SpecialtyType } from '../../types';
import { getSpecialtyConfig } from '../../config/specialtyConfig';
import { useToast } from '../../context/ToastContext';

export interface RecorderSessionMeta {
  modalidade: ModalidadeAtendimento;
  consentimentoPaciente: boolean;
  descartarAudioAposResumo: boolean;
}

interface AudioConsultationRecorderProps {
  pacienteNome?: string;
  especialidade?: string;
  specialtyType?: SpecialtyType;
  onSOAPGenerated: (
    soap: GeminiSOAPResponse,
    audioBlob: Blob | null,
    duracaoSegundos: number,
    meta: RecorderSessionMeta
  ) => void;
}

function getSupportedMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

export const AudioConsultationRecorder: React.FC<AudioConsultationRecorderProps> = ({
  pacienteNome = 'Paciente',
  especialidade = 'Psiquiatria',
  specialtyType,
  onSOAPGenerated,
}) => {
  const { showToast } = useToast();
  const cfg = getSpecialtyConfig(specialtyType);

  const [modalidade, setModalidade] = useState<ModalidadeAtendimento>('presencial');
  const [consentimentoPaciente, setConsentimentoPaciente] = useState<boolean>(false);
  const [descartarAudioAposResumo, setDescartarAudioAposResumo] = useState<boolean>(true);

  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcricaoAoVivo, setTranscricaoAoVivo] = useState<string>('');
  const [interimText, setInterimText] = useState<string>('');
  const [speechSupported, setSpeechSupported] = useState<boolean>(false);
  const [teleAudioCapturado, setTeleAudioCapturado] = useState<boolean>(false);
  const [isProcessingAI, setIsProcessingAI] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const geminiChunksTranscriptRef = useRef<string[]>([]);
  const chunkCounterRef = useRef<number>(0);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeStreamsRef = useRef<MediaStream[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const recognitionRef = useRef<any>(null);
  const shouldKeepListeningRef = useRef<boolean>(false);

  useEffect(() => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setSpeechSupported(Boolean(SpeechRec));
  }, []);

  const cleanupMediaStreams = () => {
    shouldKeepListeningRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    activeStreamsRef.current.forEach((stream) => {
      stream.getTracks().forEach((track) => track.stop());
    });
    activeStreamsRef.current = [];
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      cleanupMediaStreams();
    };
  }, []);

  const startSpeechRecognition = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) return;

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'pt-BR';
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event: any) => {
        let finalSeg = '';
        let interimSeg = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const transcript = res[0]?.transcript || '';
          if (res.isFinal) {
            finalSeg += transcript.trim() + '\n';
          } else {
            interimSeg += transcript;
          }
        }
        if (finalSeg) {
          setTranscricaoAoVivo((prev) => (prev ? `${prev.trimEnd()}\n${finalSeg.trim()}` : finalSeg.trim()));
        }
        setInterimText(interimSeg);
      };

      recognition.onerror = () => {
        // Reconexão silenciosa controlada no onend se ainda gravando
      };

      recognition.onend = () => {
        setInterimText('');
        if (shouldKeepListeningRef.current) {
          try {
            recognition.start();
          } catch {
            // ignore
          }
        }
      };

      recognition.start();
      recognitionRef.current = recognition;
      shouldKeepListeningRef.current = true;
    } catch {
      // Navegador bloqueou SpeechRecognition; segue com gravação em áudio
    }
  };

  // Iniciar Gravação (Presencial ou Teleatendimento)
  const startRecording = async () => {
    if (!consentimentoPaciente) {
      showToast(
        'Consentimento obrigatório',
        `Confirme a ciência do ${cfg.termoAtendidoSingular.toLowerCase()} antes de iniciar a escuta.`,
        'warning'
      );
      return;
    }

    try {
      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      activeStreamsRef.current.push(micStream);

      let streamParaGravar: MediaStream = micStream;
      let capturouChamada = false;

      if (modalidade === 'teleatendimento' && navigator.mediaDevices.getDisplayMedia) {
        try {
          const displayStream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: true,
          });
          activeStreamsRef.current.push(displayStream);

          const displayAudioTracks = displayStream.getAudioTracks();
          if (displayAudioTracks.length > 0) {
            const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
            const audioCtx = new AudioCtx();
            audioContextRef.current = audioCtx;
            const destination = audioCtx.createMediaStreamDestination();

            const micSource = audioCtx.createMediaStreamSource(micStream);
            micSource.connect(destination);

            const callAudioOnlyStream = new MediaStream(displayAudioTracks);
            const callSource = audioCtx.createMediaStreamSource(callAudioOnlyStream);
            callSource.connect(destination);

            streamParaGravar = destination.stream;
            capturouChamada = true;
            setTeleAudioCapturado(true);
            showToast(
              'Teleatendimento conectado',
              'Captando seu microfone e o áudio da chamada juntos.',
              'success'
            );
          } else {
            setTeleAudioCapturado(false);
            showToast(
              'Áudio da aba não marcado',
              'Seguindo com o microfone. Marque "Compartilhar áudio da guia" se usar fone de ouvido.',
              'warning'
            );
          }
        } catch {
          setTeleAudioCapturado(false);
          showToast(
            'Captura de aba cancelada',
            'Seguindo com captação pelo microfone. Prefira áudio em viva-voz para ouvir os dois lados.',
            'info'
          );
        }
      } else {
        setTeleAudioCapturado(false);
      }

      const mimeType = getSupportedMimeType();
      const mediaRecorder = mimeType
        ? new MediaRecorder(streamParaGravar, { mimeType })
        : new MediaRecorder(streamParaGravar);

      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      geminiChunksTranscriptRef.current = [];
      chunkCounterRef.current = 0;

      const hasGeminiKey = Boolean(getGeminiApiKey()?.trim());

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
          chunkCounterRef.current += 1;
          const idx = chunkCounterRef.current;
          // Para sessões longas com API Gemini ativa, transcreve blocos de 60s incrementalmente
          if (hasGeminiKey && event.data.size > 3000) {
            transcreverAudioChunkComGemini(event.data, cfg.id, modalidade, idx).then((chunkTxt) => {
              if (chunkTxt) {
                geminiChunksTranscriptRef.current.push(chunkTxt);
                setTranscricaoAoVivo((prev) => {
                  // Se SpeechRecognition não estiver ativo no navegador, exibe blocos do Gemini em tempo real
                  if (!speechSupported) {
                    return prev ? `${prev}\n${chunkTxt}` : chunkTxt;
                  }
                  return prev;
                });
              }
            });
          }
        }
      };

      mediaRecorder.onstop = () => {
        const finalType = mediaRecorder.mimeType || mimeType || 'audio/webm';
        const finalBlob = new Blob(audioChunksRef.current, { type: finalType });
        setAudioBlob(finalBlob);
        setAudioUrl(URL.createObjectURL(finalBlob));
        cleanupMediaStreams();
      };

      // Blocos de 60s evitam sobrecarga em sessões de 45–60 min
      mediaRecorder.start(60000);
      startSpeechRecognition();

      setIsRecording(true);
      setIsPaused(false);
      setSeconds(0);

      timerIntervalRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);

      if (!capturouChamada && modalidade === 'presencial') {
        showToast(
          'Escuta presencial iniciada',
          'A conversa está sendo ouvida e transcrita continuamente.',
          'info'
        );
      }
    } catch (err) {
      console.error('Erro ao iniciar captação:', err);
      cleanupMediaStreams();
      showToast('Microfone indisponível', 'Permita o acesso ao microfone nas configurações do navegador.', 'warning');
    }
  };

  // Pausar ou Retomar
  const togglePause = () => {
    if (!mediaRecorderRef.current) return;

    if (isPaused) {
      mediaRecorderRef.current.resume();
      timerIntervalRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
      startSpeechRecognition();
      setIsPaused(false);
    } else {
      mediaRecorderRef.current.pause();
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      shouldKeepListeningRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      setIsPaused(true);
    }
  };

  // Concluir Gravação
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      shouldKeepListeningRef.current = false;
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);
      setInterimText('');
      showToast(
        'Captação concluída',
        'Clique em "Gerar Resumo e Evolução" para organizar todo o atendimento.',
        'success'
      );
    }
  };

  // Resetar
  const resetAudio = () => {
    cleanupMediaStreams();
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    setAudioBlob(null);
    setAudioUrl(null);
    setTranscricaoAoVivo('');
    setInterimText('');
    setSeconds(0);
    setTeleAudioCapturado(false);
    setIsRecording(false);
    setIsPaused(false);
  };

  const appendSpeakerTag = (speakerLabel: string) => {
    setTranscricaoAoVivo((prev) => {
      const base = prev.trimEnd();
      return base ? `${base}\n[${speakerLabel}]: ` : `[${speakerLabel}]: `;
    });
  };

  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs
        .toString()
        .padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleGenerateSummary = async (simulateDemo = false) => {
    setIsProcessingAI(true);
    try {
      const combinedTranscript =
        !simulateDemo
          ? [transcricaoAoVivo.trim(), geminiChunksTranscriptRef.current.join('\n').trim()]
              .filter(Boolean)
              .join('\n')
          : undefined;

      const soapResult = await processarAudioComGemini(
        simulateDemo ? null : audioBlob,
        pacienteNome,
        cfg.id || especialidade,
        {
          modalidade,
          transcricaoPrevia: combinedTranscript,
          permitirFallbackDemo: simulateDemo,
        }
      );

      if (descartarAudioAposResumo) {
        setAudioBlob(null);
        setAudioUrl(null);
      }

      onSOAPGenerated(soapResult, descartarAudioAposResumo ? null : audioBlob, seconds || 1800, {
        modalidade,
        consentimentoPaciente: simulateDemo ? true : consentimentoPaciente,
        descartarAudioAposResumo,
      });

      showToast(
        'Resumo e evolução gerados',
        `Conteúdo organizado para ${cfg.nomePlano}. Revise antes de salvar.`,
        'success'
      );
    } catch (err) {
      console.error(err);
      showToast('Erro ao processar atendimento', 'Verifique sua conexão e tente novamente.', 'error');
    } finally {
      setIsProcessingAI(false);
    }
  };

  const readyToProcess = !isRecording && (Boolean(audioBlob) || transcricaoAoVivo.trim().length > 10);

  return (
    <Card className="bg-gradient-to-br from-white to-brand-50/30 dark:from-slate-900 dark:to-brand-950/20 border-brand-200 dark:border-brand-900/50 p-5 sm:p-6 space-y-4">
      {/* Cabeçalho do Módulo de Escuta */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300 flex items-center justify-center shrink-0">
            <Radio className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Escuta Contínua e Transcrição Clínica
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Adaptado para {cfg.nomePlano} • Gera transcrição integral e resumo em 6 etapas
            </p>
          </div>
        </div>
        <Badge variant="brand" dot>
          {cfg.nomeArea}
        </Badge>
      </div>

      {/* Seletor de Modalidade (Presencial vs Teleatendimento) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={isRecording}
          onClick={() => setModalidade('presencial')}
          className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
            modalidade === 'presencial'
              ? 'bg-brand-50 dark:bg-brand-950/40 border-brand-500 ring-1 ring-brand-500/30'
              : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 opacity-75 hover:opacity-100'
          } ${isRecording ? 'cursor-not-allowed' : ''}`}
        >
          <Mic className={`w-4 h-4 mt-0.5 shrink-0 ${modalidade === 'presencial' ? 'text-brand-600' : 'text-slate-400'}`} />
          <div>
            <span className="text-xs font-bold text-slate-900 dark:text-white block">Presencial</span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Capta toda a conversa da sala pelo microfone do consultório
            </span>
          </div>
        </button>

        <button
          type="button"
          disabled={isRecording}
          onClick={() => setModalidade('teleatendimento')}
          className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
            modalidade === 'teleatendimento'
              ? 'bg-brand-50 dark:bg-brand-950/40 border-brand-500 ring-1 ring-brand-500/30'
              : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 opacity-75 hover:opacity-100'
          } ${isRecording ? 'cursor-not-allowed' : ''}`}
        >
          <Monitor className={`w-4 h-4 mt-0.5 shrink-0 ${modalidade === 'teleatendimento' ? 'text-brand-600' : 'text-slate-400'}`} />
          <div>
            <span className="text-xs font-bold text-slate-900 dark:text-white block">Teleatendimento</span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Mixa sua voz com o áudio da guia de videochamada
            </span>
          </div>
        </button>
      </div>

      {/* Consentimento LGPD e Política de Privacidade */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
        <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700 dark:text-slate-200">
          <input
            type="checkbox"
            checked={consentimentoPaciente}
            onChange={(e) => setConsentimentoPaciente(e.target.checked)}
            disabled={isRecording}
            className="mt-0.5 w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          <span>
            <strong>Consentimento registrado:</strong> O {cfg.termoAtendidoSingular.toLowerCase()} foi informado e autorizou a transcrição desta conversa para composição do prontuário.
          </span>
        </label>

        <label className="flex items-center gap-2.5 cursor-pointer text-[11px] text-slate-500 dark:text-slate-400 pl-0.5">
          <input
            type="checkbox"
            checked={descartarAudioAposResumo}
            onChange={(e) => setDescartarAudioAposResumo(e.target.checked)}
            className="w-3.5 h-3.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          <span>Descartar arquivo de áudio após concluir a transcrição (manter somente texto e resumo)</span>
        </label>
      </div>

      {/* Console Central do Gravador */}
      <div className="bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 flex flex-col items-center justify-center space-y-4 shadow-sm">
        <div className="text-center">
          <div className="text-3xl font-mono font-bold text-slate-800 dark:text-white tracking-wider">
            {formatTime(seconds)}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
            {isRecording
              ? isPaused
                ? 'Escuta pausada'
                : modalidade === 'teleatendimento' && teleAudioCapturado
                ? 'Ouvindo chamada online e microfone em tempo real'
                : 'Ouvindo atendimento continuamente e transcrevendo'
              : readyToProcess
              ? 'Atendimento capturado. Revise ou gere o resumo organizado abaixo'
              : 'Marque o consentimento e clique no microfone para iniciar'}
          </span>
        </div>

        {/* Animação de Onda Sonora */}
        {isRecording && !isPaused && (
          <div className="flex items-center gap-1.5 h-8 py-1">
            {[40, 75, 90, 50, 85, 100, 60, 95, 45, 80, 65, 30].map((height, i) => (
              <div
                key={i}
                className="w-1.5 bg-brand-500 rounded-full animate-pulse"
                style={{
                  height: `${height}%`,
                  animationDuration: `${0.6 + (i % 4) * 0.2}s`,
                }}
              />
            ))}
          </div>
        )}

        {/* Player opcional caso usuário opte por reter áudio */}
        {audioUrl && !isRecording && !descartarAudioAposResumo && (
          <div className="w-full max-w-md bg-slate-50 dark:bg-slate-900 p-3 rounded-xl flex items-center gap-3 border border-slate-200 dark:border-slate-800">
            <Volume2 className="w-5 h-5 text-brand-600 flex-shrink-0" />
            <audio src={audioUrl} controls className="w-full h-8" />
          </div>
        )}

        {/* Controles */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          {!isRecording && !readyToProcess && (
            <button
              type="button"
              onClick={startRecording}
              className={`w-16 h-16 rounded-full text-white shadow-xl flex items-center justify-center transition-all ${
                consentimentoPaciente
                  ? 'bg-gradient-to-tr from-brand-600 to-teal-400 shadow-brand-500/30 hover:scale-105 active:scale-95'
                  : 'bg-slate-400 cursor-not-allowed opacity-70'
              }`}
              title="Iniciar Escuta"
            >
              <Mic className="w-7 h-7" />
            </button>
          )}

          {isRecording && (
            <>
              <button
                type="button"
                onClick={togglePause}
                className="p-3.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 transition-colors"
                title={isPaused ? 'Retomar' : 'Pausar'}
              >
                {isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={stopRecording}
                className="w-16 h-16 rounded-full bg-rose-600 text-white shadow-xl shadow-rose-500/30 flex items-center justify-center hover:bg-rose-700 active:scale-95 transition-all"
                title="Encerrar Escuta"
              >
                <Square className="w-6 h-6 fill-current" />
              </button>
            </>
          )}

          {readyToProcess && (
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<RefreshCw className="w-4 h-4" />}
                onClick={resetAudio}
              >
                Nova Captação
              </Button>

              <Button
                type="button"
                variant="primary"
                size="md"
                leftIcon={<Sparkles className="w-5 h-5" />}
                onClick={() => handleGenerateSummary(false)}
                isLoading={isProcessingAI}
                className="shadow-md shadow-brand-500/20"
              >
                Gerar Resumo e Evolução
              </Button>
            </div>
          )}

          {!isRecording && !readyToProcess && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Sparkles className="w-4 h-4 text-brand-600" />}
              onClick={() => handleGenerateSummary(true)}
              isLoading={isProcessingAI}
              className="text-xs text-slate-600 dark:text-slate-300"
            >
              Simular Sessão Demo
            </Button>
          )}
        </div>
      </div>

      {/* Área de Transcrição em Tempo Real e Editável */}
      {(isRecording || transcricaoAoVivo || interimText) && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquareText className="w-4 h-4 text-brand-600" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                Transcrição da Conversa
              </span>
              {isRecording && !isPaused && speechSupported && (
                <Badge variant="success" size="sm" dot>
                  Ao Vivo
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => appendSpeakerTag('Profissional')}
                className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
              >
                + Profissional
              </button>
              <button
                type="button"
                onClick={() => appendSpeakerTag(cfg.termoAtendidoSingular)}
                className="px-2 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/50 hover:bg-teal-100 text-[11px] font-semibold text-teal-700 dark:text-teal-300"
              >
                + {cfg.termoAtendidoSingular}
              </button>
            </div>
          </div>

          <textarea
            rows={5}
            value={transcricaoAoVivo}
            onChange={(e) => setTranscricaoAoVivo(e.target.value)}
            placeholder={
              speechSupported
                ? 'A transcrição das falas aparecerá aqui automaticamente durante o atendimento. Você também pode editar ou digitar trechos...'
                : 'Captação de áudio em blocos de 60 segundos ativa. Você pode anotar falas aqui ou processar ao concluir.'
            }
            className="w-full px-3 py-2 text-xs font-mono leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-brand-500 outline-none"
          />

          {interimText && (
            <p className="text-[11px] text-slate-400 italic truncate">
              Captando: {interimText}
            </p>
          )}
        </div>
      )}

      <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        {modalidade === 'teleatendimento' ? (
          <AlertCircle className="w-3.5 h-3.5 text-brand-600 flex-shrink-0 mt-0.5" />
        ) : (
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
        )}
        <span>
          {modalidade === 'teleatendimento'
            ? 'No teleatendimento, ao abrir a janela de compartilhamento do navegador, selecione a guia da chamada e marque a opção de compartilhar áudio.'
            : 'Os trechos são capturados em blocos contínuos e transformados em resumo estruturado para conferência antes de gravar no prontuário.'}
        </span>
      </div>
    </Card>
  );
};
