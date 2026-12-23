import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Building2,
  Heart,
  Camera,
  Activity,
  Check,
  X,
  ArrowLeft,
  DollarSign,
  Layers,
  Save,
  LogOut,
  Sparkles,
  Users,
  BarChart3,
  Settings,
  Plus,
  Search,
  ExternalLink,
  PauseCircle,
  PlayCircle,
  Trash2,
  Edit3,
  Download,
  RefreshCw,
  Calendar,
  FileText,
  Server,
  AlertTriangle,
  Globe,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  useSaasPlan,
  SaasTenantConfig,
  SaasTenantStatus,
  SaasModulesState,
} from '../../context/SaasPlanContext';
import { useAuth } from '../../context/AuthContext';
import { useDatabase } from '../../context/DatabaseContext';
import { SPECIALTY_CONFIGS } from '../../config/specialtyConfig';
import { SpecialtyType } from '../../types';
import { APP_VERSION } from '../../version';
import {
  getSaasAiEndpoint,
  getSaasAiStatus,
  getGeminiApiKey,
  testarConexaoGemini,
  SAAS_AI_ENDPOINT_KEY,
  SAAS_MASTER_GEMINI_KEY,
} from '../../services/geminiService';

interface SaasAdminDashboardProps {
  onBackToClinic: () => void;
}

type AdminTab = 'overview' | 'tenants' | 'plans' | 'metrics' | 'system';

