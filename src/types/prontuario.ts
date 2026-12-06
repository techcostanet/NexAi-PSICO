export type ModalidadeAtendimento = 'presencial' | 'teleatendimento';

export interface Medicacao {
  nome: string;
  dosagem: string;
  posologia: string;
  controlada: boolean;
  usoContinuo?: boolean;
}

export interface ResumoAtendimentoOrganizado {
  aberturaContextualizacao: string;       // 1. Abertura, contexto e estado inicial na chegada
  principaisQueixasRelatos: string;       // 2. Principais relatos, eventos da semana e demandas
  estadoEmocionalComportamental: string;  // 3. Expressão emocional, humor, sono e respostas observadas
  intervencoesAbordadas: string;          // 4. Intervenções clínicas, reflexões e técnicas aplicadas
  encaminhamentosCombinados: string;      // 5. Combinados práticos, condutas e tarefas entre sessões
  pontosAtencaoProximoEncontro: string;   // 6. Pontos de atenção, acompanhamento e foco do próximo encontro
}

export interface ConteudoClinicoSOAP {
  subjetivo: string;        // Bloco 1 (S / D / A)
  objetivo: string;         // Bloco 2 (O / O / C)
  avaliacao: string;        // Bloco 3 (A / I / F)
  planoTerapeutico: string; // Bloco 4 (P / C / P)
  medicacoesPrescritas: Medicacao[];
  alertasRisco?: string;    // Risco de suicídio, automutilação, intoxicação
  resumoOrganizado?: ResumoAtendimentoOrganizado;
}

export interface AudioMetadados {
  duracaoSegundos: number;
  modalidade?: ModalidadeAtendimento;
  consentimentoPaciente?: boolean;
  descartarAudioAposResumo?: boolean;
  audioBlobUrl?: string;
  transcricaoBruta?: string;
  resumoGeradoPorIA: boolean;
  aprovadoPeloMedico: boolean;
  editadoAposIA: boolean;
}

export interface ScanDriveMetadados {
  driveFileId: string;
  driveWebViewLink: string;
  driveDownloadLink?: string;
  nomeArquivo: string;
  quantidadePaginas: number;
  dataOriginalDocumento?: string;
  observacoes?: string;
  paginasBase64?: string[]; // Para visualização em cache local
}

export interface ProntuarioRegistro {
  id: string;
  pacienteId: string;
  profissionalId: string;
  profissionalNome: string;
  profissionalRegistro: string; // Ex: CRM/SP 123456 ou CRP 06/12345
  especialidade: 'Psiquiatria' | 'Psicologia' | 'Terapia Comportamental' | 'Clínica Geral';
  dataAtendimento: string; // ISO
  tipoRegistro: 'evolucao_ia' | 'evolucao_manual' | 'scan_historico_drive';

  conteudoClinico?: ConteudoClinicoSOAP;
  audioMetadados?: AudioMetadados;
  scanDriveMetadados?: ScanDriveMetadados;

  criadoEm: string;
  atualizadoEm: string;
}
