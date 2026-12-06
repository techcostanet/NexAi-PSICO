import React, { createContext, useContext, useState, useEffect } from 'react';
import { SpecialtyType, UserProfile, UserRole } from '../types';
import { getSpecialtyConfig, SpecialtyUIConfig } from '../config/specialtyConfig';

export interface ProfessionalProfile {
  id: string;
  specialty: SpecialtyType;
  nome: string;
  especialidade: string;
  registroProfissional: string;
  nomeConsultorio: string;
  email: string;
  telefone: string;
  duracaoSessaoMinutos?: number;
  abrirTelaFocoAutomatica?: boolean;
}

export const DEMO_PROFESSIONALS: Record<SpecialtyType, ProfessionalProfile> = {
  psiquiatria: {
    id: 'usr_medico_1',
    specialty: 'psiquiatria',
    nome: 'Dr. Roberto Silveira',
    especialidade: 'Médico Psiquiatra',
    registroProfissional: 'CRM/SP 142.890 - RQE 58912',
    nomeConsultorio: 'Consultório de Psiquiatria Integrada',
    email: 'roberto.silveira@nexai.com',
    telefone: '+55 11 98765-4321',
    duracaoSessaoMinutos: 50,
    abrirTelaFocoAutomatica: false,
  },
  psicologia: {
    id: 'usr_psico_1',
    specialty: 'psicologia',
    nome: 'Dra. Camila Nogueira',
    especialidade: 'Psicóloga Clínica',
    registroProfissional: 'CRP 06/118.432',
    nomeConsultorio: 'Espaço Mente Serena Psicologia',
    email: 'camila.nogueira@nexai.com',
    telefone: '+55 11 97654-3210',
    duracaoSessaoMinutos: 50,
    abrirTelaFocoAutomatica: false,
  },
  terapia: {
    id: 'usr_terap_1',
    specialty: 'terapia',
    nome: 'Rafael Mendes Costa',
    especialidade: 'Terapeuta Comportamental',
    registroProfissional: 'ABRATEC 4821-SP',
    nomeConsultorio: 'Núcleo Comportamento e Equilíbrio',
    email: 'rafael.costa@nexai.com',
    telefone: '+55 11 96543-2109',
    duracaoSessaoMinutos: 50,
    abrirTelaFocoAutomatica: false,
  },
};

interface AuthContextType {
  professionalProfile: ProfessionalProfile;
  updateProfessionalProfile: (dados: Partial<ProfessionalProfile>) => void;
  switchProfessionalSpecialty: (specialty: SpecialtyType) => void;
  activeSpecialty: SpecialtyType;
  specialtyConfig: SpecialtyUIConfig;
  currentUser: UserProfile;
  availableUsers: UserProfile[];
  isAuthenticated: boolean;
  login: (emailOuPerfil?: string) => void;
  logout: () => void;
  switchUser: (userId: string) => void;
  switchRole: (role: UserRole) => void;
  isProfissionalSaude: boolean;
  isRecepcao: boolean;
  isAdmin: boolean;
  canViewClinicalData: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('nexai_clinic_auth') === 'true';
  });

  const [professionalProfile, setProfessionalProfile] = useState<ProfessionalProfile>(() => {
    const saved = localStorage.getItem('nexai_professional_profile');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          ...DEMO_PROFESSIONALS.psiquiatria,
          ...parsed,
          id: parsed.id || DEMO_PROFESSIONALS[parsed.specialty as SpecialtyType || 'psiquiatria'].id,
          specialty: parsed.specialty || 'psiquiatria',
        };
      } catch {
        // fallback
      }
    }
    return DEMO_PROFESSIONALS.psiquiatria;
  });

  useEffect(() => {
    localStorage.setItem('nexai_professional_profile', JSON.stringify(professionalProfile));
  }, [professionalProfile]);

  useEffect(() => {
    localStorage.setItem('nexai_clinic_auth', isAuthenticated ? 'true' : 'false');
  }, [isAuthenticated]);

  const updateProfessionalProfile = (dados: Partial<ProfessionalProfile>) => {
    setProfessionalProfile((prev) => {
      const nextSpecialty = dados.specialty || prev.specialty;
      const basePreset = DEMO_PROFESSIONALS[nextSpecialty];
      return {
        ...prev,
        ...dados,
        id: dados.specialty && dados.specialty !== prev.specialty ? basePreset.id : prev.id,
        specialty: nextSpecialty,
      };
    });
  };

  const switchProfessionalSpecialty = (specialty: SpecialtyType) => {
    setProfessionalProfile(DEMO_PROFESSIONALS[specialty]);
  };

  const activeSpecialty: SpecialtyType = professionalProfile.specialty || 'psiquiatria';
  const specialtyConfig = getSpecialtyConfig(activeSpecialty);

  const roleMap: Record<SpecialtyType, UserRole> = {
    psiquiatria: 'medico',
    psicologia: 'psicologo',
    terapia: 'terapeuta',
  };

  const currentUser: UserProfile = {
    id: professionalProfile.id || DEMO_PROFESSIONALS[activeSpecialty].id,
    nome: professionalProfile.nome,
    email: professionalProfile.email,
    role: roleMap[activeSpecialty],
    specialty: activeSpecialty,
    especialidade: professionalProfile.especialidade,
    registroProfissional: professionalProfile.registroProfissional,
  };

  const login = (emailOuPerfil?: string) => {
    const termo = (emailOuPerfil || '').trim().toLowerCase();
    const pendingPlan = localStorage.getItem('nexai_selected_plan_specialty') as SpecialtyType | null;

    if (termo.includes('camila') || termo.includes('psico')) {
      setProfessionalProfile(DEMO_PROFESSIONALS.psicologia);
    } else if (termo.includes('rafael') || termo.includes('terap')) {
      setProfessionalProfile(DEMO_PROFESSIONALS.terapia);
    } else if (termo.includes('roberto') || termo.includes('dr.') || termo.includes('psiquiat')) {
      setProfessionalProfile(DEMO_PROFESSIONALS.psiquiatria);
    } else if (pendingPlan && DEMO_PROFESSIONALS[pendingPlan]) {
      setProfessionalProfile(DEMO_PROFESSIONALS[pendingPlan]);
      localStorage.removeItem('nexai_selected_plan_specialty');
    }

    setIsAuthenticated(true);
  };

  const logout = () => {
    setIsAuthenticated(false);
  };

  const switchUser = () => {};
  const switchRole = () => {};

  return (
    <AuthContext.Provider
      value={{
        professionalProfile,
        updateProfessionalProfile,
        switchProfessionalSpecialty,
        activeSpecialty,
        specialtyConfig,
        currentUser,
        availableUsers: Object.values(DEMO_PROFESSIONALS).map((p) => ({
          id: p.id,
          nome: p.nome,
          email: p.email,
          role: roleMap[p.specialty],
          specialty: p.specialty,
          especialidade: p.especialidade,
          registroProfissional: p.registroProfissional,
        })),
        isAuthenticated,
        login,
        logout,
        switchUser,
        switchRole,
        isProfissionalSaude: true,
        isRecepcao: true,
        isAdmin: true,
        canViewClinicalData: true,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
};
