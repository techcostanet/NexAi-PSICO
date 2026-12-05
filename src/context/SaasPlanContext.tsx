import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { SpecialtyType } from '../types';
import { SPECIALTY_CONFIGS } from '../config/specialtyConfig';

export interface SaasModulesState {
  diarioHumor: boolean;
  scannerFichas: boolean;
  consultaIa: boolean;
}

export type SaasTenantStatus = 'ativo' | 'trial' | 'suspenso' | 'pendente' | 'cancelado';

export interface SaasTenantConfig {
  id: string;
  profissionalId?: string;
  responsavelNome?: string;
  responsavelEmail?: string;
  nomeClinica: string;
  cnpj: string;
  especialidadeContratada: SpecialtyType;
  planoBase: number;
  modulos: SaasModulesState;
  dataAssinatura: string;
  statusAssinatura: SaasTenantStatus;
  observacoes?: string;
}

export interface SaasAuditLog {
  id: string;
  timestamp: string;
  acao: string;
  alvo: string;
  detalhes: string;
  categoria: 'assinante' | 'plano' | 'modulo' | 'sistema';
}

export interface SaasCatalogPrices {
  planos: Record<SpecialtyType, number>;
  modulos: Record<keyof SaasModulesState, number>;
}

export const MODULE_PRICES: Record<keyof SaasModulesState, number> = {
  diarioHumor: 49.0,
  scannerFichas: 89.0,
  consultaIa: 149.0,
};

export const DEFAULT_SAAS_PRICES: SaasCatalogPrices = {
  planos: {
    terapia: SPECIALTY_CONFIGS.terapia.precoMensal,
    psicologia: SPECIALTY_CONFIGS.psicologia.precoMensal,
    psiquiatria: SPECIALTY_CONFIGS.psiquiatria.precoMensal,
  },
  modulos: {
    diarioHumor: MODULE_PRICES.diarioHumor,
    scannerFichas: MODULE_PRICES.scannerFichas,
    consultaIa: MODULE_PRICES.consultaIa,
  },
};

const INITIAL_TENANTS: SaasTenantConfig[] = [
  {
    id: 'clinica-nexai-demo',
    profissionalId: 'usr_medico_1',
    responsavelNome: 'Dr. Roberto Silveira',
    responsavelEmail: 'roberto.silveira@nexai.com',
    nomeClinica: 'Consultório de Psiquiatria Integrada',
    cnpj: '34.567.890/0001-12',
    especialidadeContratada: 'psiquiatria',
    planoBase: SPECIALTY_CONFIGS.psiquiatria.precoMensal,
    modulos: {
      diarioHumor: true,
      scannerFichas: false,
      consultaIa: false,
    },
    dataAssinatura: '2026-01-15',
    statusAssinatura: 'ativo',
    observacoes: 'Conta modelo de Psiquiatria Médica com 15 pacientes completos.',
  },
  {
    id: 'clinica-camila-psico',
    profissionalId: 'usr_psico_1',
    responsavelNome: 'Dra. Camila Nogueira',
    responsavelEmail: 'camila.nogueira@nexai.com',
    nomeClinica: 'Espaço Mente Serena Psicologia',
    cnpj: '41.209.334/0001-55',
    especialidadeContratada: 'psicologia',
    planoBase: SPECIALTY_CONFIGS.psicologia.precoMensal,
    modulos: {
      diarioHumor: true,
      scannerFichas: true,
      consultaIa: false,
    },
    dataAssinatura: '2026-02-04',
    statusAssinatura: 'ativo',
    observacoes: 'Conta modelo de Psicologia Clínica focada em evolução emocional.',
  },
  {
    id: 'clinica-rafael-terapia',
    profissionalId: 'usr_terap_1',
    responsavelNome: 'Rafael Mendes Costa',
    responsavelEmail: 'rafael.costa@nexai.com',
    nomeClinica: 'Núcleo Comportamento e Equilíbrio',
    cnpj: '52.884.110/0001-08',
    especialidadeContratada: 'terapia',
    planoBase: SPECIALTY_CONFIGS.terapia.precoMensal,
    modulos: {
      diarioHumor: true,
      scannerFichas: false,
      consultaIa: false,
    },
    dataAssinatura: '2026-03-10',
    statusAssinatura: 'ativo',
    observacoes: 'Conta modelo de Terapia Comportamental com foco em metas e hábitos.',
  },
  {
    id: 'clinica-horizonte-trial',
    responsavelNome: 'Dra. Mariana Alencar',
    responsavelEmail: 'contato@clinicahorizonte.com.br',
    nomeClinica: 'Clínica Horizonte Infantil',
    cnpj: '61.102.448/0001-31',
    especialidadeContratada: 'psicologia',
    planoBase: SPECIALTY_CONFIGS.psicologia.precoMensal,
    modulos: {
      diarioHumor: true,
      scannerFichas: false,
      consultaIa: true,
    },
    dataAssinatura: '2026-11-28',
    statusAssinatura: 'trial',
    observacoes: 'Em avaliação de 14 dias com módulo de IA ativado.',
  },
];

