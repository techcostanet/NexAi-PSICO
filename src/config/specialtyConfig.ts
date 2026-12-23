export type SpecialtyType = 'psiquiatria' | 'psicologia' | 'terapia';

export interface SpecialtyUIConfig {
  id: SpecialtyType;
  nomePlano: string;
  precoMensal: number;
  subtituloLogo: string;
  nomeArea: string;
  tituloConselho: string;
  termoAtendidoSingular: string;
  termoAtendidoPlural: string;
  termoSessaoSingular: string;
  termoSessaoPlural: string;
  termoRegistroSingular: string;
  termoRegistroPlural: string;
  podePrescreverMedicacao: boolean;
  usaCidObrigatorio: boolean;
  usaDmedMedica: boolean;
  diarioMostraMedicacaoPadrao: boolean;
  diarioMostraPraticasComportamentais: boolean;
  diarioLabelPraticas: string;
  diarioPraticasLista: string[];
  evolucaoLabels: {
    titulo: string;
    bloco1Sigla: string;
    bloco1Titulo: string;
    bloco1Placeholder: string;
    bloco2Sigla: string;
    bloco2Titulo: string;
    bloco2Placeholder: string;
    bloco3Sigla: string;
    bloco3Titulo: string;
    bloco3Placeholder: string;
    bloco4Sigla: string;
    bloco4Titulo: string;
    bloco4Placeholder: string;
  };
  reciboSubtitulo: string;
  reciboRodapeLegal: string;
}

