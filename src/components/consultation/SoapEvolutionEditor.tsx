import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ConteudoClinicoSOAP, Medicacao, ModalidadeAtendimento, ResumoAtendimentoOrganizado } from '../../types';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  Pill,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  ListChecks,
  FileText,
  Mic,
  Copy,
  Check,
} from 'lucide-react';

interface SoapEvolutionEditorProps {
  initialSoap: ConteudoClinicoSOAP;
  transcricao?: string;
  modalidade?: ModalidadeAtendimento;
  duracaoSegundos?: number;
  onSave: (soap: ConteudoClinicoSOAP, transcricaoAtualizada?: string) => void;
  isSaving?: boolean;
  isAiGenerated?: boolean;
}

const EMPTY_RESUMO: ResumoAtendimentoOrganizado = {
  aberturaContextualizacao: '',
  principaisQueixasRelatos: '',
  estadoEmocionalComportamental: '',
  intervencoesAbordadas: '',
  encaminhamentosCombinados: '',
  pontosAtencaoProximoEncontro: '',
};

const RESUMO_ETAPAS: Array<{
  key: keyof ResumoAtendimentoOrganizado;
  numero: string;
  titulo: string;
  corBorder: string;
  corBadge: string;
}> = [
  {
    key: 'aberturaContextualizacao',
    numero: '1',
    titulo: 'Abertura e Contexto Inicial',
    corBorder: 'border-l-sky-500',
    corBadge: 'bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300',
  },
  {
    key: 'principaisQueixasRelatos',
    numero: '2',
    titulo: 'Principais Relatos da Conversa',
    corBorder: 'border-l-indigo-500',
    corBadge: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300',
  },
  {
    key: 'estadoEmocionalComportamental',
    numero: '3',
    titulo: 'Estado Emocional Observado',
    corBorder: 'border-l-violet-500',
    corBadge: 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300',
  },
  {
    key: 'intervencoesAbordadas',
    numero: '4',
    titulo: 'Intervenções Realizadas',
    corBorder: 'border-l-teal-500',
    corBadge: 'bg-teal-100 text-teal-700 dark:bg-teal-900/50 dark:text-teal-300',
  },
  {
    key: 'encaminhamentosCombinados',
    numero: '5',
    titulo: 'Combinados e Condutas',
    corBorder: 'border-l-emerald-500',
    corBadge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
  },
  {
    key: 'pontosAtencaoProximoEncontro',
    numero: '6',
    titulo: 'Atenção no Próximo Encontro',
    corBorder: 'border-l-amber-500',
    corBadge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
  },
];

