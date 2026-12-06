import React from 'react';
import {
  Minimize2,
  Pause,
  Play,
  Square,
  ShieldCheck,
  Radio,
  Clock,
  SunMedium,
} from 'lucide-react';

interface SessionFocusOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  pacienteNome?: string;
  targetMinutes: number;
  elapsedSeconds: number;
  isRecording: boolean;
  isPaused: boolean;
  wakeLockActive: boolean;
  blocosProcessados?: number;
  onTogglePause?: () => void;
  onStopAndSummarize?: () => void;
}

function formatClock(totalSeconds: number): string {
  const abs = Math.abs(Math.floor(totalSeconds));
  const hrs = Math.floor(abs / 3600);
  const mins = Math.floor((abs % 3600) / 60);
  const secs = abs % 60;
  const prefix = totalSeconds < 0 ? '+' : '';
  if (hrs > 0) {
    return `${prefix}${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${prefix}${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export const SessionFocusOverlay: React.FC<SessionFocusOverlayProps> = ({
  isOpen,
  onClose,
  pacienteNome,
  targetMinutes,
  elapsedSeconds,
  isRecording,
  isPaused,
  wakeLockActive,
  blocosProcessados = 0,
  onTogglePause,
  onStopAndSummarize,
}) => {
  if (!isOpen) return null;

  const targetSeconds = Math.max(60, targetMinutes * 60);
  const remainingSeconds = targetSeconds - elapsedSeconds;
  const progressPct = Math.min(100, Math.round((elapsedSeconds / targetSeconds) * 100));

  const isExceeded = remainingSeconds < 0;
  const isWarning = !isExceeded && remainingSeconds <= 300; // Últimos 5 minutos

  const numberColorClass = isExceeded
    ? 'text-rose-400'
    : isWarning
    ? 'text-amber-300'
    : 'text-slate-200';

  const progressColorClass = isExceeded
    ? 'bg-rose-500/70'
    : isWarning
    ? 'bg-amber-400/70'
    : 'bg-teal-500/60';

  return (
    <div className="fixed inset-0 z-[80] bg-[#090c12] text-slate-300 flex flex-col justify-between pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] px-5 sm:px-8 select-none">
      {/* Barra Superior Discreta */}
      <div className="max-w-4xl w-full mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-slate-400">
          <Clock className="w-4 h-4 text-slate-500" />
          <span className="font-semibold text-slate-300">
            {pacienteNome ? `Sessão: ${pacienteNome}` : 'Sessão em Andamento'}
          </span>
          <span className="text-slate-600">•</span>
          <span>Meta: {targetMinutes} min</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-xs font-semibold text-slate-300 transition"
        >
          <Minimize2 className="w-4 h-4" />
          <span>Voltar ao Prontuário</span>
        </button>
      </div>

      {/* Centro: Números Gigantes em Fundo Escuro */}
      <div className="max-w-3xl w-full mx-auto flex flex-col items-center justify-center text-center space-y-6 my-auto">
        <div className="space-y-1">
          <span className="text-[11px] uppercase tracking-[0.25em] font-bold text-slate-500">
            {isExceeded ? 'Tempo Excedido' : isWarning ? 'Reta Final da Sessão' : 'Tempo Restante'}
          </span>

          <div
            className={`text-7xl sm:text-8xl md:text-[9.5rem] leading-none font-mono font-bold tracking-tight transition-colors ${numberColorClass}`}
          >
            {formatClock(remainingSeconds)}
          </div>

          <p className="text-xs sm:text-sm font-mono text-slate-500 pt-2">
            Decorrido: {formatClock(elapsedSeconds)}
          </p>
        </div>

        {/* Barra de Progresso Suave */}
        <div className="w-full max-w-md space-y-2">
          <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800/80">
            <div
              className={`h-full transition-all duration-500 ${progressColorClass}`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Status de Escuta & Wake Lock */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs">
          {isRecording && (
            <span
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border ${
                isPaused
                  ? 'bg-amber-950/30 border-amber-800/50 text-amber-300'
                  : 'bg-emerald-950/30 border-emerald-800/50 text-emerald-300'
              }`}
            >
              <Radio className={`w-3.5 h-3.5 ${!isPaused ? 'animate-pulse' : ''}`} />
              <span>
                {isPaused
                  ? 'Escuta Pausada'
                  : `Ouvindo Conversa • ${blocosProcessados} bloco(s)`}
              </span>
            </span>
          )}

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${
              wakeLockActive
                ? 'bg-slate-900 border-slate-700 text-slate-300'
                : 'bg-slate-900/60 border-slate-800 text-slate-500'
            }`}
          >
            <SunMedium className="w-3.5 h-3.5 text-cyan-400" />
            <span>{wakeLockActive ? 'Tela Mantida Ativa' : 'Modo Escuro Ativo'}</span>
          </span>
        </div>
      </div>

      {/* Controles Inferiores */}
      <div className="max-w-xl w-full mx-auto space-y-4 text-center">
        {isRecording && (
          <div className="flex flex-wrap items-center justify-center gap-3">
            {onTogglePause && (
              <button
                type="button"
                onClick={onTogglePause}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sm font-semibold text-slate-200 transition"
              >
                {isPaused ? <Play className="w-4 h-4 text-emerald-400" /> : <Pause className="w-4 h-4 text-amber-400" />}
                <span>{isPaused ? 'Retomar Escuta' : 'Pausar Escuta'}</span>
              </button>
            )}

            {onStopAndSummarize && (
              <button
                type="button"
                onClick={() => {
                  onStopAndSummarize();
                  onClose();
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-rose-700 hover:bg-rose-600 text-sm font-bold text-white shadow-lg transition"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>Encerrar Sessão</span>
              </button>
            )}
          </div>
        )}

        <p className="text-[11px] text-slate-600 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>
            Mantenha o navegador aberto nesta tela escura para preservar a gravação contínua no celular ou tablet.
          </span>
        </p>
      </div>
    </div>
  );
};
