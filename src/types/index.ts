export * from './paciente';
export * from './prontuario';
export * from './agendamento';
export * from './financeiro';
export * from './emocao';

export type SpecialtyType = 'psiquiatria' | 'psicologia' | 'terapia';

export type UserRole = 'admin' | 'medico' | 'psicologo' | 'terapeuta' | 'recepcao';

export interface UserProfile {
  id: string;
  nome: string;
  email: string;
  role: UserRole;
  specialty?: SpecialtyType;
  especialidade?: string;
  registroProfissional?: string;
  avatarUrl?: string;
  googleCalendarId?: string;
}
