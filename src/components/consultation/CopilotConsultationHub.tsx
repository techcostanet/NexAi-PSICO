import React, { useMemo, useState } from 'react';
import {
  Mic,
  Calendar,
  FileText,
  KeyRound,
  ArrowRight,
  Clock,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDatabase } from '../../context/DatabaseContext';
import { getGeminiApiKey } from '../../services/geminiService';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface CopilotConsultationHubProps {
  onOpenConsultation: (pacienteId: string) => void;
  onSelectPaciente: (pacienteId: string) => void;
  onOpenApiSettings: () => void;
}

const STATUS_LABEL: Record<string, { label: string; variant: 'brand' | 'success' | 'warning' | 'info' | 'neutral' }> = {
  agendado: { label: 'Agendado', variant: 'neutral' },
  confirmado: { label: 'Confirmado', variant: 'info' },
  em_espera: { label: 'Em Espera', variant: 'warning' },
  em_atendimento: { label: 'Em Atendimento', variant: 'brand' },
};

export const CopilotConsultationHub: React.FC<CopilotConsultationHubProps> = ({
  onOpenConsultation,
  onSelectPaciente,
  onOpenApiSettings,
}) => {
  const { specialtyConfig } = useAuth();
  const { pacientes, agendamentos, prontuarios } = useDatabase();
  const [pacienteSelecionado, setPacienteSelecionado] = useState<string>('');

  const hasGeminiKey = Boolean(getGeminiApiKey()?.trim());

  const agendaDestaque = useMemo(() => {
    const hojeStr = new Date().toISOString().split('T')[0];
    const pendentes = agendamentos
      .filter((a) => a.status !== 'cancelado' && a.status !== 'realizado' && a.status !== 'faltou')
      .sort((a, b) => a.dataHoraInicio.localeCompare(b.dataHoraInicio));

    const deHoje = pendentes.filter((a) => a.dataHoraInicio.startsWith(hojeStr));
    if (deHoje.length > 0) {
      return { ehHoje: true, lista: deHoje.slice(0, 6) };
    }
    const futuros = pendentes.filter((a) => a.dataHoraInicio >= hojeStr);
    return { ehHoje: false, lista: futuros.slice(0, 4) };
  }, [agendamentos]);

  const ultimosResumos = useMemo(() => {
    return [...prontuarios]
      .filter(
        (reg) =>
          reg.tipoRegistro === 'evolucao_ia' ||
          Boolean(reg.audioMetadados?.transcricaoBruta) ||
          Boolean(reg.conteudoClinico?.resumoOrganizado)
      )
      .sort((a, b) => b.dataAtendimento.localeCompare(a.dataAtendimento))
      .slice(0, 6);
  }, [prontuarios]);

  const getPacienteNome = (pacienteId: string) =>
    pacientes.find((p) => p.id === pacienteId)?.nomeCompleto || specialtyConfig.termoAtendidoSingular;

  return (
    <div className="space-y-6">
      {/* Cabeçalho da Central do Copiloto */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-600 to-teal-500 text-white flex items-center justify-center shadow-md shadow-brand-500/20 shrink-0">
            <Mic className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Consulta IA
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Copiloto de atendimento para {specialtyConfig.nomePlano}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={hasGeminiKey ? 'success' : 'warning'} dot>
            {hasGeminiKey ? 'Gemini Configurado' : 'Chave Pendente'}
          </Badge>
          {!hasGeminiKey && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<KeyRound className="w-3.5 h-3.5" />}
              onClick={onOpenApiSettings}
            >
              Configurar Chave
            </Button>
          )}
        </div>
      </div>

      {/* Linha Principal: Iniciar Avulso e Agenda do Dia */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1 — Iniciar Atendimento Avulso */}
        <Card className="p-5 sm:p-6 space-y-4 border-brand-200/80 dark:border-brand-900/50 bg-gradient-to-br from-white to-brand-50/30 dark:from-slate-900 dark:to-brand-950/20">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Iniciar Atendimento Avulso
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Escolha o nome abaixo para abrir a tela com cronômetro sob seu comando
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <select
              value={pacienteSelecionado}
              onChange={(e) => setPacienteSelecionado(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none"
            >
              <option value="">
                Selecione {specialtyConfig.termoAtendidoSingular.toLowerCase()}...
              </option>
              {pacientes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nomeCompleto}
                </option>
              ))}
            </select>

            <Button
              type="button"
              variant="primary"
              size="md"
              disabled={!pacienteSelecionado}
              rightIcon={<ArrowRight className="w-4 h-4" />}
              onClick={() => onOpenConsultation(pacienteSelecionado)}
              className="w-full shadow-sm"
            >
              Abrir Atendimento
            </Button>
          </div>
        </Card>

        {/* Card 2 — Agenda do Dia */}
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {agendaDestaque.ehHoje ? 'Atendimentos de Hoje' : 'Próximos Atendimentos'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Abra o registro já vinculado ao {specialtyConfig.termoAtendidoSingular.toLowerCase()}
                </p>
              </div>
            </div>
            <Badge variant="info" size="sm">
              {agendaDestaque.lista.length}
            </Badge>
          </div>

          {agendaDestaque.lista.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-6 text-center">
              Nenhum agendamento pendente encontrado.
            </p>
          ) : (
            <div className="space-y-2.5">
              {agendaDestaque.lista.map((ag) => {
                const dt = new Date(ag.dataHoraInicio);
                const statusInfo = STATUS_LABEL[ag.status] || { label: ag.status, variant: 'neutral' as const };
                return (
                  <div
                    key={ag.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {ag.pacienteNome || getPacienteNome(ag.pacienteId)}
                        </span>
                        <Badge variant={statusInfo.variant} size="sm">
                          {statusInfo.label}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        <span>
                          {dt.toLocaleDateString('pt-BR')} às{' '}
                          {dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => onOpenConsultation(ag.pacienteId)}
                    >
                      Atender
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Card 3 — Histórico Recente de Resumos e Transcrições */}
      <Card className="p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Resumos Recentes
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Últimas evoluções registradas com transcrição e resumo organizado
              </p>
            </div>
          </div>
          <Badge variant="brand" size="sm">
            {ultimosResumos.length}
          </Badge>
        </div>

        {ultimosResumos.length === 0 ? (
          <p className="text-xs text-slate-400 italic py-6 text-center">
            Ainda não há transcrições salvas para este perfil.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ultimosResumos.map((reg) => {
              const dt = new Date(reg.dataAtendimento);
              const preview =
                reg.conteudoClinico?.resumoOrganizado?.principaisQueixasRelatos ||
                reg.conteudoClinico?.subjetivo ||
                reg.audioMetadados?.transcricaoBruta ||
                'Registro clínico salvo.';
              return (
                <div
                  key={reg.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                        <User className="w-3.5 h-3.5 text-brand-600" />
                        {getPacienteNome(reg.pacienteId)}
                      </span>
                      {reg.audioMetadados?.modalidade && (
                        <Badge variant="info" size="sm">
                          {reg.audioMetadados.modalidade === 'teleatendimento'
                            ? 'Teleatendimento'
                            : 'Presencial'}
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {dt.toLocaleDateString('pt-BR')} às{' '}
                      {dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {preview}
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onSelectPaciente(reg.pacienteId)}
                    >
                      Ver Prontuário
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};