const formatBRL = (value: number) =>
  `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const STATUS_BADGE: Record<SaasTenantStatus, { label: string; variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral' }> = {
  ativo: { label: 'Ativo', variant: 'success' },
  demo: { label: 'Modo Demo', variant: 'info' },
  trial: { label: 'Trial', variant: 'warning' },
  pendente: { label: 'Pendente', variant: 'warning' },
  suspenso: { label: 'Suspenso', variant: 'danger' },
  cancelado: { label: 'Cancelado', variant: 'neutral' },
};

export const SaasAdminDashboard: React.FC<SaasAdminDashboardProps> = ({ onBackToClinic }) => {
  const {
    config,
    modules,
    especialidadeContratada,
    setEspecialidadeContratada,
    toggleModule,
    calculateTotalMonthly,
    adminEmail,
    logoutSaasAdmin,
    updateClinicInfo,
    tenants,
    selectActiveTenant,
    addTenant,
    updateTenant,
    removeTenant,
    toggleTenantModule,
    calculateTenantMonthly,
    catalogPrices,
    updateCatalogPrices,
    resetCatalogPrices,
    auditLogs,
    registrarAuditLog,
    resetSaasAdminData,
  } = useSaasPlan();

  const { login, switchProfessionalSpecialty, updateProfessionalProfile } = useAuth();
  const { allPacientes, allProntuarios, allAgendamentos, allTransacoes, registrosEmocoes, restaurarDadosIniciais } =
    useDatabase();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [nomeClinica, setNomeClinica] = useState(config.nomeClinica);
  const [cnpj, setCnpj] = useState(config.cnpj);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Filtros de assinantes
  const [buscaTenant, setBuscaTenant] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<string>('todos');
  const [filtroSpecialty, setFiltroSpecialty] = useState<string>('todas');

  // Modal de novo assinante ou edição
  const [showTenantModal, setShowTenantModal] = useState(false);
  const [editingTenantId, setEditingTenantId] = useState<string | null>(null);
  const [formNomeClinica, setFormNomeClinica] = useState('');
  const [formResponsavel, setFormResponsavel] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formCnpj, setFormCnpj] = useState('');
  const [formSpecialty, setFormSpecialty] = useState<SpecialtyType>('psicologia');
  const [formStatus, setFormStatus] = useState<SaasTenantStatus>('ativo');
  const [formDuracaoSessao, setFormDuracaoSessao] = useState<number>(50);
  const [formObs, setFormObs] = useState('');
  const [formModulos, setFormModulos] = useState<SaasModulesState>({
    diarioHumor: true,
    scannerFichas: false,
    consultaIa: false,
  });

  // Edição de preços do catálogo
  const [draftPrices, setDraftPrices] = useState(catalogPrices);

  // Motor Gemini IA centralizado do SaaS (conta paga do dono do sistema)
  const [saasAiEndpoint, setSaasAiEndpoint] = useState<string>(() => getSaasAiEndpoint());
  const [saasMasterKey, setSaasMasterKey] = useState<string>(
    () => localStorage.getItem(SAAS_MASTER_GEMINI_KEY) || ''
  );
  const [isTestingAi, setIsTestingAi] = useState(false);
  const [aiTestResult, setAiTestResult] = useState<{ sucesso: boolean; mensagem: string } | null>(null);
  const saasAiStatus = getSaasAiStatus();

  const handleSaveSaasAiConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (saasAiEndpoint.trim()) {
      localStorage.setItem(SAAS_AI_ENDPOINT_KEY, saasAiEndpoint.trim().replace(/\/+$/, ''));
    } else {
      localStorage.removeItem(SAAS_AI_ENDPOINT_KEY);
    }
    if (saasMasterKey.trim()) {
      localStorage.setItem(SAAS_MASTER_GEMINI_KEY, saasMasterKey.trim());
    } else {
      localStorage.removeItem(SAAS_MASTER_GEMINI_KEY);
    }
    setAiTestResult(null);
    registrarAuditLog(
      'Motor Gemini IA atualizado',
      'Plataforma SaaS',
      saasAiEndpoint.trim() ? 'Endpoint Cloud Function configurado' : 'Configuração central atualizada',
      'sistema'
    );
    notify('Configuração da IA do SaaS salva');
  };

  const handleTestSaasAi = async () => {
    setIsTestingAi(true);
    setAiTestResult(null);
    const keyToTest = saasMasterKey.trim() || getGeminiApiKey() || '';
    if (saasAiEndpoint.trim()) {
      try {
        const resp = await fetch(`${saasAiEndpoint.trim().replace(/\/+$/, '')}/gerarResumoConsulta`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transcricaoPrevia: 'Teste de conectividade do motor central NexAi.',
            pacienteNome: 'Teste Sistema',
            specialty: 'psiquiatria',
            modalidade: 'presencial',
          }),
        });
        if (resp.ok) {
          setAiTestResult({
            sucesso: true,
            mensagem: 'Cloud Function do SaaS respondeu corretamente com Gemini.',
          });
          setIsTestingAi(false);
          return;
        }
      } catch {
        // segue para teste da chave se informada
      }
    }
    if (keyToTest) {
      const res = await testarConexaoGemini(keyToTest);
      setAiTestResult(res);
    } else {
      setAiTestResult({
        sucesso: false,
        mensagem: 'Informe a URL da Cloud Function publicada ou uma chave Gemini da plataforma.',
      });
    }
    setIsTestingAi(false);
  };

  const notify = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  // Sincronizar campos rápidos quando troca o tenant selecionado
  const handleSelectTenantQuick = (t: SaasTenantConfig) => {
    selectActiveTenant(t.id);
    setNomeClinica(t.nomeClinica);
    setCnpj(t.cnpj);
    notify(`Contexto alternado para ${t.nomeClinica}`);
  };

  const handleSaveClinicInfo = (e: React.FormEvent) => {
    e.preventDefault();
    updateClinicInfo(nomeClinica, cnpj);
    notify('Dados cadastrais atualizados');
  };

  const handleEnterTenantClinic = (tenant: SaasTenantConfig) => {
    selectActiveTenant(tenant.id);
    if (
      tenant.profissionalId === 'usr_medico_1' ||
      tenant.profissionalId === 'usr_psico_1' ||
      tenant.profissionalId === 'usr_terap_1'
    ) {
      login(tenant.especialidadeContratada);
      switchProfessionalSpecialty(tenant.especialidadeContratada);
    } else {
      login(tenant.especialidadeContratada);
      updateProfessionalProfile({
        specialty: tenant.especialidadeContratada,
        nome: tenant.responsavelNome || tenant.nomeClinica,
        email: tenant.responsavelEmail || 'contato@nexai.com',
        nomeConsultorio: tenant.nomeClinica,
        duracaoSessaoMinutos: tenant.duracaoPadraoSessaoMinutos || 50,
      });
    }
    onBackToClinic();
  };

  const openCreateTenantModal = () => {
    setEditingTenantId(null);
    setFormNomeClinica('');
    setFormResponsavel('');
    setFormEmail('');
    setFormCnpj('');
    setFormSpecialty('psicologia');
    setFormStatus('ativo');
    setFormDuracaoSessao(50);
    setFormObs('');
    setFormModulos({ diarioHumor: true, scannerFichas: false, consultaIa: false });
    setShowTenantModal(true);
  };

  const openEditTenantModal = (tenant: SaasTenantConfig) => {
    setEditingTenantId(tenant.id);
    setFormNomeClinica(tenant.nomeClinica);
    setFormResponsavel(tenant.responsavelNome || '');
    setFormEmail(tenant.responsavelEmail || '');
    setFormCnpj(tenant.cnpj);
    setFormSpecialty(tenant.especialidadeContratada);
    setFormStatus(tenant.statusAssinatura);
    setFormDuracaoSessao(tenant.duracaoPadraoSessaoMinutos || 50);
    setFormObs(tenant.observacoes || '');
    setFormModulos({ ...tenant.modulos });
    setShowTenantModal(true);
  };

  const handleSubmitTenantModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNomeClinica.trim()) return;

    if (editingTenantId) {
      updateTenant(editingTenantId, {
        nomeClinica: formNomeClinica.trim(),
        responsavelNome: formResponsavel.trim() || 'Profissional Responsável',
        responsavelEmail: formEmail.trim() || 'contato@clinica.com.br',
        cnpj: formCnpj.trim() || '00.000.000/0001-00',
        especialidadeContratada: formSpecialty,
        statusAssinatura: formStatus,
        duracaoPadraoSessaoMinutos: formDuracaoSessao,
        observacoes: formObs.trim(),
        modulos: formModulos,
      });
      notify('Assinante atualizado com sucesso');
    } else {
      addTenant({
        nomeClinica: formNomeClinica.trim(),
        responsavelNome: formResponsavel.trim() || 'Profissional Responsável',
        responsavelEmail: formEmail.trim() || 'contato@clinica.com.br',
        cnpj: formCnpj.trim() || '00.000.000/0001-00',
        especialidadeContratada: formSpecialty,
        statusAssinatura: formStatus,
        duracaoPadraoSessaoMinutos: formDuracaoSessao,
        observacoes: formObs.trim(),
        modulos: formModulos,
      });
      notify('Novo assinante adicionado');
    }
    setShowTenantModal(false);
  };

  const handleSaveCatalogPrices = (e: React.FormEvent) => {
    e.preventDefault();
    updateCatalogPrices(draftPrices);
    notify('Tabela de preços salva e aplicada aos assinantes');
  };

  const handleResetCatalogPrices = () => {
    resetCatalogPrices();
    setDraftPrices({
      planos: {
        terapia: SPECIALTY_CONFIGS.terapia.precoMensal,
        psicologia: SPECIALTY_CONFIGS.psicologia.precoMensal,
        psiquiatria: SPECIALTY_CONFIGS.psiquiatria.precoMensal,
      },
      modulos: {
        diarioHumor: 49,
        scannerFichas: 89,
        consultaIa: 149,
      },
    });
    notify('Preços padrão restaurados');
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: APP_VERSION,
      catalogPrices,
      tenants,
      clinicalSummary: {
        totalPacientes: allPacientes.length,
        totalProntuarios: allProntuarios.length,
        totalAgendamentos: allAgendamentos.length,
        totalRegistrosDiario: registrosEmocoes.length,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nexai-saas-backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    registrarAuditLog('Backup exportado', 'Console Master', 'Download do snapshot administrativo', 'sistema');
    notify('Arquivo de backup exportado');
  };

  // KPIs globais calculados dinamicamente
  const globalStats = useMemo(() => {
    const ativos = tenants.filter((t) => t.statusAssinatura === 'ativo');
    const demos = tenants.filter((t) => t.modoDemo || t.statusAssinatura === 'demo');
    const emTrial = tenants.filter((t) => t.statusAssinatura === 'trial');
    const suspensos = tenants.filter((t) => t.statusAssinatura === 'suspenso' || t.statusAssinatura === 'cancelado');

    const mrrConfirmado = ativos.reduce((acc, t) => acc + calculateTenantMonthly(t), 0);
    const mrrSimuladoDemo = demos.reduce((acc, t) => acc + calculateTenantMonthly(t), 0);
    const mrrPotencialTrial = emTrial.reduce((acc, t) => acc + calculateTenantMonthly(t), 0);
    const ticketMedio = ativos.length > 0 ? mrrConfirmado / ativos.length : 0;

    const porEspecialidade = (['psiquiatria', 'psicologia', 'terapia'] as SpecialtyType[]).map((esp) => {
      const lista = tenants.filter((t) => t.especialidadeContratada === esp && t.statusAssinatura !== 'cancelado');
      const receita = lista
        .filter((t) => t.statusAssinatura === 'ativo')
        .reduce((acc, t) => acc + calculateTenantMonthly(t), 0);
      return {
        esp,
        titulo: SPECIALTY_CONFIGS[esp].nomePlano,
        qtd: lista.length,
        receita,
      };
    });

    const adocaoModulos = {
      diarioHumor: tenants.filter((t) => t.modulos.diarioHumor).length,
      scannerFichas: tenants.filter((t) => t.modulos.scannerFichas).length,
      consultaIa: tenants.filter((t) => t.modulos.consultaIa).length,
    };

    const pacientesPorTipo = {
      kids: allPacientes.filter((p) => p.configuracaoDiario?.modoInterfaceDefault === 'kids').length,
      teen: allPacientes.filter((p) => p.configuracaoDiario?.modoInterfaceDefault === 'teen').length,
      adulto: allPacientes.filter((p) => p.configuracaoDiario?.modoInterfaceDefault === 'adulto').length,
    };

    const diarioCriticos = registrosEmocoes.filter(
      (r) =>
        r.nivelHumor <= 2 ||
        (r.nivelAnsiedade ?? 0) >= 8 ||
        r.nivelEstresse === 'critico' ||
        r.nivelEstresse === 'elevado'
    ).length;

    const faturamentoClinicoRede = allTransacoes
      .filter((tr) => tr.tipo === 'receita' && tr.status === 'pago')
      .reduce((acc, tr) => acc + tr.valor, 0);

    return {
      totalTenants: tenants.length,
      ativosCount: ativos.length,
      demosCount: demos.length,
      trialCount: emTrial.length,
      suspensosCount: suspensos.length,
      mrrConfirmado,
      mrrSimuladoDemo,
      mrrPotencialTrial,
      ticketMedio,
      porEspecialidade,
      adocaoModulos,
      pacientesPorTipo,
      diarioCriticos,
      faturamentoClinicoRede,
    };
  }, [tenants, catalogPrices, allPacientes, allTransacoes, registrosEmocoes]);

  const filteredTenants = useMemo(() => {
    const q = buscaTenant.trim().toLowerCase();
    return tenants.filter((t) => {
      const matchQuery =
        !q ||
        t.nomeClinica.toLowerCase().includes(q) ||
        (t.responsavelNome || '').toLowerCase().includes(q) ||
        (t.responsavelEmail || '').toLowerCase().includes(q) ||
        t.cnpj.toLowerCase().includes(q);
      const matchStatus = filtroStatus === 'todos' || t.statusAssinatura === filtroStatus;
      const matchEsp = filtroSpecialty === 'todas' || t.especialidadeContratada === filtroSpecialty;
      return matchQuery && matchStatus && matchEsp;
    });
  }, [tenants, buscaTenant, filtroStatus, filtroSpecialty]);

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: string | number }> = [
    { id: 'overview', label: 'Visão Geral', icon: <Layers className="w-4 h-4" /> },
    { id: 'tenants', label: 'Assinantes', icon: <Building2 className="w-4 h-4" />, badge: tenants.length },
    { id: 'plans', label: 'Planos', icon: <DollarSign className="w-4 h-4" /> },
    { id: 'metrics', label: 'Métricas', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'system', label: 'Sistema', icon: <Settings className="w-4 h-4" /> },
  ];

  const renderSpecialtyMetrics = () => {
    const clinicas = [
      { id: 'usr_medico_1', nome: 'Dr. Roberto Silveira', area: 'Psiquiatria Médica' },
      { id: 'usr_psico_1', nome: 'Dra. Camila Nogueira', area: 'Psicologia Clínica' },
      { id: 'usr_terap_1', nome: 'Rafael Mendes Costa', area: 'Terapia Comportamental' },
    ];
    return clinicas.map((c) => {
      const pacs = allPacientes.filter((p) => p.criadoPor === c.id);
      const pronts = allProntuarios.filter((p) => p.profissionalId === c.id);
      const agends = allAgendamentos.filter((a) => a.profissionalId === c.id);
      const pacIds = new Set(pacs.map((p) => p.id));
      const diarios = registrosEmocoes.filter((e) => pacIds.has(e.pacienteId));

      return (
        <div
          key={c.id}
          className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <p className="text-sm font-semibold text-white">{c.nome}</p>
            <p className="text-xs text-slate-400">{c.area}</p>
          </div>
          <div className="grid grid-cols-4 gap-3 text-center">
            <div className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
              <p className="text-sm font-bold text-white">{pacs.length}</p>
              <p className="text-[10px] text-slate-400">Pacientes</p>
            </div>
            <div className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
              <p className="text-sm font-bold text-cyan-400">{diarios.length}</p>
              <p className="text-[10px] text-slate-400">Diários</p>
            </div>
            <div className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
              <p className="text-sm font-bold text-emerald-400">{pronts.length}</p>
              <p className="text-[10px] text-slate-400">Sessões</p>
            </div>
            <div className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
              <p className="text-sm font-bold text-violet-400">{agends.length}</p>
              <p className="text-[10px] text-slate-400">Agenda</p>
            </div>
          </div>
        </div>
      );
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-20">
      {/* Header Master */}
      <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-white tracking-tight">NexAi SaaS Admin</h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  <Globe className="w-3 h-3" />
                  /admin
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  v{APP_VERSION}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Conectado como <span className="text-slate-200 font-medium">{adminEmail}</span> • Gestão SaaS Multi-Consultório
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {feedbackMsg && (
              <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-lg">
                <Check className="w-3.5 h-3.5" />
                {feedbackMsg}
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={onBackToClinic}
              className="border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Ir ao Consultório
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={logoutSaasAdmin}
              className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
            >
              <LogOut className="w-4 h-4 mr-1.5" />
              Sair
            </Button>
          </div>
        </div>

        {/* Barra de Navegação em Abas */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-800/80">
          <nav className="flex items-center gap-1 overflow-x-auto py-2 no-scrollbar">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`px-1.5 py-0.5 text-[10px] rounded-full ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {feedbackMsg && (
          <div className="md:hidden flex items-center gap-2 text-xs font-medium text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 rounded-xl">
            <Check className="w-4 h-4" />
            {feedbackMsg}
          </div>
        )}

        {/* KPIs Executivos Globais */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-950/90 to-slate-900 border border-indigo-500/30">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-indigo-300">Receita Recorrente</span>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-bold text-white">{formatBRL(globalStats.mrrConfirmado)}</p>
            <p className="text-[11px] text-slate-400 mt-1">
              Base Demo: {formatBRL(globalStats.mrrSimuladoDemo)} simulados
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-400">Consultórios</span>
              <Building2 className="w-4 h-4 text-cyan-400" />
            </div>
            <p className="text-2xl font-bold text-white">{globalStats.totalTenants} contas</p>
            <p className="text-[11px] text-slate-400 mt-1">
              {globalStats.demosCount} em modo demo • {globalStats.ativosCount} pagantes
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-400">Pacientes Atendidos</span>
              <Users className="w-4 h-4 text-violet-400" />
            </div>
            <p className="text-2xl font-bold text-white">{allPacientes.length}</p>
            <p className="text-[11px] text-slate-400 mt-1">
              {globalStats.pacientesPorTipo.kids} Kids • {globalStats.pacientesPorTipo.teen} Teen •{' '}
              {globalStats.pacientesPorTipo.adulto} Adultos
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-400">Registros Diário</span>
              <Heart className="w-4 h-4 text-pink-400" />
            </div>
            <p className="text-2xl font-bold text-white">{registrosEmocoes.length}</p>
            <p className="text-[11px] text-slate-400 mt-1">
              {globalStats.diarioCriticos} alertas críticos acompanhados
            </p>
          </div>
        </div>

        {/* ABA 1: VISÃO GERAL */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Consultório Selecionado para Simulação & Atalho */}
            <Card className="p-6 bg-gradient-to-r from-indigo-900/50 via-slate-900 to-cyan-900/40 border-indigo-500/30 text-white">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                      Consultório em Foco
                    </span>
                    <Badge variant={STATUS_BADGE[config.statusAssinatura].variant}>
                      {STATUS_BADGE[config.statusAssinatura].label}
                    </Badge>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-white">{config.nomeClinica}</h2>
                  <p className="text-xs text-slate-300">
                    Responsável: {config.responsavelNome || 'Conta Principal'} • Plano{' '}
                    {SPECIALTY_CONFIGS[especialidadeContratada].nomePlano} • CNPJ {config.cnpj}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="bg-slate-950/70 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/10">
                    <p className="text-[11px] text-indigo-300 font-medium">Assinatura Mensal</p>
                    <p className="text-2xl font-bold text-emerald-400">{formatBRL(calculateTotalMonthly())}</p>
                  </div>
                  <Button
                    onClick={() => handleEnterTenantClinic(config)}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white"
                  >
                    <ExternalLink className="w-4 h-4 mr-1.5" />
                    Abrir Consultório
                  </Button>
                </div>
              </div>
            </Card>

            {/* Profissionais de Teste em Modo Demo no SaaS */}
            <Card className="p-6 bg-slate-900 border-slate-800 text-slate-100">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-cyan-400" />
                    Profissionais de Teste em Modo Demo
                  </h3>
                  <p className="text-xs text-slate-400">
                    Os 3 consultórios modelo com 45 pacientes, diários completos e histórico clínico integrado ao SaaS
                  </p>
                </div>
                <Badge variant="info">Modo Demo</Badge>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {tenants
                  .filter((t) => t.modoDemo || t.statusAssinatura === 'demo')
                  .map((demo) => {
                    const spec = SPECIALTY_CONFIGS[demo.especialidadeContratada];
                    const pacCount = allPacientes.filter((p) => p.criadoPor === demo.profissionalId).length;
                    return (
                      <div
                        key={demo.id}
                        className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                              {spec.nomePlano}
                            </span>
                            <Badge variant="info">Demo</Badge>
                          </div>
                          <h4 className="text-sm font-bold text-white">{demo.responsavelNome}</h4>
                          <p className="text-xs text-slate-400">{demo.nomeClinica}</p>
                          <p className="text-[11px] text-slate-500">
                            {pacCount} pacientes ativos • {formatBRL(calculateTenantMonthly(demo))} mensais
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleSelectTenantQuick(demo)}
                            className="border-slate-700 text-slate-300 hover:bg-slate-800 text-xs"
                          >
                            Selecionar
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleEnterTenantClinic(demo)}
                            className="bg-indigo-600 hover:bg-indigo-500 text-xs"
                          >
                            <ExternalLink className="w-3.5 h-3.5 mr-1" />
                            Entrar no Demo
                          </Button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Cadastro do Consultório Selecionado + Plano */}
              <div className="lg:col-span-1 space-y-6">
                <Card className="p-6 bg-slate-900 border-slate-800 text-slate-100">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-cyan-400" />
                      <h3 className="font-semibold text-base text-white">Dados da Clínica</h3>
                    </div>
                    <select
                      aria-label="Selecionar clínica em foco"
                      value={config.id}
                      onChange={(e) => {
                        const chosen = tenants.find((t) => t.id === e.target.value);
                        if (chosen) handleSelectTenantQuick(chosen);
                      }}
                      className="text-xs bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-slate-200 max-w-[160px]"
                    >
                      {tenants.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.nomeClinica}
                        </option>
                      ))}
                    </select>
                  </div>

                  <form onSubmit={handleSaveClinicInfo} className="space-y-3.5">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Nome Fantasia</label>
                      <input
                        type="text"
                        value={nomeClinica}
                        onChange={(e) => setNomeClinica(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:border-cyan-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">CNPJ</label>
                      <input
                        type="text"
                        value={cnpj}
                        onChange={(e) => setCnpj(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:border-cyan-500 outline-none"
                      />
                    </div>

                    <Button type="submit" size="sm" className="w-full bg-indigo-600 hover:bg-indigo-500">
                      <Save className="w-4 h-4 mr-1.5" />
                      Salvar Alterações
                    </Button>
                  </form>
                </Card>

                {/* Receita por Especialidade */}
                <Card className="p-6 bg-slate-900 border-slate-800 text-slate-100">
                  <h3 className="font-semibold text-base text-white mb-4 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    Receita por Especialidade
                  </h3>
                  <div className="space-y-3">
                    {globalStats.porEspecialidade.map((item) => {
                      const pct =
                        globalStats.mrrConfirmado > 0
                          ? Math.round((item.receita / globalStats.mrrConfirmado) * 100)
                          : 0;
                      return (
                        <div key={item.esp} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-300 font-medium">
                              {item.titulo} ({item.qtd})
                            </span>
                            <span className="text-emerald-400 font-semibold">{formatBRL(item.receita)}</span>
                          </div>
                          <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full transition-all"
                              style={{ width: `${Math.max(pct, item.receita > 0 ? 8 : 0)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </div>

              {/* Controle Rápido do Plano + Módulos do Consultório em Foco */}
              <div className="lg:col-span-2 space-y-6">
                <Card className="p-6 bg-slate-900 border-slate-800 text-slate-100">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-base text-white flex items-center gap-2">
                      <Layers className="w-5 h-5 text-indigo-400" />
                      Plano da Clínica Selecionada
                    </h3>
                    <span className="text-xs text-slate-400">
                      Atualize o perfil para testar imediatamente no consultório
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
                    {(['terapia', 'psicologia', 'psiquiatria'] as SpecialtyType[]).map((espKey) => {
                      const cfg = SPECIALTY_CONFIGS[espKey];
                      const isSelected = especialidadeContratada === espKey;
                      const precoAtual = catalogPrices.planos[espKey] ?? cfg.precoMensal;
                      return (
                        <button
                          key={espKey}
                          type="button"
                          onClick={() => {
                            setEspecialidadeContratada(espKey);
                            switchProfessionalSpecialty(espKey);
                            notify(`Plano alterado para ${cfg.nomePlano}`);
                          }}
                          className={`text-left p-4 rounded-xl border transition-all ${
                            isSelected
                              ? 'bg-indigo-500/15 border-indigo-500 ring-1 ring-indigo-500/40'
                              : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                              {cfg.nomeArea}
                            </span>
                            {isSelected && <Badge variant="success">Atual</Badge>}
                          </div>
                          <p className="text-sm font-bold text-white">{cfg.nomePlano}</p>
                          <p className="text-xs font-semibold text-emerald-400 mt-1">
                            {formatBRL(precoAtual)} mensal
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                    Módulos Adicionais
                  </h4>

                  <div className="space-y-3">
                    {/* Diário */}
                    <div
                      className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        modules.diarioHumor
                          ? 'bg-slate-900 border-emerald-500/40'
                          : 'bg-slate-950/60 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-pink-500/20 text-pink-400">
                          <Heart className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white">Diário Emocional</span>
                            <Badge variant={modules.diarioHumor ? 'success' : 'neutral'}>
                              {modules.diarioHumor ? 'Ativo' : 'Desativado'}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-400">
                            {formatBRL(catalogPrices.modulos.diarioHumor)} mensais • {globalStats.adocaoModulos.diarioHumor} de{' '}
                            {tenants.length} consultórios usam
                          </p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant={modules.diarioHumor ? 'outline' : 'primary'}
                        onClick={() => toggleModule('diarioHumor')}
                        className={
                          modules.diarioHumor
                            ? 'border-red-500/40 text-red-400 hover:bg-red-500/10'
                            : 'bg-emerald-600 hover:bg-emerald-500'
                        }
                      >
                        {modules.diarioHumor ? 'Desativar' : 'Ativar Módulo'}
                      </Button>
                    </div>

                    {/* Scanner */}
                    <div
                      className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        modules.scannerFichas
                          ? 'bg-slate-900 border-emerald-500/40'
                          : 'bg-slate-950/60 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-400">
                          <Camera className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white">Scanner Inteligente</span>
                            <Badge variant={modules.scannerFichas ? 'success' : 'neutral'}>
                              {modules.scannerFichas ? 'Ativo' : 'Desativado'}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-400">
                            {formatBRL(catalogPrices.modulos.scannerFichas)} mensais • {globalStats.adocaoModulos.scannerFichas} de{' '}
                            {tenants.length} consultórios usam
                          </p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant={modules.scannerFichas ? 'outline' : 'primary'}
                        onClick={() => toggleModule('scannerFichas')}
                        className={
                          modules.scannerFichas
                            ? 'border-red-500/40 text-red-400 hover:bg-red-500/10'
                            : 'bg-emerald-600 hover:bg-emerald-500'
                        }
                      >
                        {modules.scannerFichas ? 'Desativar' : 'Ativar Módulo'}
                      </Button>
                    </div>

                    {/* Consulta IA */}
                    <div
                      className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        modules.consultaIa
                          ? 'bg-slate-900 border-emerald-500/40'
                          : 'bg-slate-950/60 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-violet-500/20 text-violet-400">
                          <Activity className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white">Consulta IA SOAP</span>
                            <Badge variant={modules.consultaIa ? 'success' : 'neutral'}>
                              {modules.consultaIa ? 'Ativo' : 'Desativado'}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-400">
                            {formatBRL(catalogPrices.modulos.consultaIa)} mensais • {globalStats.adocaoModulos.consultaIa} de{' '}
                            {tenants.length} consultórios usam
                          </p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant={modules.consultaIa ? 'outline' : 'primary'}
                        onClick={() => toggleModule('consultaIa')}
                        className={
                          modules.consultaIa
                            ? 'border-red-500/40 text-red-400 hover:bg-red-500/10'
                            : 'bg-emerald-600 hover:bg-emerald-500'
                        }
                      >
                        {modules.consultaIa ? 'Desativar' : 'Ativar Módulo'}
                      </Button>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </div>
        )}

        {/* ABA 2: ASSINANTES */}
        {activeTab === 'tenants' && (
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                <div className="relative flex-1 min-w-[220px] max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Buscar clínica, responsável, CNPJ..."
                    value={buscaTenant}
                    onChange={(e) => setBuscaTenant(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:border-indigo-500 outline-none"
                  />
                </div>
                <select
                  aria-label="Filtrar por status"
                  value={filtroStatus}
                  onChange={(e) => setFiltroStatus(e.target.value)}
                  className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200"
                >
                  <option value="todos">Todos Status</option>
                  <option value="demo">Modo Demo</option>
                  <option value="ativo">Ativo</option>
                  <option value="trial">Trial</option>
                  <option value="suspenso">Suspenso</option>
                  <option value="cancelado">Cancelado</option>
                </select>
                <select
                  aria-label="Filtrar por especialidade"
                  value={filtroSpecialty}
                  onChange={(e) => setFiltroSpecialty(e.target.value)}
                  className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200"
                >
                  <option value="todas">Todas Áreas</option>
                  <option value="psiquiatria">Psiquiatria Médica</option>
                  <option value="psicologia">Psicologia Clínica</option>
                  <option value="terapia">Terapia Comportamental</option>
                </select>
              </div>

              <Button onClick={openCreateTenantModal} className="bg-indigo-600 hover:bg-indigo-500">
                <Plus className="w-4 h-4 mr-1.5" />
                Novo Assinante
              </Button>
            </div>

            <div className="space-y-3">
              {filteredTenants.length === 0 ? (
                <Card className="p-10 text-center bg-slate-900 border-slate-800">
                  <p className="text-sm text-slate-400">Nenhum assinante encontrado com os filtros aplicados.</p>
                </Card>
              ) : (
                filteredTenants.map((tenant) => {
                  const mensalidade = calculateTenantMonthly(tenant);
                  const isCurrent = tenant.id === config.id;
                  const statusCfg = STATUS_BADGE[tenant.statusAssinatura] || STATUS_BADGE.ativo;

                  return (
                    <Card
                      key={tenant.id}
                      className={`p-5 bg-slate-900 border transition-all ${
                        isCurrent ? 'border-indigo-500/60 ring-1 ring-indigo-500/20' : 'border-slate-800'
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-white">{tenant.nomeClinica}</h3>
                            <Badge variant={statusCfg.variant}>{statusCfg.label}</Badge>
                            {isCurrent && (
                              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                Em Foco
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400">
                            {tenant.responsavelNome || 'Responsável'} • {tenant.responsavelEmail || 'sem e-mail'} • CNPJ{' '}
                            {tenant.cnpj}
                          </p>
                          {tenant.observacoes && (
                            <p className="text-xs text-slate-500 italic">{tenant.observacoes}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          {/* Seletor de Plano */}
                          <select
                            aria-label={`Plano de ${tenant.nomeClinica}`}
                            value={tenant.especialidadeContratada}
                            onChange={(e) =>
                              updateTenant(tenant.id, {
                                especialidadeContratada: e.target.value as SpecialtyType,
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200"
                          >
                            <option value="terapia">Terapia Comportamental</option>
                            <option value="psicologia">Psicologia Clínica</option>
                            <option value="psiquiatria">Psiquiatria Médica</option>
                          </select>

                          {/* Toggles Rápidos de Módulos */}
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleTenantModule(tenant.id, 'diarioHumor')}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                                tenant.modulos.diarioHumor
                                  ? 'bg-pink-500/20 border-pink-500/40 text-pink-300'
                                  : 'bg-slate-950 border-slate-800 text-slate-500'
                              }`}
                            >
                              Diário
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleTenantModule(tenant.id, 'scannerFichas')}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                                tenant.modulos.scannerFichas
                                  ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                                  : 'bg-slate-950 border-slate-800 text-slate-500'
                              }`}
                            >
                              Scanner
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleTenantModule(tenant.id, 'consultaIa')}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                                tenant.modulos.consultaIa
                                  ? 'bg-violet-500/20 border-violet-500/40 text-violet-300'
                                  : 'bg-slate-950 border-slate-800 text-slate-500'
                              }`}
                            >
                              IA SOAP
                            </button>
                          </div>

                          {/* Valor */}
                          <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-right min-w-[110px]">
                            <p className="text-xs font-bold text-emerald-400">{formatBRL(mensalidade)}</p>
                            <p className="text-[10px] text-slate-500">mensais</p>
                          </div>

                          {/* Ações */}
                          <div className="flex items-center gap-1.5">
                            <Button
                              size="sm"
                              onClick={() => handleEnterTenantClinic(tenant)}
                              className="bg-indigo-600 hover:bg-indigo-500 text-xs"
                            >
                              <ExternalLink className="w-3.5 h-3.5 mr-1" />
                              Acessar
                            </Button>
                            <button
                              type="button"
                              title="Editar assinante"
                              onClick={() => openEditTenantModal(tenant)}
                              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title={tenant.statusAssinatura === 'suspenso' ? 'Reativar' : 'Suspender'}
                              onClick={() =>
                                updateTenant(tenant.id, {
                                  statusAssinatura: tenant.statusAssinatura === 'suspenso' ? 'ativo' : 'suspenso',
                                })
                              }
                              className={`p-2 rounded-lg ${
                                tenant.statusAssinatura === 'suspenso'
                                  ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                                  : 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                              }`}
                            >
                              {tenant.statusAssinatura === 'suspenso' ? (
                                <PlayCircle className="w-4 h-4" />
                              ) : (
                                <PauseCircle className="w-4 h-4" />
                              )}
                            </button>
                            {!tenant.modoDemo && tenants.length > 1 && (
                              <button
                                type="button"
                                title="Excluir assinante"
                                onClick={() => {
                                  removeTenant(tenant.id);
                                  notify(`Assinante ${tenant.nomeClinica} removido`);
                                }}
                                className="p-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ABA 3: PLANOS E MÓDULOS */}
        {activeTab === 'plans' && (
          <form onSubmit={handleSaveCatalogPrices} className="space-y-6">
            <Card className="p-6 bg-slate-900 border-slate-800">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-lg font-bold text-white">Tabela Oficial de Planos</h2>
                  <p className="text-xs text-slate-400">
                    Ajuste os valores mensais aplicados aos consultórios novos e existentes
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleResetCatalogPrices}
                    className="border-slate-700 text-slate-300 hover:bg-slate-800"
                  >
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                    Restaurar Padrão
                  </Button>
                  <Button type="submit" size="sm" className="bg-emerald-600 hover:bg-emerald-500">
                    <Save className="w-3.5 h-3.5 mr-1.5" />
                    Salvar Tabela
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                {(['terapia', 'psicologia', 'psiquiatria'] as SpecialtyType[]).map((espKey) => {
                  const cfg = SPECIALTY_CONFIGS[espKey];
                  const count = tenants.filter((t) => t.especialidadeContratada === espKey).length;
                  return (
                    <div key={espKey} className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                          {cfg.nomeArea}
                        </span>
                        <Badge variant="neutral">{count} clínicas</Badge>
                      </div>
                      <h3 className="text-base font-bold text-white">{cfg.nomePlano}</h3>
                      <p className="text-xs text-slate-400 min-h-[34px]">{cfg.subtituloLogo}</p>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Valor Mensal (R$)</label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={draftPrices.planos[espKey]}
                          onChange={(e) =>
                            setDraftPrices((prev) => ({
                              ...prev,
                              planos: { ...prev.planos, [espKey]: Number(e.target.value) || 0 },
                            }))
                          }
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm font-bold text-emerald-400 outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">
                Valores dos Módulos Adicionais
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center gap-2 text-pink-400">
                    <Heart className="w-4 h-4" />
                    <span className="text-sm font-bold text-white">Diário Emocional</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Portal web mobile com acompanhamento diário Kids, Teen e Adulto.
                  </p>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={draftPrices.modulos.diarioHumor}
                    onChange={(e) =>
                      setDraftPrices((prev) => ({
                        ...prev,
                        modulos: { ...prev.modulos, diarioHumor: Number(e.target.value) || 0 },
                      }))
                    }
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm font-bold text-white outline-none focus:border-pink-500"
                  />
                </div>

                <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center gap-2 text-cyan-400">
                    <Camera className="w-4 h-4" />
                    <span className="text-sm font-bold text-white">Scanner Inteligente</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Leitura óptica OCR para digitalizar fichas, laudos e receitas físicas.
                  </p>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={draftPrices.modulos.scannerFichas}
                    onChange={(e) =>
                      setDraftPrices((prev) => ({
                        ...prev,
                        modulos: { ...prev.modulos, scannerFichas: Number(e.target.value) || 0 },
                      }))
                    }
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm font-bold text-white outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center gap-2 text-violet-400">
                    <Activity className="w-4 h-4" />
                    <span className="text-sm font-bold text-white">Consulta IA SOAP</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Transcrição assistida e estruturação automática do prontuário clínico.
                  </p>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={draftPrices.modulos.consultaIa}
                    onChange={(e) =>
                      setDraftPrices((prev) => ({
                        ...prev,
                        modulos: { ...prev.modulos, consultaIa: Number(e.target.value) || 0 },
                      }))
                    }
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm font-bold text-white outline-none focus:border-violet-500"
                  />
                </div>
              </div>
            </Card>
          </form>
        )}

        {/* ABA 4: MÉTRICAS CLÍNICAS GLOBAIS */}
        {activeTab === 'metrics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="p-5 bg-slate-900 border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-slate-400">Atendimentos Registrados</span>
                  <FileText className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="text-2xl font-bold text-white">{allProntuarios.length}</p>
                <p className="text-[11px] text-slate-500 mt-1">Prontuários salvos na rede</p>
              </Card>

              <Card className="p-5 bg-slate-900 border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-slate-400">Agendamentos Totais</span>
                  <Calendar className="w-4 h-4 text-cyan-400" />
                </div>
                <p className="text-2xl font-bold text-white">{allAgendamentos.length}</p>
                <p className="text-[11px] text-slate-500 mt-1">Histórico e projeção até 2027</p>
              </Card>

              <Card className="p-5 bg-slate-900 border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-slate-400">Volume Financeiro Clínico</span>
                  <DollarSign className="w-4 h-4 text-amber-400" />
                </div>
                <p className="text-2xl font-bold text-white">{formatBRL(globalStats.faturamentoClinicoRede)}</p>
                <p className="text-[11px] text-slate-500 mt-1">Consultas pagas pelos pacientes</p>
              </Card>
            </div>

            <Card className="p-6 bg-slate-900 border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">Desempenho por Consultório Modelo</h3>
                  <p className="text-xs text-slate-400">
                    Contagem em tempo real dos dados sincronizados nas 3 especialidades
                  </p>
                </div>
                <Badge variant="success">Sincronizado</Badge>
              </div>
              <div className="space-y-3">{renderSpecialtyMetrics()}</div>
            </Card>
          </div>
        )}

        {/* ABA 5: SISTEMA E AUDITORIA */}
        {activeTab === 'system' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-6">
              <Card className="p-6 bg-slate-900 border-slate-800 space-y-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Server className="w-4 h-4 text-emerald-400" />
                  Serviços em Nuvem
                </h3>
                <div className="space-y-2.5 text-xs">
                  {[
                    { nome: 'Cloud Firestore', estado: 'Online' },
                    { nome: 'Firebase Hosting', estado: 'Publicado' },
                    { nome: 'Motor Gemini IA', estado: 'Integrado' },
                    { nome: 'Versão Ativa', estado: `v${APP_VERSION}` },
                  ].map((svc) => (
                    <div
                      key={svc.nome}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800"
                    >
                      <span className="text-slate-300">{svc.nome}</span>
                      <Badge variant="success">{svc.estado}</Badge>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-6 bg-slate-900 border-slate-800 space-y-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  Ferramentas Master
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleExportBackup}
                  className="w-full justify-start border-slate-700 text-slate-200 hover:bg-slate-800"
                >
                  <Download className="w-4 h-4 mr-2 text-cyan-400" />
                  Exportar Backup JSON
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    restaurarDadosIniciais();
                    notify('Base clínica de demonstração recarregada');
                  }}
                  className="w-full justify-start border-slate-700 text-slate-200 hover:bg-slate-800"
                >
                  <RefreshCw className="w-4 h-4 mr-2 text-indigo-400" />
                  Recarregar Pacientes Demo
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    resetSaasAdminData();
                    notify('Console SaaS restaurado para os valores padrão');
                  }}
                  className="w-full justify-start border-red-500/30 text-red-300 hover:bg-red-500/10"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Restaurar Assinantes Padrão
                </Button>
              </Card>
            </div>

            <div className="lg:col-span-2 space-y-6">
              <Card className="p-6 bg-slate-900 border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                    <div>
                      <h3 className="text-base font-bold text-white">Motor Gemini IA do SaaS</h3>
                      <p className="text-xs text-slate-400">
                        Conta central paga usada automaticamente por todos os profissionais
                      </p>
                    </div>
                  </div>
                  <Badge variant={saasAiStatus.ativo ? 'success' : 'warning'} dot>
                    {saasAiStatus.label}
                  </Badge>
                </div>

                <form onSubmit={handleSaveSaasAiConfig} className="space-y-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      URL da Cloud Function (Produção)
                    </label>
                    <input
                      type="url"
                      value={saasAiEndpoint}
                      onChange={(e) => setSaasAiEndpoint(e.target.value)}
                      placeholder="https://us-central1-nexai-psico.cloudfunctions.net"
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs font-mono text-white outline-none focus:border-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Chave API Gemini do SaaS (Override opcional)
                    </label>
                    <input
                      type="password"
                      value={saasMasterKey}
                      onChange={(e) => setSaasMasterKey(e.target.value)}
                      placeholder="AIzaSy... (em branco usa variável do servidor)"
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs font-mono text-white outline-none focus:border-cyan-500"
                    />
                  </div>

                  {aiTestResult && (
                    <div
                      className={`p-2.5 rounded-lg text-xs border ${
                        aiTestResult.sucesso
                          ? 'bg-emerald-950/50 border-emerald-700/60 text-emerald-300'
                          : 'bg-rose-950/50 border-rose-700/60 text-rose-300'
                      }`}
                    >
                      {aiTestResult.mensagem}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleTestSaasAi}
                      isLoading={isTestingAi}
                      className="border-slate-700 text-slate-200 hover:bg-slate-800"
                    >
                      Testar Conexão
                    </Button>
                    <Button type="submit" size="sm" className="bg-indigo-600 hover:bg-indigo-500">
                      <Save className="w-3.5 h-3.5 mr-1.5" />
                      Salvar Configuração IA
                    </Button>
                  </div>
                </form>
              </Card>

              <Card className="p-6 bg-slate-900 border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-bold text-white">Registro de Auditoria</h3>
                  <span className="text-xs text-slate-400">{auditLogs.length} eventos</span>
                </div>
                <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                  {auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-white">{log.acao}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                            {log.alvo}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{log.detalhes}</p>
                      </div>
                      <span className="text-[11px] text-slate-500 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString('pt-BR')}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        )}
      </main>

      {/* Modal Criar ou Editar Assinante */}
      {showTenantModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingTenantId ? 'Editar Assinante' : 'Novo Assinante'}
              </h3>
              <button
                type="button"
                onClick={() => setShowTenantModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitTenantModal} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-400 mb-1">Nome do Consultório</label>
                  <input
                    required
                    type="text"
                    value={formNomeClinica}
                    onChange={(e) => setFormNomeClinica(e.target.value)}
                    placeholder="Ex: Instituto Vida Plena"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Profissional Responsável</label>
                  <input
                    type="text"
                    value={formResponsavel}
                    onChange={(e) => setFormResponsavel(e.target.value)}
                    placeholder="Nome completo"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">CNPJ</label>
                  <input
                    type="text"
                    value={formCnpj}
                    onChange={(e) => setFormCnpj(e.target.value)}
                    placeholder="00.000.000/0001-00"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-400 mb-1">E-mail de Acesso</label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="contato@clinica.com.br"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Especialidade Contratada</label>
                  <select
                    value={formSpecialty}
                    onChange={(e) => setFormSpecialty(e.target.value as SpecialtyType)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white outline-none focus:border-indigo-500"
                  >
                    <option value="terapia">Terapia Comportamental</option>
                    <option value="psicologia">Psicologia Clínica</option>
                    <option value="psiquiatria">Psiquiatria Médica</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Status da Assinatura</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as SaasTenantStatus)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white outline-none focus:border-indigo-500"
                  >
                    <option value="ativo">Ativo</option>
                    <option value="demo">Modo Demo</option>
                    <option value="trial">Trial</option>
                    <option value="pendente">Pendente</option>
                    <option value="suspenso">Suspenso</option>
                    <option value="cancelado">Cancelado</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-400 mb-1">
                    Tempo Padrão do Atendimento (minutos)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="180"
                    value={formDuracaoSessao}
                    onChange={(e) => setFormDuracaoSessao(Math.max(5, Number(e.target.value) || 50))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-2">Módulos Liberados</label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: 'diarioHumor', label: 'Diário' },
                      { key: 'scannerFichas', label: 'Scanner' },
                      { key: 'consultaIa', label: 'IA SOAP' },
                    ] as Array<{ key: keyof SaasModulesState; label: string }>
                  ).map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setFormModulos((prev) => ({ ...prev, [m.key]: !prev[m.key] }))}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold border transition ${
                        formModulos[m.key]
                          ? 'bg-indigo-600/25 border-indigo-500 text-indigo-200'
                          : 'bg-slate-950 border-slate-800 text-slate-500'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Observações Internas</label>
                <input
                  type="text"
                  value={formObs}
                  onChange={(e) => setFormObs(e.target.value)}
                  placeholder="Notas comerciais ou técnicas"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowTenantModal(false)}
                  className="text-slate-400 hover:text-white"
                >
                  Cancelar
                </Button>
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-500">
                  <Save className="w-4 h-4 mr-1.5" />
                  {editingTenantId ? 'Salvar Assinante' : 'Criar Assinante'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
