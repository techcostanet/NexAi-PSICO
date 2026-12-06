import React from 'react';
import {
  Sparkles,
  Heart,
  Calendar,
  ShieldCheck,
  FileText,
  Camera,
  Receipt,
  CheckCircle2,
  ArrowRight,
  Smartphone,
  Palette,
  Stethoscope,
  Brain,
  Target,
  Mic,
  Monitor,
  ListChecks,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { AppLogo, BrainJournalIcon } from '../ui/AppLogo';
import { APP_VERSION } from '../../version';
import { SpecialtyType } from '../../types';
import { SPECIALTY_CONFIGS } from '../../config/specialtyConfig';

interface LandingPageProps {
  onGoToLogin: () => void;
  onSelectPlan?: (specialty: SpecialtyType) => void;
  onGoToPortalDemo: () => void;
  onGoToAdmin: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onGoToLogin,
  onSelectPlan,
  onGoToPortalDemo,
  onGoToAdmin,
}) => {
  const handleEscolherPlano = (specialty: SpecialtyType) => {
    if (onSelectPlan) {
      onSelectPlan(specialty);
    } else {
      onGoToLogin();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-brand-500 selection:text-white">
      
      {/* 1. Header da Landing Page */}
      <header className="sticky top-0 z-40 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          
          <AppLogo
            size="md"
            showText={true}
            showVersionBelow={true}
            subtitle="Psiquiatria, Psicologia e Terapia"
          />

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <a href="#especialidades" className="hover:text-brand-600 transition-colors">Especialidades</a>
            <a href="#diario" className="hover:text-brand-600 transition-colors">Diário de Emoções</a>
            <a href="#copiloto" className="hover:text-brand-600 transition-colors">Copiloto IA</a>
            <a href="#recursos" className="hover:text-brand-600 transition-colors">Recursos</a>
            <a href="#planos" className="hover:text-brand-600 transition-colors">Planos</a>
          </nav>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Heart className="w-3.5 h-3.5 text-teal-600" />}
              onClick={onGoToPortalDemo}
              className="text-xs hidden sm:inline-flex"
            >
              <span>Testar Diário</span>
            </Button>

            <Button
              variant="primary"
              size="sm"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              onClick={onGoToLogin}
              className="text-xs shadow-md shadow-brand-500/20"
            >
              <span>Acessar Sistema</span>
            </Button>
          </div>

        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="relative pt-12 pb-20 sm:pt-20 sm:pb-28 overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[360px] bg-gradient-to-tr from-brand-400/20 via-teal-300/10 to-indigo-500/10 blur-3xl pointer-events-none rounded-full" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-6">
          
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 dark:bg-brand-950/50 border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs font-semibold shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-brand-600" />
            <span>Para Psiquiatras, Psicólogos e Terapeutas Comportamentais</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-slate-900 dark:text-white tracking-tight max-w-4xl mx-auto leading-tight">
            Um sistema adaptado à sua área com{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 via-teal-600 to-emerald-600">
              Diário de Emoções
            </span>{' '}
            no celular.
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto font-normal">
            Ao contratar, o sistema adapta prontuário, vocabulário, recibos e o Diário do Paciente para Psiquiatria, Psicologia ou Terapia Comportamental. Acompanhe seu cliente entre sessões com alertas clínicos e projeção financeira completa.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <a href="#planos" className="w-full sm:w-auto">
              <Button
                variant="primary"
                size="md"
                rightIcon={<ArrowRight className="w-4 h-4" />}
                className="w-full sm:w-auto text-sm px-8 py-3.5 shadow-xl shadow-brand-500/25 font-bold"
              >
                <span>Escolher Meu Plano</span>
              </Button>
            </a>

            <Button
              variant="outline"
              size="lg"
              leftIcon={<Smartphone className="w-4 h-4 text-teal-600" />}
              onClick={onGoToPortalDemo}
              className="w-full sm:w-auto text-sm px-6 py-3.5 border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/60"
            >
              <span>Ver Diário no Celular</span>
            </Button>
          </div>

          {/* Selos de Confiança */}
          <div className="pt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-500 dark:text-slate-400 font-medium">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Fluxo adaptado por profissão</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-brand-600" />
              <span>Recibos DMED e Terapêuticos</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-teal-600" />
              <span>Otimizado para iPhone e Android</span>
            </div>
          </div>

        </div>
      </section>

      {/* 3. Adaptação Inteligente por Profissão */}
      <section id="especialidades" className="py-16 bg-white dark:bg-slate-900 border-t border-slate-200/70 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <Badge variant="brand">Plataforma Inteligente</Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              O sistema fala a língua da sua prática
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Escolha sua especialidade na contratação e toda a estrutura clínica se molda automaticamente para a sua rotina.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Psiquiatria */}
            <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Psiquiatria Médica</h3>
                <p className="text-xs text-slate-500 mt-1">Registro completo com suporte farmacológico</p>
              </div>
              <ul className="text-xs space-y-2 text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-200/70 dark:border-slate-700">
                <li>• Prontuário SOAP com Exame do Estado Mental e CID-10</li>
                <li>• Prescrição de psicofármacos e controle especial</li>
                <li>• Diário com checagem diária de adesão à medicação</li>
                <li>• Recibos médicos oficiais com CRM para DMED</li>
              </ul>
            </div>

            {/* Psicologia */}
            <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
                <Brain className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Psicologia Clínica</h3>
                <p className="text-xs text-slate-500 mt-1">Foco documental, escuta e combinados terapêuticos</p>
              </div>
              <ul className="text-xs space-y-2 text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-200/70 dark:border-slate-700">
                <li>• Registro estruturado em Demanda, Observação e Intervenção</li>
                <li>• Sem campos médicos de prescrição medicamentosa</li>
                <li>• Diário focado em pensamentos, gatilhos e combinados</li>
                <li>• Recibos em PDF com CRP prontos para declaração</li>
              </ul>
            </div>

            {/* Terapia Comportamental */}
            <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Terapia Comportamental</h3>
                <p className="text-xs text-slate-500 mt-1">Análise funcional prática e acompanhamento de hábitos</p>
              </div>
              <ul className="text-xs space-y-2 text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-200/70 dark:border-slate-700">
                <li>• Ficha de Antecedentes, Comportamento, Função e Ação</li>
                <li>• Interface voltada para clientes, atendimentos e metas</li>
                <li>• Diário com checklist rápido de hábitos e rotina</li>
                <li>• Recibos simples de prestação de atendimento</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Mega Destaque: DIÁRIO DE EMOÇÕES DO PACIENTE */}
      <section id="diario" className="py-20 bg-gradient-to-b from-teal-50/50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900 border-y border-slate-200/60 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <Badge variant="brand" size="lg">Diferencial Central</Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Diário de Emoções Personalizável
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Seu paciente escolhe temas visuais próprios, registra tudo em poucos toques no celular e você recebe um resumo emocional instantâneo na tela de atendimento antes mesmo de iniciar a sessão.
            </p>
          </div>

          {/* Os 3 Perfis de Idade */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* 1. Infantil (Kids) */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border-2 border-amber-300 dark:border-amber-900/60 shadow-lg shadow-amber-500/5 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 flex items-center justify-center text-2xl shadow-inner">
                🦁
              </div>
              <div>
                <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                  Infantil (5 a 11 anos)
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                  Perfil Kids
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Temas Safári, Bosque, Galáxia e Reino com 5 mascotes interativos, sensações do corpo, companhias e vitórias diárias em 1 toque.
              </p>
              <ul className="text-xs space-y-2 text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Identificação lúdica de somatizações</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Cadastro completo com dados dos responsáveis</span>
                </li>
              </ul>
            </div>

            {/* 2. Jovem (Teen) */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border-2 border-indigo-300 dark:border-indigo-900/60 shadow-lg shadow-indigo-500/5 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center text-2xl shadow-inner">
                ⚡
              </div>
              <div>
                <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider">
                  Adolescentes (12 a 18 anos)
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                  Perfil Teen
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Temas Cyber Neon, Oceano Synth, Terminal, Sunset e Claro Indie. Registra bateria social, energia física, tempo de tela e foco.
              </p>
              <ul className="text-xs space-y-2 text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span>Check-in rápido sem linguagem infantilizada</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span>Tags de pressão escolar e rotina digital</span>
                </li>
              </ul>
            </div>

            {/* 3. Adulto */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border-2 border-teal-300 dark:border-teal-900/60 shadow-lg shadow-teal-500/5 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center text-2xl shadow-inner">
                🌿
              </div>
              <div>
                <span className="text-[11px] font-bold text-teal-700 dark:text-teal-400 uppercase tracking-wider">
                  Adultos e Idosos
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                  Perfil Adulto
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Temas Zen Sálvia, Oceano, Pôr do Sol, Lavanda e Noturno. Monitora ansiedade, estresse, energia, alimentação, sono e sintomas físicos.
              </p>
              <ul className="text-xs space-y-2 text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                  <span>Alertas automáticos de humor crítico</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                  <span>Inserção direta do relato na evolução clínica</span>
                </li>
              </ul>
            </div>

          </div>

          {/* Banner de Ação para o Diário */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
            <div className="space-y-1 text-center md:text-left">
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                Teste os temas e perfis do Diário agora mesmo
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Interface responsiva preparada para computadores, tablets e iPhones com Ilha Dinâmica.
              </p>
            </div>

            <Button
              variant="primary"
              size="md"
              leftIcon={<Palette className="w-4 h-4" />}
              onClick={onGoToPortalDemo}
              className="text-xs font-bold px-6 shadow-md shadow-brand-500/20"
            >
              <span>Abrir Demonstração do Diário</span>
            </Button>
          </div>

        </div>
      </section>

      {/* 4.5 Diferencial: Copiloto de Atendimento (AI Clinical Scribe) */}
      <section id="copiloto" className="py-20 bg-gradient-to-b from-slate-50 via-indigo-50/40 to-white dark:from-slate-900 dark:via-indigo-950/20 dark:to-slate-950 border-b border-slate-200/70 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">

          <div className="text-center max-w-3xl mx-auto space-y-4">
            <Badge variant="brand" size="lg">Copiloto de Atendimento</Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Atenção total ao paciente, zero digitação durante a sessão
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Seu assistente clínico escuta a conversa no consultório presencial ou no teleatendimento, guarda a transcrição completa e entrega um resumo organizado com tudo que importa para não depender apenas da memória.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Mic className="w-5 h-5" />
                </div>
                <div className="w-11 h-11 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                  <Monitor className="w-5 h-5" />
                </div>
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Presencial e Teleatendimento
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  Captação contínua pelo microfone no consultório ou mixando sua voz com o áudio da videochamada online.
                </p>
              </div>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>Escuta ativa preparada para sessões longas</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>Transcrição ao vivo com identificação das falas</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>Pausa, retomada e revisão livre antes de salvar</span>
                </li>
              </ul>
            </div>

            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                <ListChecks className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Resumo em 6 Etapas
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  A conversa transcrita vira um roteiro estruturado cobrindo cada momento importante do encontro.
                </p>
              </div>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                  <span>Abertura, queixas, emoções e intervenções</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                  <span>Combinados práticos, medicações e riscos</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                  <span>Pontos de atenção para o próximo encontro</span>
                </li>
              </ul>
            </div>

            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Padronizado para Cada Área
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  Gera o prontuário técnico fiel ao método de cada profissão com proteção e consentimento LGPD.
                </p>
              </div>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Psiquiatria em padrão SOAP e CID clínico</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Psicologia documental e Terapia funcional</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Descarte automático do áudio após transcrever</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-indigo-200/80 dark:border-indigo-900/50 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
            <div className="space-y-1 text-center md:text-left">
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                Tenha o registro completo de cada atendimento no prontuário
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Entre em qualquer um dos 3 consultórios modelo para testar o Copiloto de Atendimento em ação.
              </p>
            </div>

            <Button
              variant="primary"
              size="md"
              leftIcon={<Sparkles className="w-4 h-4" />}
              onClick={onGoToLogin}
              className="text-xs font-bold px-6 shadow-md shadow-brand-500/20"
            >
              <span>Testar Copiloto no Sistema</span>
            </Button>
          </div>

        </div>
      </section>

      {/* 5. Recursos da Plataforma */}
      <section id="recursos" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <Badge variant="brand">Gestão Completa</Badge>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Tudo que o consultório solo precisa em uma tela limpa
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Menos cliques operacionais e mais foco no acompanhamento do seu paciente.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm hover:border-brand-300 transition-all">
            <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/50 text-brand-600 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Agenda em 4 Modos
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Kanban, Diário, Semanal e Mensal com botão de atendimento direto, cadastro rápido de novos nomes e Google Agenda opcional.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm hover:border-brand-300 transition-all">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Financeiro e Previsão
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Projeção automática de receita futura da agenda, visão anual mês a mês, botão ocultar valores, cobrança WhatsApp e recibos em PDF.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm hover:border-brand-300 transition-all">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Resumo na Consulta
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Ao iniciar o atendimento, visualize o resumo do Diário de Emoções, gatilhos, média de humor e acesse o histórico completo sem sair da sessão.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm hover:border-brand-300 transition-all">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center">
              <Camera className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Módulos Opcionais
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Ative quando precisar: transcrição de consulta por áudio com Inteligência Artificial e digitalização de fichas físicas no Google Drive.
            </p>
          </div>

        </div>

      </section>

      {/* 6. Tabela de Planos por Categoria Profissional */}
      <section id="planos" className="py-20 bg-slate-100/70 dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <Badge variant="brand">Planos por Profissão</Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Valores ajustados à realidade de cada atuação
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Selecione a sua especialidade para configurar o ambiente certo para o seu consultório.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
            
            {/* Plano 1: Terapia Comportamental */}
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-amber-200 dark:border-amber-900/50 shadow-sm flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-2.5 py-1 rounded-full">
                    Comportamental
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {SPECIALTY_CONFIGS.terapia.nomePlano}
                </h3>
                <p className="text-xs text-slate-500">
                  Ideal para terapeutas comportamentais com foco em hábitos, rotina e análise funcional.
                </p>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-black text-slate-900 dark:text-white font-mono">
                    R$ {SPECIALTY_CONFIGS.terapia.precoMensal}
                  </span>
                  <span className="text-xs text-slate-400">por mês</span>
                </div>

                <ul className="text-xs space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Clientes ilimitados com 3 visões</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Ficha de Análise Funcional e Plano de Ação</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Diário de Emoções com checklists de práticas</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Agenda 4 modos e Financeiro com recibo</span>
                  </li>
                </ul>
              </div>

              <Button
                variant="outline"
                size="md"
                onClick={() => handleEscolherPlano('terapia')}
                className="w-full justify-center text-xs font-bold border-amber-300 hover:bg-amber-50 dark:border-amber-800 dark:hover:bg-amber-950/40"
              >
                <span>Contratar Terapia Comportamental</span>
              </Button>
            </div>

            {/* Plano 2: Psicologia Clínica (Destaque) */}
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border-2 border-brand-500 shadow-xl shadow-brand-500/10 flex flex-col justify-between space-y-6 relative">
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-brand-600 text-white text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-sm">
                Mais Escolhido
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/50 px-2.5 py-1 rounded-full">
                    CRP Ativo
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {SPECIALTY_CONFIGS.psicologia.nomePlano}
                </h3>
                <p className="text-xs text-slate-500">
                  Desenhado para psicólogos clínicos com registro documental alinhado ao CRP.
                </p>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-black text-brand-600 dark:text-brand-400 font-mono">
                    R$ {SPECIALTY_CONFIGS.psicologia.precoMensal}
                  </span>
                  <span className="text-xs text-slate-400">por mês</span>
                </div>

                <ul className="text-xs space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <li className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                    <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0" />
                    <span>Prontuário Psicológico (Demanda e Intervenção)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>Diário Kids, Teen e Adulto com temas visuais</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0" />
                    <span>Resumo emocional e combinados na tela da sessão</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0" />
                    <span>Financeiro DMED com projeção futura anual</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0" />
                    <span>Agenda 4 modos e integração Google Agenda</span>
                  </li>
                </ul>
              </div>

              <Button
                variant="primary"
                size="md"
                onClick={() => handleEscolherPlano('psicologia')}
                className="w-full justify-center text-xs font-bold shadow-md shadow-brand-500/25"
              >
                <span>Contratar Psicologia Clínica</span>
              </Button>
            </div>

            {/* Plano 3: Psiquiatria Médica */}
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-indigo-200 dark:border-indigo-900/50 shadow-sm flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 px-2.5 py-1 rounded-full">
                    Médico CRM
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {SPECIALTY_CONFIGS.psiquiatria.nomePlano}
                </h3>
                <p className="text-xs text-slate-500">
                  Completo para médicos psiquiatras com controle psicofarmacológico e SOAP.
                </p>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-black text-slate-900 dark:text-white font-mono">
                    R$ {SPECIALTY_CONFIGS.psiquiatria.precoMensal}
                  </span>
                  <span className="text-xs text-slate-400">por mês</span>
                </div>

                <ul className="text-xs space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <li className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span>Prontuário Médico SOAP com Exame Psíquico e CID-10</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span>Prescrição de psicofármacos e Portaria 344</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span>Diário com adesão medicamentosa e alertas críticos</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span>Financeiro DMED completo e projeção 2027</span>
                  </li>
                </ul>
              </div>

              <Button
                variant="outline"
                size="md"
                onClick={() => handleEscolherPlano('psiquiatria')}
                className="w-full justify-center text-xs font-bold border-indigo-300 hover:bg-indigo-50 dark:border-indigo-800 dark:hover:bg-indigo-950/40"
              >
                <span>Contratar Psiquiatria Médica</span>
              </Button>
            </div>

          </div>

        </div>
      </section>

      {/* 7. Rodapé */}
      <footer className="bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 py-12 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 text-brand-600">
              <BrainJournalIcon />
            </div>
            <span className="font-bold text-slate-900 dark:text-white">NexAi-PSICO</span>
            <span>•</span>
            <span>Versão v{APP_VERSION}</span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <span>Privacidade LGPD</span>
            <span>Termos de Uso</span>
            <button
              onClick={onGoToAdmin}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              title="Acesso Master ao SaaS"
            >
              Administração SaaS
            </button>
          </div>

          <p className="text-slate-400">
            © {new Date().getFullYear()} NexAi Tecnologia. Todos os direitos reservados.
          </p>

        </div>
      </footer>

    </div>
  );
};
