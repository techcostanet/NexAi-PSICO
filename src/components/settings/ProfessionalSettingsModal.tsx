import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useToast } from '../../context/ToastContext';
import { useAuth, ProfessionalProfile } from '../../context/AuthContext';
import { SPECIALTY_CONFIGS } from '../../config/specialtyConfig';
import { useTheme, ThemeColorId } from '../../context/ThemeContext';
import {
  User,
  Palette,
  FolderSync,
  Calendar,
  Check,
  Shield,
  ExternalLink,
} from 'lucide-react';

interface ProfessionalSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'perfil' | 'cores' | 'google';
}

export const ProfessionalSettingsModal: React.FC<ProfessionalSettingsModalProps> = ({
  isOpen,
  onClose,
  defaultTab = 'perfil',
}) => {
  const { showToast } = useToast();
  const { professionalProfile, updateProfessionalProfile, activeSpecialty } = useAuth();
  const { activeThemeId, setThemeId, options: themeOptions } = useTheme();
  const activeSpecialtyConfig = SPECIALTY_CONFIGS[activeSpecialty];

  const [activeTab, setActiveTab] = useState<'perfil' | 'cores' | 'google'>(defaultTab);

  // Formulário de Dados Cadastrais
  const [formData, setFormData] = useState<ProfessionalProfile>(professionalProfile);

  // Estados das Integrações Google do Consultório (Agenda e Drive)
  const [driveFolderId, setDriveFolderId] = useState<string>('');
  const [calendarEmail, setCalendarEmail] = useState<string>('');
  const [calendarAutoSync, setCalendarAutoSync] = useState<boolean>(true);

  useEffect(() => {
    if (isOpen) {
      setFormData(professionalProfile);
      setDriveFolderId(
        localStorage.getItem('nexai_drive_root_folder_id') ||
          import.meta.env.VITE_GOOGLE_DRIVE_ROOT_FOLDER_ID ||
          ''
      );
      setCalendarEmail(localStorage.getItem('nexai_calendar_email') || '');
      setCalendarAutoSync(localStorage.getItem('nexai_calendar_auto_sync') !== 'false');
      if (defaultTab) setActiveTab(defaultTab);
    }
  }, [isOpen, professionalProfile, defaultTab]);

  const extrairIdPastaDrive = (valor: string): string => {
    const trimmed = valor.trim();
    const match = trimmed.match(/folders\/([a-zA-Z0-9_-]+)/);
    return match ? match[1] : trimmed;
  };

  const handleSalvarPerfil = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfessionalProfile(formData);
    showToast('Dados Salvos!', 'Os dados cadastrais do consultório foram atualizados.', 'success');
  };

  const handleSalvarGoogle = () => {
    const cleanFolderId = extrairIdPastaDrive(driveFolderId);
    if (cleanFolderId) {
      localStorage.setItem('nexai_drive_root_folder_id', cleanFolderId);
      setDriveFolderId(cleanFolderId);
    } else {
      localStorage.removeItem('nexai_drive_root_folder_id');
    }

    if (calendarEmail.trim()) {
      localStorage.setItem('nexai_calendar_email', calendarEmail.trim());
    } else {
      localStorage.removeItem('nexai_calendar_email');
    }

    localStorage.setItem('nexai_calendar_auto_sync', calendarAutoSync ? 'true' : 'false');
    showToast('Configurações Salvas!', 'Google Agenda e Google Drive atualizados.', 'success');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Configurações do Consultório"
      maxWidth="2xl"
    >
      <div className="space-y-6">
        
        {/* Barra de Abas (Termos únicos) */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('perfil')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'perfil'
                ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Perfil</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('cores')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'cores'
                ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Cores</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('google')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'google'
                ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Google</span>
          </button>
        </div>

        {/* ABA 1: DADOS CADASTRAIS DO PROFISSIONAL */}
        {activeTab === 'perfil' && (
          <form onSubmit={handleSalvarPerfil} className="space-y-4">
            {/* Perfil Contratado Fixo (definido na aquisição do sistema) */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Perfil Contratado
                </span>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {activeSpecialtyConfig.nomePlano}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Definido na contratação do sistema. Alterações de plano são gerenciadas pela administração.
                </p>
              </div>
              <Badge variant="brand" size="sm">
                {activeSpecialtyConfig.nomeArea}
              </Badge>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nome do Profissional
              </label>
              <input
                type="text"
                required
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                placeholder="Ex: Dr. Roberto Silveira"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Especialidade
                </label>
                <input
                  type="text"
                  required
                  value={formData.especialidade}
                  onChange={(e) => setFormData({ ...formData, especialidade: e.target.value })}
                  placeholder="Ex: Médico Psiquiatra ou Psicólogo Clínico"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Registro Profissional
                </label>
                <input
                  type="text"
                  required
                  value={formData.registroProfissional}
                  onChange={(e) => setFormData({ ...formData, registroProfissional: e.target.value })}
                  placeholder="Ex: CRM/SP 142.890 ou CRP 06/118.432"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nome do Consultório
              </label>
              <input
                type="text"
                value={formData.nomeConsultorio}
                onChange={(e) => setFormData({ ...formData, nomeConsultorio: e.target.value })}
                placeholder="Ex: Consultório de Psiquiatria Integrada"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="roberto.silveira@nexai.com"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Telefone (WhatsApp)
                </label>
                <input
                  type="text"
                  value={formData.telefone}
                  onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                  placeholder="+55 11 98765-4321"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>
            </div>

            {/* Tempo Padrão do Atendimento e Tela Foco Escura */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-800 dark:text-slate-100 block">
                    Tempo Padrão do Atendimento (Cronômetro)
                  </label>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Define a contagem regressiva ao iniciar cada consulta ou sessão
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {[30, 45, 50, 60].map((min) => (
                    <button
                      key={min}
                      type="button"
                      onClick={() => setFormData({ ...formData, duracaoSessaoMinutos: min })}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition ${
                        (formData.duracaoSessaoMinutos || 50) === min
                          ? 'bg-brand-600 border-brand-600 text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {min}m
                    </button>
                  ))}
                  <input
                    type="number"
                    min="5"
                    max="180"
                    value={formData.duracaoSessaoMinutos ?? 50}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        duracaoSessaoMinutos: Math.max(5, Math.min(180, Number(e.target.value) || 50)),
                      })
                    }
                    className="w-16 px-2 py-1 text-xs font-bold text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(formData.abrirTelaFocoAutomatica)}
                  onChange={(e) =>
                    setFormData({ ...formData, abrirTelaFocoAutomatica: e.target.checked })
                  }
                  className="rounded text-brand-600 focus:ring-brand-500"
                />
                <span>Abrir Tela Foco Escura automaticamente ao iniciar escuta com Copiloto</span>
              </label>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <Button type="submit" variant="primary" size="sm">
                Salvar
              </Button>
            </div>
          </form>
        )}

        {/* ABA 2: PERSONALIZAÇÃO DE CORES */}
        {activeTab === 'cores' && (
          <div className="space-y-4">
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Tema Visual do Sistema
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Selecione a paleta de cores para o seu consultório. A mudança é aplicada imediatamente.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {themeOptions.map((theme) => {
                const isSelected = activeThemeId === theme.id;
                return (
                  <div
                    key={theme.id}
                    onClick={() => setThemeId(theme.id)}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between ${
                      isSelected
                        ? 'border-brand-500 bg-brand-50/40 dark:bg-brand-950/30 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-xl shadow-inner flex items-center justify-center text-white"
                        style={{ backgroundColor: theme.primaryColor }}
                      >
                        {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {theme.label}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {theme.description}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: theme.primaryColor }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
              <Shield className="w-4 h-4 text-brand-600 flex-shrink-0" />
              <span>A cor selecionada é salva automaticamente no seu dispositivo.</span>
            </div>
          </div>
        )}

        {/* ABA 3: INTEGRAÇÕES GOOGLE (AGENDA E DRIVE DO PROFISSIONAL) */}
        {activeTab === 'google' && (
          <div className="space-y-4">
            {/* 1. Google Agenda */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-blue-500/10 text-blue-600 rounded-lg">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      Google Agenda
                    </h4>
                    <p className="text-[10px] text-slate-500">
                      Sincronize a agenda do sistema com a sua agenda Google
                    </p>
                  </div>
                </div>
                <Badge variant={calendarEmail.trim() ? 'success' : 'neutral'}>
                  {calendarEmail.trim() ? 'Conectado' : 'Pendente'}
                </Badge>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  E-mail da Conta Google
                </label>
                <input
                  type="email"
                  value={calendarEmail}
                  onChange={(e) => setCalendarEmail(e.target.value)}
                  placeholder="seu.consultorio@gmail.com"
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <label className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={calendarAutoSync}
                    onChange={(e) => setCalendarAutoSync(e.target.checked)}
                    className="rounded text-brand-600 focus:ring-brand-500"
                  />
                  <span>Sincronizar novos agendamentos automaticamente</span>
                </label>

                <a
                  href="https://calendar.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  <ExternalLink className="w-3 h-3" />
                  Abrir Google Agenda
                </a>
              </div>
            </div>

            {/* 2. Google Drive (Prontuários Físicos Antigos) */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-amber-500/10 text-amber-600 rounded-lg">
                    <FolderSync className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      Google Drive
                    </h4>
                    <p className="text-[10px] text-slate-500">
                      Pasta pessoal para guardar prontuários físicos antigos em PDF
                    </p>
                  </div>
                </div>
                <Badge variant={driveFolderId.trim() ? 'success' : 'neutral'}>
                  {driveFolderId.trim() ? 'Conectado' : 'Pendente'}
                </Badge>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Link ou ID da Pasta no Drive
                </label>
                <input
                  type="text"
                  value={driveFolderId}
                  onChange={(e) => setDriveFolderId(e.target.value)}
                  placeholder="Cole o link da pasta ou o ID (ex: 1A2b3C4d5E...)"
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                />
              </div>

              <div className="flex justify-end">
                <a
                  href={
                    driveFolderId.trim()
                      ? `https://drive.google.com/drive/folders/${extrairIdPastaDrive(driveFolderId)}`
                      : 'https://drive.google.com'
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400 hover:underline"
                >
                  <ExternalLink className="w-3 h-3" />
                  Abrir Pasta no Drive
                </a>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <Button
                variant="primary"
                size="sm"
                onClick={handleSalvarGoogle}
              >
                Salvar
              </Button>
            </div>
          </div>
        )}

      </div>
    </Modal>
  );
};