const INITIAL_AUDIT_LOGS: SaasAuditLog[] = [
  {
    id: 'log_1',
    timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
    acao: 'Tabela de preços atualizada',
    alvo: 'Catálogo SaaS',
    detalhes: 'Planos ajustados para Terapia R$ 79, Psicologia R$ 97 e Psiquiatria R$ 149.',
    categoria: 'plano',
  },
  {
    id: 'log_2',
    timestamp: new Date(Date.now() - 86400000).toISOString(),
    acao: 'Consultórios modelo sincronizados',
    alvo: 'Rede NexAi',
    detalhes: '3 especialidades ativas com 45 pacientes e históricos completos em nuvem.',
    categoria: 'sistema',
  },
];

interface SaasPlanContextType {
  config: SaasTenantConfig;
  modules: SaasModulesState;
  especialidadeContratada: SpecialtyType;
  setEspecialidadeContratada: (specialty: SpecialtyType) => void;
  isSaasAdmin: boolean;
  loginSaasAdmin: (user: string, pass: string) => boolean;
  logoutSaasAdmin: () => void;
  toggleModule: (moduleKey: keyof SaasModulesState) => void;
  setModuleActive: (moduleKey: keyof SaasModulesState, active: boolean) => void;
  updateClinicInfo: (nome: string, cnpj: string) => void;
  calculateTotalMonthly: () => number;
  upsellModalModule: keyof SaasModulesState | null;
  openUpsellModal: (moduleKey: keyof SaasModulesState) => void;
  closeUpsellModal: () => void;

  // Gestão Multi-Assinantes e Plataforma SaaS
  tenants: SaasTenantConfig[];
  activeTenantId: string;
  selectActiveTenant: (tenantId: string) => void;
  addTenant: (tenant: Omit<SaasTenantConfig, 'id' | 'planoBase' | 'dataAssinatura'>) => SaasTenantConfig;
  updateTenant: (tenantId: string, dados: Partial<SaasTenantConfig>) => void;
  removeTenant: (tenantId: string) => void;
  toggleTenantModule: (tenantId: string, moduleKey: keyof SaasModulesState) => void;
  calculateTenantMonthly: (tenant: SaasTenantConfig) => number;
  catalogPrices: SaasCatalogPrices;
  updateCatalogPrices: (prices: SaasCatalogPrices) => void;
  resetCatalogPrices: () => void;
  auditLogs: SaasAuditLog[];
  registrarAuditLog: (acao: string, alvo: string, detalhes: string, categoria?: SaasAuditLog['categoria']) => void;
  resetSaasAdminData: () => void;
}

const TENANTS_STORAGE_KEY = 'nexai_saas_tenants_v2';
const ACTIVE_TENANT_STORAGE_KEY = 'nexai_saas_active_tenant_id';
const PRICES_STORAGE_KEY = 'nexai_saas_catalog_prices_v1';
const LOGS_STORAGE_KEY = 'nexai_saas_audit_logs_v1';