export const SPECIALTY_CONFIGS: Record<SpecialtyType, SpecialtyUIConfig> = {
  psiquiatria: {
    id: 'psiquiatria',
    nomePlano: 'Psiquiatria Médica',
    precoMensal: 149,
    subtituloLogo: 'Gestão Psiquiátrica',
    nomeArea: 'Psiquiatria',
    tituloConselho: 'CRM',
    termoAtendidoSingular: 'Paciente',
    termoAtendidoPlural: 'Pacientes',
    termoSessaoSingular: 'Consulta',
    termoSessaoPlural: 'Consultas',
    termoRegistroSingular: 'Prontuário Médico',
    termoRegistroPlural: 'Prontuários',
    podePrescreverMedicacao: true,
    usaCidObrigatorio: true,
    usaDmedMedica: true,
    diarioMostraMedicacaoPadrao: true,
    diarioMostraPraticasComportamentais: false,
    diarioLabelPraticas: 'Hábitos de Autocuidado',
    diarioPraticasLista: ['Higiene do sono', 'Caminhada leve', 'Respiração guiada', 'Redução de cafeína'],
    evolucaoLabels: {
      titulo: 'Evolução Clínica SOAP',
      bloco1Sigla: 'S',
      bloco1Titulo: 'Subjetivo (Relato do Paciente)',
      bloco1Placeholder: 'Queixa principal, humor relatado, alterações de sono, apetite e resposta medicamentosa...',
      bloco2Sigla: 'O',
      bloco2Titulo: 'Objetivo (Exame do Estado Mental)',
      bloco2Placeholder: 'Aparência, contato, humor, afeto, psicomotricidade, pensamento e sensopercepção...',
      bloco3Sigla: 'A',
      bloco3Titulo: 'Avaliação Diagnóstica (CID-10)',
      bloco3Placeholder: 'Ex: F32.1 - Episódio depressivo moderado em melhora parcial',
      bloco4Sigla: 'P',
      bloco4Titulo: 'Plano Terapêutico',
      bloco4Placeholder: 'Condutas farmacológicas, ajustes de dose, higiene do sono e data de retorno...',
    },
    reciboSubtitulo: 'RECIBO DE SERVIÇOS MÉDICOS PSIQUIÁTRICOS',
    reciboRodapeLegal: 'Documento hábil para fins de comprovação junto à Receita Federal (DMED).',
  },
  psicologia: {
    id: 'psicologia',
    nomePlano: 'Psicologia Clínica',
    precoMensal: 97,
    subtituloLogo: 'Gestão Psicológica',
    nomeArea: 'Psicologia',
    tituloConselho: 'CRP',
    termoAtendidoSingular: 'Paciente',
    termoAtendidoPlural: 'Pacientes',
    termoSessaoSingular: 'Sessão',
    termoSessaoPlural: 'Sessões',
    termoRegistroSingular: 'Prontuário Psicológico',
    termoRegistroPlural: 'Prontuários',
    podePrescreverMedicacao: false,
    usaCidObrigatorio: false,
    usaDmedMedica: true,
    diarioMostraMedicacaoPadrao: false,
    diarioMostraPraticasComportamentais: true,
    diarioLabelPraticas: 'Combinados da Sessão',
    diarioPraticasLista: [
      'Pratiquei o combinado terapêutico',
      'Observei meus pensamentos',
      'Comuniquei meus limites',
      'Pedi ajuda quando precisei',
      'Tirei uma pausa de autocuidado',
      'Respirei antes de reagir',
    ],
    evolucaoLabels: {
      titulo: 'Registro Documental Psicológico',
      bloco1Sigla: 'D',
      bloco1Titulo: 'Demanda e Relato da Sessão',
      bloco1Placeholder: 'Temas trazidos na sessão, vivências da semana, conflitos e afetos expressos...',
      bloco2Sigla: 'O',
      bloco2Titulo: 'Observação Clínica',
      bloco2Placeholder: 'Postura, expressão emocional, envolvimento na escuta e recursos emocionais observados...',
      bloco3Sigla: 'I',
      bloco3Titulo: 'Intervenção e Análise Psicológica',
      bloco3Placeholder: 'Hipótese psicológica, técnicas utilizadas e elaboração cognitiva ou simbólica...',
      bloco4Sigla: 'C',
      bloco4Titulo: 'Encaminhamentos e Combinados',
      bloco4Placeholder: 'Exercícios combinados para entre sessões, reflexões e acompanhamento sugerido...',
    },
    reciboSubtitulo: 'RECIBO DE PRESTAÇÃO DE SERVIÇOS PSICOLÓGICOS',
    reciboRodapeLegal: 'Documento válido para fins de comprovação fiscal e declaração DMED (CRP).',
  },
  terapia: {
    id: 'terapia',
    nomePlano: 'Terapia Comportamental',
    precoMensal: 79,
    subtituloLogo: 'Terapia Comportamental',
    nomeArea: 'Terapia Comportamental',
    tituloConselho: 'Registro Profissional',
    termoAtendidoSingular: 'Cliente',
    termoAtendidoPlural: 'Clientes',
    termoSessaoSingular: 'Atendimento',
    termoSessaoPlural: 'Atendimentos',
    termoRegistroSingular: 'Ficha Comportamental',
    termoRegistroPlural: 'Fichas',
    podePrescreverMedicacao: false,
    usaCidObrigatorio: false,
    usaDmedMedica: false,
    diarioMostraMedicacaoPadrao: false,
    diarioMostraPraticasComportamentais: true,
    diarioLabelPraticas: 'Práticas Comportamentais de Hoje',
    diarioPraticasLista: [
      'Rotina matinal estruturada',
      'Respiração e regulação',
      'Exposição gradual ao desafio',
      'Pausa sem telas antes de dormir',
      'Exercício físico ou caminhada',
      'Registro de hábitos cumpridos',
    ],
    evolucaoLabels: {
      titulo: 'Evolução e Análise Funcional',
      bloco1Sigla: 'A',
      bloco1Titulo: 'Situação e Antecedentes',
      bloco1Placeholder: 'Contextos, gatilhos ambientais e eventos que antecederam os comportamentos da semana...',
      bloco2Sigla: 'C',
      bloco2Titulo: 'Comportamentos Observados',
      bloco2Placeholder: 'Reações, frequência de hábitos, respostas de esquiva ou enfrentamento relatadas...',
      bloco3Sigla: 'F',
      bloco3Titulo: 'Análise Funcional e Objetivo',
      bloco3Placeholder: 'Função do comportamento, reforçadores identificados e foco comportamental atual...',
      bloco4Sigla: 'P',
      bloco4Titulo: 'Plano de Ação e Rotina',
      bloco4Placeholder: 'Metas práticas da semana, ajustes de rotina, reforço positivo e próximo atendimento...',
    },
    reciboSubtitulo: 'RECIBO DE ATENDIMENTO COMPORTAMENTAL',
    reciboRodapeLegal: 'Comprovante de prestação de serviços em Terapia Comportamental.',
  },
};

export function getSpecialtyConfig(specialty?: SpecialtyType): SpecialtyUIConfig {
  return SPECIALTY_CONFIGS[specialty || 'psiquiatria'];
}