export const SoapEvolutionEditor: React.FC<SoapEvolutionEditorProps> = ({
  initialSoap,
  transcricao,
  modalidade,
  duracaoSegundos,
  onSave,
  isSaving = false,
  isAiGenerated = true,
}) => {
  const { specialtyConfig } = useAuth();
  const labels = specialtyConfig.evolucaoLabels;
  const [soap, setSoap] = useState<ConteudoClinicoSOAP>(initialSoap);
  const [transcricaoAtual, setTranscricaoAtual] = useState<string>(transcricao || '');
  const [copiado, setCopiado] = useState(false);

  const hasResumo = Boolean(initialSoap.resumoOrganizado);
  const hasTranscricao = Boolean(transcricao && transcricao.trim().length > 0);

  const [activeTab, setActiveTab] = useState<'resumo' | 'soap' | 'transcricao'>(
    hasResumo ? 'resumo' : 'soap'
  );

  // Adicionar Medicação rápida (exclusivo Psiquiatria)
  const [novaMed, setNovaMed] = useState<Medicacao>({
    nome: '',
    dosagem: '',
    posologia: '',
    controlada: true,
    usoContinuo: true,
  });
  const [mostrarAddMed, setMostrarAddMed] = useState(false);

  const handleAddMed = () => {
    if (!novaMed.nome) return;
    setSoap((prev) => ({
      ...prev,
      medicacoesPrescritas: [...prev.medicacoesPrescritas, novaMed],
    }));
    setNovaMed({
      nome: '',
      dosagem: '',
      posologia: '',
      controlada: true,
      usoContinuo: true,
    });
    setMostrarAddMed(false);
  };

  const handleRemoveMed = (index: number) => {
    setSoap((prev) => ({
      ...prev,
      medicacoesPrescritas: prev.medicacoesPrescritas.filter((_, i) => i !== index),
    }));
  };

  const handleResumoFieldChange = (field: keyof ResumoAtendimentoOrganizado, value: string) => {
    setSoap((prev) => ({
      ...prev,
      resumoOrganizado: {
        ...(prev.resumoOrganizado || EMPTY_RESUMO),
        [field]: value,
      },
    }));
  };

  const handleCopiarTranscricao = () => {
    if (!transcricaoAtual) return;
    navigator.clipboard.writeText(transcricaoAtual);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const resumoObj = soap.resumoOrganizado || EMPTY_RESUMO;

  return (
    <div className="space-y-5">
      {/* Abas Superiores */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {hasResumo && (
            <button
              type="button"
              onClick={() => setActiveTab('resumo')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'resumo'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>Resumo Organizado</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('soap')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'soap'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{labels.titulo}</span>
          </button>

          {(hasTranscricao || transcricaoAtual) && (
            <button
              type="button"
              onClick={() => setActiveTab('transcricao')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'transcricao'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Transcrição</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {modalidade && (
            <Badge variant="info" size="sm">
              {modalidade === 'teleatendimento' ? 'Teleatendimento' : 'Presencial'}
            </Badge>
          )}
          <Badge variant={isAiGenerated ? 'success' : 'brand'} dot>
            {isAiGenerated ? 'Resumo Estruturado IA' : 'Registro Manual'}
          </Badge>
        </div>
      </div>

      {/* ABA 1: RESUMO ORGANIZADO POR ETAPAS */}
      {activeTab === 'resumo' && (
        <div className="space-y-3.5">
          <div className="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-900 text-xs text-teal-900 dark:text-teal-200">
            Resumo organizado percorrendo todas as partes da conversa ({specialtyConfig.nomePlano}). Ajuste qualquer etapa antes de assinar o prontuário.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {RESUMO_ETAPAS.map((etapa) => (
              <Card key={etapa.key} className={`space-y-2 border-l-4 ${etapa.corBorder} p-4`}>
                <div className="flex items-center gap-2">
                  <span
                    className={`w-6 h-6 rounded-md font-black text-xs flex items-center justify-center ${etapa.corBadge}`}
                  >
                    {etapa.numero}
                  </span>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">{etapa.titulo}</h4>
                </div>
                <textarea
                  rows={3}
                  value={resumoObj[etapa.key]}
                  onChange={(e) => handleResumoFieldChange(etapa.key, e.target.value)}
                  className="w-full px-3 py-2 text-xs leading-relaxed bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-brand-500 text-slate-800 dark:text-slate-100"
                />
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ABA 2: EVOLUÇÃO TÉCNICA DA ESPECIALIDADE */}
      {activeTab === 'soap' && (
        <div className="space-y-4">
          {/* BLOCO 1 */}
          <Card className="space-y-2 border-l-4 border-l-brand-500">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-brand-100 dark:bg-brand-900/60 text-brand-700 dark:text-brand-300 font-black text-xs flex items-center justify-center">
                {labels.bloco1Sigla}
              </span>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {labels.bloco1Titulo}
              </h4>
            </div>
            <textarea
              rows={3}
              value={soap.subjetivo}
              onChange={(e) => setSoap({ ...soap, subjetivo: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-brand-500"
              placeholder={labels.bloco1Placeholder}
            />
          </Card>

          {/* BLOCO 2 */}
          <Card className="space-y-2 border-l-4 border-l-blue-500">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-black text-xs flex items-center justify-center">
                {labels.bloco2Sigla}
              </span>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {labels.bloco2Titulo}
              </h4>
            </div>
            <textarea
              rows={3}
              value={soap.objetivo}
              onChange={(e) => setSoap({ ...soap, objetivo: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-brand-500"
              placeholder={labels.bloco2Placeholder}
            />
          </Card>

          {/* BLOCO 3 */}
          <Card className="space-y-2 border-l-4 border-l-purple-500">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 font-black text-xs flex items-center justify-center">
                {labels.bloco3Sigla}
              </span>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {labels.bloco3Titulo}
              </h4>
            </div>
            <input
              type="text"
              value={soap.avaliacao}
              onChange={(e) => setSoap({ ...soap, avaliacao: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold text-brand-900 dark:text-brand-300 focus:ring-2 focus:ring-brand-500"
              placeholder={labels.bloco3Placeholder}
            />
          </Card>

          {/* BLOCO 4 */}
          <Card className="space-y-2 border-l-4 border-l-emerald-500">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 font-black text-xs flex items-center justify-center">
                {labels.bloco4Sigla}
              </span>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {labels.bloco4Titulo}
              </h4>
            </div>
            <textarea
              rows={3}
              value={soap.planoTerapeutico}
              onChange={(e) => setSoap({ ...soap, planoTerapeutico: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-brand-500"
              placeholder={labels.bloco4Placeholder}
            />
          </Card>

          {/* PRESCRIÇÃO MÉDICA (EXCLUSIVO PSIQUIATRIA) */}
          {specialtyConfig.podePrescreverMedicacao && (
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Pill className="w-4 h-4 text-brand-600" />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Prescrição Médica ({soap.medicacoesPrescritas.length})
                  </h4>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() => setMostrarAddMed(!mostrarAddMed)}
                >
                  Adicionar Remédio
                </Button>
              </div>

              {mostrarAddMed && (
                <div className="p-3 bg-brand-50/50 dark:bg-brand-950/20 rounded-xl border border-brand-200 dark:border-brand-800 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Nome (Ex: Escitalopram)"
                      value={novaMed.nome}
                      onChange={(e) => setNovaMed({ ...novaMed, nome: e.target.value })}
                      className="px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Dosagem (Ex: 15mg)"
                      value={novaMed.dosagem}
                      onChange={(e) => setNovaMed({ ...novaMed, dosagem: e.target.value })}
                      className="px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Posologia (Ex: 1x pela manhã)"
                      value={novaMed.posologia}
                      onChange={(e) => setNovaMed({ ...novaMed, posologia: e.target.value })}
                      className="px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={novaMed.controlada}
                        onChange={(e) => setNovaMed({ ...novaMed, controlada: e.target.checked })}
                        className="rounded text-brand-600 focus:ring-brand-500"
                      />
                      <span>Receita de Controle Especial</span>
                    </label>
                    <Button type="button" variant="primary" size="sm" onClick={handleAddMed}>
                      Incluir na Prescrição
                    </Button>
                  </div>
                </div>
              )}

              {soap.medicacoesPrescritas.length > 0 ? (
                <div className="space-y-2">
                  {soap.medicacoesPrescritas.map((med, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {med.nome} {med.dosagem}
                          </span>
                          {med.controlada && (
                            <Badge variant="warning" size="sm">Controle Especial</Badge>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {med.posologia}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveMed(idx)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="Remover medicamento"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">Nenhum medicamento prescrito nesta sessão.</p>
              )}
            </Card>
          )}

          {/* ALERTAS DE RISCO CLÍNICO */}
          {soap.alertasRisco && (
            <div className="p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 dark:text-amber-200">
                <strong>Triagem de Risco:</strong> {soap.alertasRisco}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ABA 3: TRANSCRIÇÃO COMPLETA EDITÁVEL */}
      {activeTab === 'transcricao' && (
        <Card className="bg-slate-50 dark:bg-slate-800/50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                Transcrição Integral do Atendimento
              </h4>
              {duracaoSegundos !== undefined && duracaoSegundos > 0 && (
                <p className="text-[11px] text-slate-400">
                  Duração registrada: {Math.max(1, Math.round(duracaoSegundos / 60))} minuto(s)
                </p>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={copiado ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              onClick={handleCopiarTranscricao}
            >
              {copiado ? 'Copiado' : 'Copiar Texto'}
            </Button>
          </div>
          <textarea
            rows={10}
            value={transcricaoAtual}
            onChange={(e) => setTranscricaoAtual(e.target.value)}
            className="w-full px-3 py-2.5 text-xs font-mono leading-relaxed bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-brand-500 outline-none"
          />
        </Card>
      )}

      {/* BARRA FINAL DE AÇÃO VISÍVEL EM TODAS AS ABAS */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {activeTab === 'resumo' && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setActiveTab('soap')}
            >
              Revisar {labels.titulo}
            </Button>
          )}
        </div>
        <Button
          type="button"
          variant="primary"
          size="lg"
          leftIcon={<CheckCircle2 className="w-5 h-5" />}
          onClick={() => onSave(soap, transcricaoAtual)}
          isLoading={isSaving}
          className="shadow-md shadow-brand-500/20 ml-auto"
        >
          Assinar e Salvar Prontuário
        </Button>
      </div>
    </div>
  );
};