const SaasPlanContext = createContext<SaasPlanContextType | undefined>(undefined);

export const SaasPlanProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [catalogPrices, setCatalogPrices] = useState<SaasCatalogPrices>(() => {
    const saved = localStorage.getItem(PRICES_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          planos: { ...DEFAULT_SAAS_PRICES.planos, ...(parsed.planos || {}) },
          modulos: { ...DEFAULT_SAAS_PRICES.modulos, ...(parsed.modulos || {}) },
        };
      } catch {
        // fallback
      }
    }
    return DEFAULT_SAAS_PRICES;
  });

  const [tenants, setTenants] = useState<SaasTenantConfig[]>(() => {
    const saved = localStorage.getItem(TENANTS_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // fallback
      }
    }
    // Migrar configuração legada se existir
    const legacy = localStorage.getItem('nexai_saas_tenant_config');
    if (legacy) {
      try {
        const parsedLegacy = JSON.parse(legacy);
        const esp: SpecialtyType = parsedLegacy.especialidadeContratada || 'psiquiatria';
        return INITIAL_TENANTS.map((t, idx) =>
          idx === 0
            ? {
                ...t,
                nomeClinica: parsedLegacy.nomeClinica || t.nomeClinica,
                cnpj: parsedLegacy.cnpj || t.cnpj,
                especialidadeContratada: esp,
                planoBase: SPECIALTY_CONFIGS[esp].precoMensal,
                modulos: { ...t.modulos, ...(parsedLegacy.modulos || {}) },
              }
            : t
        );
      } catch {
        // fallback
      }
    }
    return INITIAL_TENANTS;
  });

  const [activeTenantId, setActiveTenantId] = useState<string>(() => {
    return localStorage.getItem(ACTIVE_TENANT_STORAGE_KEY) || INITIAL_TENANTS[0].id;
  });

  const [auditLogs, setAuditLogs] = useState<SaasAuditLog[]>(() => {
    const saved = localStorage.getItem(LOGS_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // fallback
      }
    }
    return INITIAL_AUDIT_LOGS;
  });

  const [isSaasAdmin, setIsSaasAdmin] = useState<boolean>(() => {
    return localStorage.getItem('nexai_saas_admin_auth') === 'true';
  });

  const [upsellModalModule, setUpsellModalModule] = useState<keyof SaasModulesState | null>(null);

  const config = useMemo<SaasTenantConfig>(() => {
    return tenants.find((t) => t.id === activeTenantId) || tenants[0] || INITIAL_TENANTS[0];
  }, [tenants, activeTenantId]);

  useEffect(() => {
    localStorage.setItem(TENANTS_STORAGE_KEY, JSON.stringify(tenants));
    localStorage.setItem('nexai_saas_tenant_config', JSON.stringify(config));
  }, [tenants, config]);

  useEffect(() => {
    localStorage.setItem(ACTIVE_TENANT_STORAGE_KEY, config.id);
  }, [config.id]);

  useEffect(() => {
    localStorage.setItem(PRICES_STORAGE_KEY, JSON.stringify(catalogPrices));
  }, [catalogPrices]);

  useEffect(() => {
    localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem('nexai_saas_admin_auth', isSaasAdmin ? 'true' : 'false');
  }, [isSaasAdmin]);

  const registrarAuditLog = (
    acao: string,
    alvo: string,
    detalhes: string,
    categoria: SaasAuditLog['categoria'] = 'sistema'
  ) => {
    const entry: SaasAuditLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      acao,
      alvo,
      detalhes,
      categoria,
    };
    setAuditLogs((prev) => [entry, ...prev].slice(0, 60));
  };

  const calculateTenantMonthly = (tenant: SaasTenantConfig): number => {
    const esp = tenant.especialidadeContratada || 'psiquiatria';
    let total = catalogPrices.planos[esp] ?? tenant.planoBase;
    if (tenant.modulos.diarioHumor) total += catalogPrices.modulos.diarioHumor;
    if (tenant.modulos.scannerFichas) total += catalogPrices.modulos.scannerFichas;
    if (tenant.modulos.consultaIa) total += catalogPrices.modulos.consultaIa;
    return total;
  };

  const setEspecialidadeContratada = (specialty: SpecialtyType) => {
    const nextPrice = catalogPrices.planos[specialty] ?? SPECIALTY_CONFIGS[specialty].precoMensal;
    setTenants((prev) =>
      prev.map((t) =>
        t.id === config.id
          ? { ...t, especialidadeContratada: specialty, planoBase: nextPrice }
          : t
      )
    );
    registrarAuditLog(
      'Plano alterado',
      config.nomeClinica,
      `Especialidade alterada para ${SPECIALTY_CONFIGS[specialty].nomePlano}`,
      'plano'
    );
  };

  const loginSaasAdmin = (user: string, pass: string): boolean => {
    const cleanUser = user.trim().toLowerCase();
    const cleanPass = pass.trim();

    if (
      (cleanUser === 'admin' || cleanUser === 'master' || cleanUser === 'admin@nexai.com') &&
      (cleanPass === 'admin123' || cleanPass === 'master2026' || cleanPass === 'admin')
    ) {
      setIsSaasAdmin(true);
      registrarAuditLog('Login administrativo', 'Console Master', 'Sessão administrativa iniciada', 'sistema');
      return true;
    }
    return false;
  };

  const logoutSaasAdmin = () => {
    setIsSaasAdmin(false);
  };

  const toggleTenantModule = (tenantId: string, moduleKey: keyof SaasModulesState) => {
    const target = tenants.find((t) => t.id === tenantId);
    setTenants((prev) =>
      prev.map((t) =>
        t.id === tenantId
          ? { ...t, modulos: { ...t.modulos, [moduleKey]: !t.modulos[moduleKey] } }
          : t
      )
    );
    if (target) {
      const nextState = !target.modulos[moduleKey];
      registrarAuditLog(
        nextState ? 'Módulo ativado' : 'Módulo desativado',
        target.nomeClinica,
        `Módulo ${moduleKey} ${nextState ? 'habilitado' : 'desabilitado'}`,
        'modulo'
      );
    }
  };

  const toggleModule = (moduleKey: keyof SaasModulesState) => {
    toggleTenantModule(config.id, moduleKey);
  };

  const setModuleActive = (moduleKey: keyof SaasModulesState, active: boolean) => {
    setTenants((prev) =>
      prev.map((t) =>
        t.id === config.id ? { ...t, modulos: { ...t.modulos, [moduleKey]: active } } : t
      )
    );
  };

  const updateClinicInfo = (nome: string, cnpj: string) => {
    setTenants((prev) =>
      prev.map((t) => (t.id === config.id ? { ...t, nomeClinica: nome, cnpj } : t))
    );
    registrarAuditLog('Dados cadastrais atualizados', nome, `CNPJ ${cnpj}`, 'assinante');
  };

  const selectActiveTenant = (tenantId: string) => {
    const found = tenants.find((t) => t.id === tenantId);
    if (!found) return;
    setActiveTenantId(found.id);
    registrarAuditLog('Consultório selecionado', found.nomeClinica, 'Contexto operacional alternado', 'assinante');
  };

  const addTenant = (
    tenantData: Omit<SaasTenantConfig, 'id' | 'planoBase' | 'dataAssinatura'>
  ): SaasTenantConfig => {
    const esp = tenantData.especialidadeContratada || 'psicologia';
    const created: SaasTenantConfig = {
      ...tenantData,
      id: `clinica_${Date.now()}`,
      planoBase: catalogPrices.planos[esp] ?? SPECIALTY_CONFIGS[esp].precoMensal,
      dataAssinatura: new Date().toISOString().split('T')[0],
    };
    setTenants((prev) => [created, ...prev]);
    registrarAuditLog(
      'Novo assinante criado',
      created.nomeClinica,
      `Plano ${SPECIALTY_CONFIGS[esp].nomePlano} (${created.statusAssinatura})`,
      'assinante'
    );
    return created;
  };

  const updateTenant = (tenantId: string, dados: Partial<SaasTenantConfig>) => {
    const current = tenants.find((t) => t.id === tenantId);
    setTenants((prev) =>
      prev.map((t) => {
        if (t.id !== tenantId) return t;
        const nextEsp = dados.especialidadeContratada || t.especialidadeContratada;
        return {
          ...t,
          ...dados,
          especialidadeContratada: nextEsp,
          planoBase: catalogPrices.planos[nextEsp] ?? SPECIALTY_CONFIGS[nextEsp].precoMensal,
        };
      })
    );
    if (current) {
      registrarAuditLog(
        'Assinante editado',
        dados.nomeClinica || current.nomeClinica,
        dados.statusAssinatura ? `Status definido para ${dados.statusAssinatura}` : 'Cadastro atualizado',
        'assinante'
      );
    }
  };

  const removeTenant = (tenantId: string) => {
    const target = tenants.find((t) => t.id === tenantId);
    if (!target || tenants.length <= 1) return;
    setTenants((prev) => prev.filter((t) => t.id !== tenantId));
    if (activeTenantId === tenantId) {
      const remaining = tenants.find((t) => t.id !== tenantId);
      if (remaining) setActiveTenantId(remaining.id);
    }
    registrarAuditLog('Assinante removido', target.nomeClinica, 'Cadastro excluído pelo administrador', 'assinante');
  };

  const updateCatalogPrices = (prices: SaasCatalogPrices) => {
    setCatalogPrices(prices);
    setTenants((prev) =>
      prev.map((t) => ({
        ...t,
        planoBase: prices.planos[t.especialidadeContratada] ?? t.planoBase,
      }))
    );
    registrarAuditLog(
      'Catálogo de preços atualizado',
      'Tabela Oficial',
      `Terapia R$ ${prices.planos.terapia}, Psicologia R$ ${prices.planos.psicologia}, Psiquiatria R$ ${prices.planos.psiquiatria}`,
      'plano'
    );
  };

  const resetCatalogPrices = () => {
    updateCatalogPrices(DEFAULT_SAAS_PRICES);
  };

  const resetSaasAdminData = () => {
    setCatalogPrices(DEFAULT_SAAS_PRICES);
    setTenants(INITIAL_TENANTS);
    setActiveTenantId(INITIAL_TENANTS[0].id);
    registrarAuditLog('Base SaaS restaurada', 'Console Master', 'Assinantes e preços padrão restaurados', 'sistema');
  };

  const calculateTotalMonthly = (): number => {
    return calculateTenantMonthly(config);
  };

  const openUpsellModal = (moduleKey: keyof SaasModulesState) => {
    setUpsellModalModule(moduleKey);
  };

  const closeUpsellModal = () => {
    setUpsellModalModule(null);
  };

  return (
    <SaasPlanContext.Provider
      value={{
        config,
        modules: config.modulos,
        especialidadeContratada: config.especialidadeContratada || 'psiquiatria',
        setEspecialidadeContratada,
        isSaasAdmin,
        loginSaasAdmin,
        logoutSaasAdmin,
        toggleModule,
        setModuleActive,
        updateClinicInfo,
        calculateTotalMonthly,
        upsellModalModule,
        openUpsellModal,
        closeUpsellModal,
        tenants,
        activeTenantId: config.id,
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
      }}
    >
      {children}
    </SaasPlanContext.Provider>
  );
};

export const useSaasPlan = () => {
  const context = useContext(SaasPlanContext);
  if (!context) {
    throw new Error('useSaasPlan deve ser usado dentro de SaasPlanProvider');
  }
  return context;
};
