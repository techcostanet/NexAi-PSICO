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
  KeyRound,
  Video,
  Moon,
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

export interface RecorderLiveState {
  isRecording: boolean;
  isPaused: boolean;
  elapsedSeconds: number;
  blocosTranscritos: number;
}

interface AudioConsultationRecorderProps {
  pacienteId?: string;
  pacienteNome?: string;
  especialidade?: string;
  specialtyType?: SpecialtyType;
  remoteAudioStream?: MediaStream | null;
  videoRoomOpen?: boolean;
  targetMinutes?: number;
  autoOpenFocusMode?: boolean;
  controlsRef?: React.MutableRefObject<{ togglePause: () => void; stopRecording: () => void } | null>;
  onRecorderStateChange?: (state: RecorderLiveState) => void;
  onRequestOpenFocusMode?: () => void;
  onToggleVideoRoom?: (open: boolean) => void;
  onOpenApiSettings?: () => void;
  onSOAPGenerated: (
    soap: GeminiSOAPResponse,
    audioBlob: Blob | null,
    duracaoSegundos: number,
    meta: RecorderSessionMeta
  ) => void;
}

const SEGMENT_DURATION_MS = 90000; // Blocos independentes de 1m30s com cabeçalho íntegro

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
  pacienteId,
  pacienteNome = 'Paciente',
  especialidade = 'Psiquiatria',
  specialtyType,
  remoteAudioStream,
  videoRoomOpen = false,
  targetMinutes = 50,
  autoOpenFocusMode = false,
  controlsRef,
  onRecorderStateChange,
  onRequestOpenFocusMode,
  onToggleVideoRoom,
  onOpenApiSettings,
  onSOAPGenerated,
}) => {
  const { showToast } = useToast();
  const cfg = getSpecialtyConfig(specialtyType);
  const draftKey = `nexai_copiloto_rascunho_${pacienteId || 'geral'}`;

  const [modalidade, setModalidade] = useState<ModalidadeAtendimento>('presencial');
  const [consentimentoPaciente, setConsentimentoPaciente] = useState<boolean>(false);
  const [descartarAudioAposResumo, setDescartarAudioAposResumo] = useState<boolean>(true);

  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [blocosTranscritos, setBlocosTranscritos] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcricaoAoVivo, setTranscricaoAoVivo] = useState<string>(() => {
    return sessionStorage.getItem(`nexai_copiloto_rascunho_${pacienteId || 'geral'}`) || '';
  });
  const [interimText, setInterimText] = useState<string>('');
  const [speechSupported, setSpeechSupported] = useState<boolean>(false);
  const [micPermission, setMicPermission] = useState<'prompt' | 'granted' | 'denied' | 'unknown'>('unknown');
  const [micErrorDetail, setMicErrorDetail] = useState<string | null>(null);
  const [teleAudioCapturado, setTeleAudioCapturado] = useState<boolean>(false);
  const [isProcessingAI, setIsProcessingAI] = useState(false);

  const masterStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const segmentChunksRef = useRef<Blob[]>([]);
  const geminiSegmentsTranscriptRef = useRef<string[]>([]);
  const lastRecordedSegmentBlobRef = useRef<Blob | null>(null);
  const segmentCounterRef = useRef<number>(0);

  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rotationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeStreamsRef = useRef<MediaStream[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const recognitionRef = useRef<any>(null);
  const shouldKeepListeningRef = useRef<boolean>(false);
  const isRotatingRef = useRef<boolean>(false);
  const isRecordingRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const segmentStartTimestampRef = useRef<number>(0);
  const accumulatedMsRef = useRef<number>(0);

  const hasGeminiKey = Boolean(getGeminiApiKey()?.trim());

  const getCurrentElapsedSeconds = () => {
    const runningMs =
      isRecordingRef.current && !isPausedRef.current && segmentStartTimestampRef.current > 0
        ? Date.now() - segmentStartTimestampRef.current
        : 0;
    return Math.floor((accumulatedMsRef.current + runningMs) / 1000);
  };

  useEffect(() => {
    if (onRecorderStateChange) {
      onRecorderStateChange({
        isRecording,
        isPaused,
        elapsedSeconds: seconds,
        blocosTranscritos,
      });
    }
  }, [isRecording, isPaused, seconds, blocosTranscritos]);

  useEffect(() => {
    const handleVisibilityCheck = () => {
      if (document.visibilityState === 'visible' && isRecordingRef.current) {
        setSeconds(getCurrentElapsedSeconds());
        if (!isPausedRef.current && mediaRecorderRef.current?.state === 'inactive') {
          showToast(
            'Gravação pausada pelo dispositivo',
            'O bloqueio de tela interrompeu o microfone. Os blocos anteriores estão salvos no rascunho.',
            'warning'
          );
          stopRecording();
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityCheck);
    return () => document.removeEventListener('visibilitychange', handleVisibilityCheck);
  }, []);

  useEffect(() => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setSpeechSupported(Boolean(SpeechRec));

    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((status) => {
          setMicPermission(status.state as 'prompt' | 'granted' | 'denied');
          status.onchange = () => {
            setMicPermission(status.state as 'prompt' | 'granted' | 'denied');
            if (status.state === 'granted') setMicErrorDetail(null);
          };
        })
        .catch(() => setMicPermission('unknown'));
    }
  }, []);

  // Carrega rascunho se trocar de paciente
  useEffect(() => {
    const saved = sessionStorage.getItem(draftKey) || '';
    setTranscricaoAoVivo(saved);
  }, [draftKey]);

  // Auto-salva transcrição em rascunho durante a sessão para evitar perda
  useEffect(() => {
    if (transcricaoAoVivo.trim()) {
      sessionStorage.setItem(draftKey, transcricaoAoVivo);
    }
  }, [transcricaoAoVivo, draftKey]);

  // Atualiza status quando a Sala de Vídeo WebRTC conecta a voz remota
  useEffect(() => {
    if (remoteAudioStream && remoteAudioStream.getAudioTracks().length > 0) {
      setModalidade('teleatendimento');
      setTeleAudioCapturado(true);
    }
  }, [remoteAudioStream]);

  const cleanupMediaStreams = () => {
    shouldKeepListeningRef.current = false;
    isRecordingRef.current = false;
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (rotationIntervalRef.current) clearInterval(rotationIntervalRef.current);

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
    masterStreamRef.current = null;

    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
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
        // Reconexão tratada no onend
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
      // fallback via blocos Gemini
    }
  };

  const spawnSegmentRecorder = (stream: MediaStream, modalidadeAtual: ModalidadeAtendimento) => {
    const mimeType = getSupportedMimeType();
    let recorder: MediaRecorder;
    try {
      recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    } catch {
      recorder = new MediaRecorder(stream);
    }
    mediaRecorderRef.current = recorder;
    segmentChunksRef.current = [];

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        segmentChunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      const finalType = recorder.mimeType || mimeType || 'audio/webm';
      const segmentBlob = new Blob(segmentChunksRef.current, { type: finalType });
      lastRecordedSegmentBlobRef.current = segmentBlob;

      segmentCounterRef.current += 1;
      const idx = segmentCounterRef.current;
      const temGemini = Boolean(getGeminiApiKey()?.trim());

      // Cada bloco encerrado possui cabeçalho próprio íntegro -> transcreve com Gemini sem perda!
      if (temGemini && segmentBlob.size > 3000) {
        transcreverAudioChunkComGemini(segmentBlob, cfg.id, modalidadeAtual, idx).then((chunkTxt) => {
          if (chunkTxt) {
            geminiSegmentsTranscriptRef.current.push(chunkTxt);
            setBlocosTranscritos((n) => n + 1);
            if (!speechSupported) {
              setTranscricaoAoVivo((prev) => (prev ? `${prev}\n${chunkTxt}` : chunkTxt));
            }
          }
        });
      }

      if (isRotatingRef.current && isRecordingRef.current && masterStreamRef.current) {
        isRotatingRef.current = false;
        spawnSegmentRecorder(masterStreamRef.current, modalidadeAtual);
      } else if (!isRecordingRef.current) {
        setAudioBlob(segmentBlob);
        setAudioUrl(URL.createObjectURL(segmentBlob));
        cleanupMediaStreams();
      }
    };

    recorder.start();
  };

  // Solicitar / testar permissão nativa do navegador (exibe popup no canto superior esquerdo)
  const requestMicrophoneStream = async (): Promise<MediaStream> => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('UNSUPPORTED_CONTEXT');
    }
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (firstErr: any) {
      if (firstErr?.name === 'OverconstrainedError') {
        return await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      throw firstErr;
    }
  };

  const handleRequestMicPermission = async () => {
    setMicErrorDetail(null);
    try {
      const testStream = await requestMicrophoneStream();
      testStream.getTracks().forEach((t) => t.stop());
      setMicPermission('granted');
      showToast('Microfone autorizado', 'Permissão concedida pelo navegador. Já pode iniciar a escuta.', 'success');
    } catch (err: any) {
      handleMicError(err);
    }
  };

  const handleMicError = (err: any) => {
    const name = err?.name || '';
    const msg = err?.message || '';
    if (msg === 'UNSUPPORTED_CONTEXT') {
      const detail = 'Navegador sem suporte ou acesso fora de HTTPS seguro.';
      setMicErrorDetail(detail);
      showToast('Acesso HTTPS necessário', detail, 'warning');
      return;
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      const detail = 'Nenhum microfone encontrado neste aparelho. Conecte um fone ou microfone e tente novamente.';
      setMicErrorDetail(detail);
      showToast('Microfone não detectado', detail, 'warning');
      return;
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      const detail = 'O microfone está ocupado ou bloqueado pelo sistema. Feche outros apps usando áudio e tente de novo.';
      setMicErrorDetail(detail);
      showToast('Microfone ocupado', detail, 'warning');
      return;
    }
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      setMicPermission('denied');
      const detail =
        'Permissão bloqueada no navegador ou sistema. Clique no ícone ao lado do endereço (canto superior esquerdo) e mude Microfone para Permitir.';
      setMicErrorDetail(detail);
      showToast('Permissão de microfone bloqueada', detail, 'warning');
      return;
    }
    const detail = `Falha ao abrir áudio (${name || 'erro desconhecido'}). Verifique as permissões do navegador.`;
    setMicErrorDetail(detail);
    showToast('Erro no áudio', detail, 'warning');
  };

  // Iniciar Gravação (Presencial, Teleatendimento Sala Nativa ou Chamada Externa)
  const startRecording = async () => {
    if (!consentimentoPaciente) {
      showToast(
        'Consentimento obrigatório',
        `Confirme a ciência do ${cfg.termoAtendidoSingular.toLowerCase()} antes de iniciar a escuta.`,
        'warning'
      );
      return;
    }

    setMicErrorDetail(null);

    let micStream: MediaStream;
    try {
      micStream = await requestMicrophoneStream();
      setMicPermission('granted');
    } catch (err) {
      console.error('Erro ao obter permissão do microfone:', err);
      handleMicError(err);
      return;
    }

    try {
      activeStreamsRef.current.push(micStream);

      let streamParaGravar: MediaStream = micStream;
      let capturouChamada = false;

      if (modalidade === 'teleatendimento') {
        // 1. Prioridade: Stream WebRTC nativo da Sala de Vídeo integrada (funciona em PC e Celular!)
        if (remoteAudioStream && remoteAudioStream.getAudioTracks().length > 0) {
          const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
          const audioCtx = new AudioCtx();
          audioContextRef.current = audioCtx;
          const destination = audioCtx.createMediaStreamDestination();

          audioCtx.createMediaStreamSource(micStream).connect(destination);
          audioCtx.createMediaStreamSource(new MediaStream(remoteAudioStream.getAudioTracks())).connect(destination);

          streamParaGravar = destination.stream;
          capturouChamada = true;
          setTeleAudioCapturado(true);
          showToast(
            'Sala integrada conectada ao Copiloto',
            'Captando sua voz e o áudio remoto com fone ou viva-voz.',
            'success'
          );
        } else if (navigator.mediaDevices.getDisplayMedia) {
          // 2. Alternativa: Chamada externa em outra aba no computador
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

              audioCtx.createMediaStreamSource(micStream).connect(destination);
              audioCtx.createMediaStreamSource(new MediaStream(displayAudioTracks)).connect(destination);

              streamParaGravar = destination.stream;
              capturouChamada = true;
              setTeleAudioCapturado(true);
              showToast(
                'Chamada externa conectada',
                'Captando seu microfone e o áudio da guia compartilhada.',
                'success'
              );
            } else {
              setTeleAudioCapturado(false);
              showToast(
                'Áudio da guia não selecionado',
                'Seguindo pelo microfone. Prefira a Sala de Vídeo NexAi ou marque áudio da guia.',
                'warning'
              );
            }
          } catch {
            setTeleAudioCapturado(false);
            showToast(
              'Captura externa cancelada',
              'Seguindo com microfone. Use a Sala de Vídeo NexAi para captar os dois lados.',
              'info'
            );
          }
        }
      } else {
        setTeleAudioCapturado(false);
      }

      masterStreamRef.current = streamParaGravar;
      geminiSegmentsTranscriptRef.current = [];
      segmentCounterRef.current = 0;
      accumulatedMsRef.current = 0;
      segmentStartTimestampRef.current = Date.now();
      setBlocosTranscritos(0);
      isRecordingRef.current = true;
      isPausedRef.current = false;
      isRotatingRef.current = false;

      spawnSegmentRecorder(streamParaGravar, modalidade);
      startSpeechRecognition();

      setIsRecording(true);
      setIsPaused(false);
      setSeconds(0);

      timerIntervalRef.current = setInterval(() => {
        setSeconds(getCurrentElapsedSeconds());
      }, 1000);

      if (autoOpenFocusMode && onRequestOpenFocusMode) {
        onRequestOpenFocusMode();
      }

      // Rotação automática a cada 90s gerando blocos independentes válidos para sessões longas
      rotationIntervalRef.current = setInterval(() => {
        const rec = mediaRecorderRef.current;
        if (rec && rec.state === 'recording') {
          isRotatingRef.current = true;
          rec.stop();
        }
      }, SEGMENT_DURATION_MS);

      if (!capturouChamada && modalidade === 'presencial') {
        showToast(
          'Escuta presencial iniciada',
          'A conversa está sendo ouvida e transcrita em blocos contínuos.',
          'info'
        );
      }
    } catch (err: any) {
      console.error('Erro ao iniciar gravação de áudio:', err);
      cleanupMediaStreams();
      const detail = `Não foi possível iniciar o gravador (${err?.name || 'erro de áudio'}). Tente alternar para Presencial ou recarregar a página.`;
      setMicErrorDetail(detail);
      showToast('Falha ao iniciar gravador', detail, 'warning');
    }
  };

  const togglePause = () => {
    const rec = mediaRecorderRef.current;
    if (!rec) return;

    if (isPausedRef.current) {
      if (rec.state === 'paused') rec.resume();
      segmentStartTimestampRef.current = Date.now();
      isPausedRef.current = false;
      timerIntervalRef.current = setInterval(() => {
        setSeconds(getCurrentElapsedSeconds());
      }, 1000);
      startSpeechRecognition();
      setIsPaused(false);
    } else {
      if (segmentStartTimestampRef.current > 0) {
        accumulatedMsRef.current += Date.now() - segmentStartTimestampRef.current;
        segmentStartTimestampRef.current = 0;
      }
      isPausedRef.current = true;
      setSeconds(getCurrentElapsedSeconds());
      if (rec.state === 'recording') rec.pause();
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

  const stopRecording = () => {
    if (isRecordingRef.current) {
      if (!isPausedRef.current && segmentStartTimestampRef.current > 0) {
        accumulatedMsRef.current += Date.now() - segmentStartTimestampRef.current;
      }
      segmentStartTimestampRef.current = 0;
      const finalElapsed = Math.floor(accumulatedMsRef.current / 1000);
      setSeconds(finalElapsed);

      isRecordingRef.current = false;
      isPausedRef.current = false;
      isRotatingRef.current = false;
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (rotationIntervalRef.current) clearInterval(rotationIntervalRef.current);
      shouldKeepListeningRef.current = false;

      const rec = mediaRecorderRef.current;
      if (rec && rec.state !== 'inactive') {
        rec.stop();
      } else {
        cleanupMediaStreams();
      }

      setIsRecording(false);
      setIsPaused(false);
      setInterimText('');
      showToast(
        'Captação concluída',
        'Clique em "Gerar Resumo e Evolução" para estruturar o prontuário.',
        'success'
      );
    }
  };

  if (controlsRef) {
    controlsRef.current = { togglePause, stopRecording };
  }

  const resetAudio = () => {
    cleanupMediaStreams();
    sessionStorage.removeItem(draftKey);
    setAudioBlob(null);
    setAudioUrl(null);
    setTranscricaoAoVivo('');
    setInterimText('');
    setBlocosTranscritos(0);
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
      const geminiChunksText = geminiSegmentsTranscriptRef.current.join('\n').trim();
      const liveText = transcricaoAoVivo.trim();

      const combinedTranscript = !simulateDemo
        ? geminiChunksText && liveText && !geminiChunksText.includes(liveText)
          ? `${liveText}\n\n[Transcrição Detalhada IA]:\n${geminiChunksText}`
          : geminiChunksText || liveText
        : undefined;

      const soapResult = await processarAudioComGemini(
        simulateDemo ? null : audioBlob || lastRecordedSegmentBlobRef.current,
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

      sessionStorage.removeItem(draftKey);

      onSOAPGenerated(soapResult, descartarAudioAposResumo ? null : audioBlob, seconds || 1800, {
        modalidade,
        consentimentoPaciente: simulateDemo ? true : consentimentoPaciente,
        descartarAudioAposResumo,
      });

      showToast(
        'Resumo e evolução gerados',
        `Conteúdo organizado para ${cfg.nomePlano}. Revise antes de assinar.`,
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
      {/* Cabeçalho do Copiloto */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300 flex items-center justify-center shrink-0">
            <Radio className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Copiloto de Atendimento Clínico
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {cfg.nomePlano} • Blocos contínuos de 90s + resumo completo em 6 etapas
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={hasGeminiKey ? 'success' : 'warning'} dot>
            {hasGeminiKey ? 'Gemini Ativo' : 'Chave Própria Pendente'}
          </Badge>
          {!hasGeminiKey && onOpenApiSettings && (
            <button
              type="button"
              onClick={onOpenApiSettings}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-[11px] font-bold transition"
            >
              <KeyRound className="w-3 h-3" />
              Configurar Chave
            </button>
          )}
        </div>
      </div>

      {/* Seletor de Modalidade (Presencial ou Teleatendimento) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={isRecording}
          onClick={() => {
            setModalidade('presencial');
            if (videoRoomOpen && onToggleVideoRoom) onToggleVideoRoom(false);
          }}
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
              Capta toda a conversa da sala pelo microfone
            </span>
          </div>
        </button>

        <div
          className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
            modalidade === 'teleatendimento'
              ? 'bg-brand-50 dark:bg-brand-950/40 border-brand-500 ring-1 ring-brand-500/30'
              : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
          }`}
        >
          <button
            type="button"
            disabled={isRecording}
            onClick={() => setModalidade('teleatendimento')}
            className={`text-left flex items-start gap-2.5 w-full ${isRecording ? 'cursor-not-allowed' : ''}`}
          >
            <Monitor className={`w-4 h-4 mt-0.5 shrink-0 ${modalidade === 'teleatendimento' ? 'text-brand-600' : 'text-slate-400'}`} />
            <div>
              <span className="text-xs font-bold text-slate-900 dark:text-white block">Teleatendimento</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Sala integrada PWA ou chamada externa no navegador
              </span>
            </div>
          </button>

          {modalidade === 'teleatendimento' && onToggleVideoRoom && (
            <Button
              type="button"
              size="sm"
              variant={videoRoomOpen ? 'outline' : 'primary'}
              onClick={() => onToggleVideoRoom(!videoRoomOpen)}
              leftIcon={<Video className="w-3.5 h-3.5" />}
              className="text-[11px] h-7 w-full"
            >
              {videoRoomOpen ? 'Recolher Sala de Vídeo' : 'Abrir Sala de Vídeo NexAi'}
            </Button>
          )}
        </div>
      </div>

      {/* Consentimento LGPD */}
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
            <strong>Consentimento registrado:</strong> O {cfg.termoAtendidoSingular.toLowerCase()} foi informado e autorizou a transcrição desta conversa para registro no prontuário.
          </span>
        </label>

        <label className="flex items-center gap-2.5 cursor-pointer text-[11px] text-slate-500 dark:text-slate-400 pl-0.5">
          <input
            type="checkbox"
            checked={descartarAudioAposResumo}
            onChange={(e) => setDescartarAudioAposResumo(e.target.checked)}
            className="w-3.5 h-3.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          <span>Descartar áudio após transcrever (manter somente texto e resumo organizado)</span>
        </label>
      </div>

      {/* Console Central */}
      <div className="bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 flex flex-col items-center justify-center space-y-4 shadow-sm">
        <div className="w-full flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>
            Tempo padrão: <strong className="text-slate-700 dark:text-slate-200">{targetMinutes} min</strong>
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {micPermission !== 'granted' && (
              <button
                type="button"
                onClick={handleRequestMicPermission}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 text-[11px] font-semibold transition"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>{micPermission === 'denied' ? 'Como Liberar Microfone' : 'Permitir Microfone'}</span>
              </button>
            )}
            {onRequestOpenFocusMode && (
              <button
                type="button"
                onClick={onRequestOpenFocusMode}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-100 text-[11px] font-semibold transition"
              >
                <Moon className="w-3.5 h-3.5 text-cyan-400" />
                <span>Tela Foco Escura</span>
              </button>
            )}
          </div>
        </div>

        {(micErrorDetail || micPermission === 'denied') && (
          <div className="w-full p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2 text-left">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block">Microfone precisa de permissão no navegador</strong>
              <span>
                {micErrorDetail ||
                  'Clique no ícone ao lado do endereço do site (canto superior esquerdo), mude Microfone para Permitir e recarregue.'}
              </span>
            </div>
          </div>
        )}

        <div className="text-center">
          <div className="text-3xl font-mono font-bold text-slate-800 dark:text-white tracking-wider">
            {formatTime(seconds)}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
            {isRecording
              ? isPaused
                ? 'Escuta pausada'
                : modalidade === 'teleatendimento' && teleAudioCapturado
                ? `Ouvindo teleatendimento e microfone • ${blocosTranscritos} bloco(s) processado(s)`
                : `Ouvindo continuamente em blocos de 90s • ${blocosTranscritos} bloco(s) processado(s)`
              : readyToProcess
              ? 'Conversa capturada. Gere o resumo organizado abaixo'
              : 'Marque o consentimento e clique no microfone para iniciar'}
          </span>
        </div>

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

        {audioUrl && !isRecording && !descartarAudioAposResumo && (
          <div className="w-full max-w-md bg-slate-50 dark:bg-slate-900 p-3 rounded-xl flex items-center gap-3 border border-slate-200 dark:border-slate-800">
            <Volume2 className="w-5 h-5 text-brand-600 flex-shrink-0" />
            <audio src={audioUrl} controls className="w-full h-8" />
          </div>
        )}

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

      {/* Transcrição Contínua Editável */}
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
                ? 'A transcrição aparece aqui automaticamente enquanto vocês conversam...'
                : 'Captação em blocos de 90 segundos ativa. O texto aparecerá ao processar os blocos.'
            }
            className="w-full px-3 py-2 text-xs font-mono leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-brand-500 outline-none"
          />

          {interimText && (
            <p className="text-[11px] text-slate-400 italic truncate">Captando: {interimText}</p>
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
            ? 'Abra a Sala de Vídeo NexAi acima para captar você e o atendido mesmo no celular ou com fone de ouvido.'
            : 'Os trechos são fechados em blocos seguros de 90 segundos e salvos em rascunho automático até o fechamento do prontuário.'}
        </span>
      </div>
    </Card>
  );
};
