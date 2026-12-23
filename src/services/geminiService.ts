import { ConteudoClinicoSOAP, ModalidadeAtendimento, ResumoAtendimentoOrganizado, SpecialtyType } from '../types';
import { getSpecialtyConfig } from '../config/specialtyConfig';

export interface GeminiSOAPResponse extends ConteudoClinicoSOAP {
  transcricaoDetectada?: string;
  processadoPor?: 'gemini' | 'estruturacao_transcricao' | 'simulacao_demo';
}

export const SYSTEM_PROMPT_PSIQUIATRIA = `
Você é um assistente médico sênior especializado em documentação psiquiátrica clínica no Brasil.
Sua função é analisar o áudio ou a transcrição completa da consulta e produzir uma evolução clínica formal no padrão SOAP e um resumo organizado por etapas.
`;

function resolveSpecialtyType(especialidadeOuTipo?: string): SpecialtyType {
  const val = (especialidadeOuTipo || '').toLowerCase();
  if (val === 'terapia' || val.includes('comportamental') || val.includes('terap')) return 'terapia';
  if (val === 'psicologia' || val.includes('psico')) return 'psicologia';
  return 'psiquiatria';
}

function cleanJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  }
  return trimmed;
}

export function buildClinicalPrompt(
  specialty: SpecialtyType,
  modalidade: ModalidadeAtendimento,
  pacienteNome?: string
): string {
  const cfg = getSpecialtyConfig(specialty);
  const modLabel = modalidade === 'teleatendimento' ? 'Teleatendimento online' : 'Atendimento presencial em consultório';

  const instrucaoEspecialidade =
    specialty === 'psiquiatria'
      ? `Atue como assistente médico psiquiátrico sênior no padrão SOAP (CID-10 ou CID-11):
- "subjetivo": Relato clínico, queixa principal, sono, apetite, sintomas e adesão medicamentosa.
- "objetivo": Exame do Estado Mental (EEM): aparência, contato, humor, afeto, pensamento, psicomotricidade e juízo crítico.
- "avaliacao": Hipótese diagnóstica com código CID-10/CID-11 provável e análise clínica evolutiva.
- "planoTerapeutico": Condutas clínicas, prescrições ou ajustes farmacológicos, higiene do sono e retorno.
- "medicacoesPrescritas": Lista apenas medicações explicitamente mencionadas no atendimento; caso contrário, array vazio [].`
      : specialty === 'psicologia'
      ? `Atue como assistente clínico de Psicologia (registro documental psicológico CFP, sem prescrição médica):
- "subjetivo": [D] Demanda e Relato da Sessão (temas trazidos, vivências da semana, conflitos e afetos expressos).
- "objetivo": [O] Observação Clínica (postura, expressão emocional, envolvimento e recursos percebidos).
- "avaliacao": [I] Intervenção e Análise Psicológica (leitura clínica, técnicas aplicadas e elaboração simbólica ou cognitiva).
- "planoTerapeutico": [C] Encaminhamentos e Combinados (reflexões, combinados entre sessões e continuidade).
- "medicacoesPrescritas": SEMPRE retorne []. Psicologia não prescreve fármacos.`
      : `Atue como assistente especializado em Terapia Comportamental e Análise Funcional (sem prescrição médica):
- "subjetivo": [A] Situação e Antecedentes (contextos, gatilhos ambientais e eventos que antecederam os comportamentos).
- "objetivo": [C] Comportamentos Observados (respostas relatadas, frequência de hábitos, esquivas e enfrentamentos).
- "avaliacao": [F] Análise Funcional e Objetivo (função do comportamento, contingências reforçadoras e foco comportamental).
- "planoTerapeutico": [P] Plano de Ação e Rotina (metas práticas mensuráveis da semana, ajustes de rotina e próximo encontro).
- "medicacoesPrescritas": SEMPRE retorne []. Terapia comportamental não prescreve fármacos.`;

  return `
Você é um copiloto clínico especializado em saúde mental para o sistema NexAi-PSICO.
Contexto: ${cfg.nomePlano} • Modalidade: ${modLabel} • ${cfg.termoAtendidoSingular}: ${pacienteNome || cfg.termoAtendidoSingular}.

${instrucaoEspecialidade}

Além dos campos técnicos acima, gere obrigatoriamente "resumoOrganizado" passando de forma clara e fiel por TODAS as 6 partes do atendimento, sem inventar fatos que não estejam na conversa:
1. "aberturaContextualizacao": Como iniciou o encontro e contexto imediato trazido.
2. "principaisQueixasRelatos": Síntese dos acontecimentos, queixas e temas centrais narrados durante toda a conversa.
3. "estadoEmocionalComportamental": Emoções predominantes, padrões de sono, energia, ansiedade ou comportamentos observados.
4. "intervencoesAbordadas": O que o profissional trabalhou, orientou, questionou ou aplicou ao longo do atendimento.
5. "encaminhamentosCombinados": Combinados práticos, metas, prescrições (se psiquiatria) ou exercícios definidos até a próxima sessão.
6. "pontosAtencaoProximoEncontro": Pontos sensíveis, riscos ou tópicos para acompanhar no próximo encontro.

Retorne APENAS um JSON válido com esta estrutura exata:
{
  "subjetivo": "...",
  "objetivo": "...",
  "avaliacao": "...",
  "planoTerapeutico": "...",
  "medicacoesPrescritas": [],
  "alertasRisco": "Identificação de riscos clínicos (ou 'Nenhum alerta crítico identificado na sessão')",
  "transcricaoDetectada": "Transcrição completa e organizada da conversa em português, separando falas quando identificável",
  "resumoOrganizado": {
    "aberturaContextualizacao": "...",
    "principaisQueixasRelatos": "...",
    "estadoEmocionalComportamental": "...",
    "intervencoesAbordadas": "...",
    "encaminhamentosCombinados": "...",
    "pontosAtencaoProximoEncontro": "..."
  }
}
`.trim();
}

export const SAAS_AI_ENDPOINT_KEY = 'nexai_saas_ai_endpoint';
export const SAAS_MASTER_GEMINI_KEY = 'nexai_saas_master_gemini_key';

export interface SaasAiStatus {
  ativo: boolean;
  modo: 'cloud_function' | 'chave_plataforma' | 'indisponivel';
  label: string;
}

export function getSaasAiEndpoint(): string {
  const saved = localStorage.getItem(SAAS_AI_ENDPOINT_KEY)?.trim() || '';
  const envUrl = (import.meta.env.VITE_BACKEND_API_URL || '').trim();
  const candidate = saved || envUrl;
  if (!candidate || !/^https?:\/\//i.test(candidate)) return '';
  // Ignora localhost quando a aplicação estiver rodando em domínio público
  if (
    typeof window !== 'undefined' &&
    !/localhost|127\.0\.0\.1/i.test(window.location.hostname) &&
    /localhost|127\.0\.0\.1/i.test(candidate)
  ) {
    return '';
  }
  return candidate.replace(/\/+$/, '');
}

export function getGeminiApiKey(): string | undefined {
  return (
    localStorage.getItem(SAAS_MASTER_GEMINI_KEY)?.trim() ||
    import.meta.env.VITE_GEMINI_API_KEY?.trim() ||
    undefined
  );
}

export function getSaasAiStatus(): SaasAiStatus {
  if (getSaasAiEndpoint()) {
    return { ativo: true, modo: 'cloud_function', label: 'Cloud Function Ativa' };
  }
  if (getGeminiApiKey()) {
    return { ativo: true, modo: 'chave_plataforma', label: 'IA da Plataforma Ativa' };
  }
  return { ativo: false, modo: 'indisponivel', label: 'IA em Standby' };
}

function getRequestAuth(apiKeyOrToken: string): { urlParam: string; headers: Record<string, string> } {
  const cleanKey = apiKeyOrToken.trim();
  if (cleanKey.startsWith('AQ.') || cleanKey.startsWith('ya29.')) {
    return {
      urlParam: '',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${cleanKey}`,
      },
    };
  }
  return {
    urlParam: `?key=${cleanKey}`,
    headers: {
      'Content-Type': 'application/json',
    },
  };
}

const GEMINI_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-1.5-flash',
  'gemini-1.5-flash-latest',
  'gemini-1.5-pro',
];

/**
 * Descobre o melhor modelo disponível ou testa a conexão
 */
export async function testarConexaoGemini(
  apiKeyOrToken: string
): Promise<{ sucesso: boolean; mensagem: string; modeloUsado?: string }> {
  if (!apiKeyOrToken || apiKeyOrToken.trim() === '') {
    return { sucesso: false, mensagem: 'A chave da API ou Token está em branco.' };
  }

  const { urlParam, headers } = getRequestAuth(apiKeyOrToken);
  let ultimoErro = '';

  for (const modelo of GEMINI_MODELS) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent${urlParam}`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            contents: [{ parts: [{ text: 'Responda apenas com a palavra CONECTADO' }] }],
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const texto = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        return {
          sucesso: true,
          mensagem: `Conexão bem-sucedida com ${modelo}! Resposta: "${texto.trim()}"`,
          modeloUsado: modelo,
        };
      } else {
        const errData = await response.json().catch(() => ({}));
        ultimoErro = errData.error?.message || response.statusText;
      }
    } catch (e: any) {
      ultimoErro = e.message;
    }
  }

  try {
    const listResp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models${urlParam}`, { headers });
    if (listResp.ok) {
      const listData = await listResp.json();
      const disponiveis = listData.models?.map((m: any) => m.name.replace('models/', '')).join(', ');
      return {
        sucesso: false,
        mensagem: `Nenhum dos modelos padrão respondeu. Modelos ativos na sua conta: ${disponiveis || 'Nenhum'}`,
      };
    }
  } catch {
    // ignore
  }

  return {
    sucesso: false,
    mensagem: `Falha na conexão: ${ultimoErro || 'Erro desconhecido'}`,
  };
}

/**
 * Converte Blob de áudio para Base64
 */
export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = ((reader.result as string) || '').split(',')[1] || '';
      resolve(base64String);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Transcreve um bloco individual de áudio (chunk) com Gemini para suportar sessões longas sem estourar payload.
 */
export async function transcreverAudioChunkComGemini(
  audioBlob: Blob,
  specialty: SpecialtyType,
  modalidade: ModalidadeAtendimento,
  trechoNumero: number
): Promise<string | null> {
  if (audioBlob.size < 1500) return null;

  const base64Audio = await blobToBase64(audioBlob);
  const mimeType = audioBlob.type || 'audio/webm';

  // Prioridade 1: Backend centralizado do SaaS (Cloud Function com chave paga protegida)
  const endpoint = getSaasAiEndpoint();
  if (endpoint) {
    try {
      const resp = await fetch(`${endpoint}/transcreverTrechoConsulta`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: base64Audio,
          mimeType,
          specialty,
          modalidade,
          trechoNumero,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.transcricao) return String(data.transcricao).trim();
      }
    } catch (err) {
      console.warn('Cloud Function de transcrição indisponível, tentando chave central:', err);
    }
  }

  // Prioridade 2: Chave centralizada da plataforma SaaS
  const apiKey = getGeminiApiKey();
  if (!apiKey || apiKey.trim() === '') return null;

  const cfg = getSpecialtyConfig(specialty);
  const { urlParam, headers } = getRequestAuth(apiKey);

  for (const modelo of GEMINI_MODELS) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent${urlParam}`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Transcreva literalmente em português do Brasil este trecho (#${trechoNumero}) de um ${
                      modalidade === 'teleatendimento' ? 'teleatendimento online' : 'atendimento presencial'
                    } na área de ${cfg.nomePlano}. Sempre que possível identifique as falas como [Profissional]: e [${cfg.termoAtendidoSingular}]:. Não invente falas se houver apenas silêncio.`,
                  },
                  {
                    inline_data: {
                      mime_type: mimeType,
                      data: base64Audio,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.1,
            },
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const texto = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (texto) return texto;
      }
    } catch {
      // tenta próximo modelo
    }
  }
  return null;
}

/**
 * Organiza localmente uma transcrição já capturada ao vivo (quando não há API Gemini configurada)
 */
function organizarTranscricaoLocalmente(
  transcricao: string,
  pacienteNome: string | undefined,
  specialty: SpecialtyType,
  modalidade: ModalidadeAtendimento
): GeminiSOAPResponse {
  const linhas = transcricao
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const total = linhas.length;
  const inicio = linhas.slice(0, Math.max(1, Math.ceil(total * 0.2))).join('\n');
  const meio = linhas.slice(Math.max(1, Math.ceil(total * 0.2)), Math.max(2, Math.ceil(total * 0.7))).join('\n') || inicio;
  const fim = linhas.slice(Math.max(1, Math.ceil(total * 0.7))).join('\n') || meio;

  const textoLower = transcricao.toLowerCase();
  const riscoDetectado =
    /suicid|autoexterm|automutil|me matar|não aguento viver|sem saída|desesper/.test(textoLower)
      ? 'ATENÇÃO: Termos sensíveis de sofrimento ou risco detectados na transcrição. Revisar prioridade clínica.'
      : 'Nenhum alerta crítico identificado automaticamente na transcrição.';

  const modLabel = modalidade === 'teleatendimento' ? 'teleatendimento' : 'atendimento presencial';
  const nome = pacienteNome || getSpecialtyConfig(specialty).termoAtendidoSingular;

  const resumoOrganizado: ResumoAtendimentoOrganizado = {
    aberturaContextualizacao: `Registro obtido via ${modLabel} com ${nome}. Contexto inicial: ${inicio}`,
    principaisQueixasRelatos: meio,
    estadoEmocionalComportamental: `Observado durante a escuta contínua ao longo de ${total} bloco(s) de fala capturados.`,
    intervencoesAbordadas: `Pontos trabalhados e dialogados na condução clínica: ${meio}`,
    encaminhamentosCombinados: `Síntese final e combinados capturados: ${fim}`,
    pontosAtencaoProximoEncontro: `${riscoDetectado} Revisar evolução dos temas narrados nesta transcrição.`,
  };

  if (specialty === 'psicologia') {
    return {
      subjetivo: `Relato capturado no ${modLabel} com ${nome}:\n${inicio}\n${meio}`,
      objetivo: `Comunicação registrada integralmente na escuta da sessão (${total} segmentos).`,
      avaliacao: `Análise preliminar baseada na transcrição da sessão:\n${meio}`,
      planoTerapeutico: `Combinados e fechamento da sessão:\n${fim}`,
      medicacoesPrescritas: [],
      alertasRisco: riscoDetectado,
      transcricaoDetectada: transcricao,
      resumoOrganizado,
      processadoPor: 'estruturacao_transcricao',
    };
  }

  if (specialty === 'terapia') {
    return {
      subjetivo: `Antecedentes e situação narrada no ${modLabel} com ${nome}:\n${inicio}`,
      objetivo: `Comportamentos e respostas relatados durante o atendimento:\n${meio}`,
      avaliacao: `Base para análise funcional extraída da conversa:\n${meio}`,
      planoTerapeutico: `Plano de ação e rotina estruturados ao final:\n${fim}`,
      medicacoesPrescritas: [],
      alertasRisco: riscoDetectado,
      transcricaoDetectada: transcricao,
      resumoOrganizado,
      processadoPor: 'estruturacao_transcricao',
    };
  }

  return {
    subjetivo: `Relato do paciente em ${modLabel} (${nome}):\n${inicio}\n${meio}`,
    objetivo: `Discurso e interação acompanhados durante a consulta em ${total} trechos capturados.`,
    avaliacao: `Síntese clínica preliminar baseada na conversa transcrita:\n${meio}`,
    planoTerapeutico: `Condutas e orientações de encerramento:\n${fim}`,
    medicacoesPrescritas: [],
    alertasRisco: riscoDetectado,
    transcricaoDetectada: transcricao,
    resumoOrganizado,
    processadoPor: 'estruturacao_transcricao',
  };
}

/**
 * Fallback demonstrativo adaptado para cada uma das 3 profissões
 */
function gerarDemonstracaoPorEspecialidade(
  pacienteNome: string | undefined,
  specialty: SpecialtyType,
  modalidade: ModalidadeAtendimento
): GeminiSOAPResponse {
  const nome = pacienteNome || getSpecialtyConfig(specialty).termoAtendidoSingular;
  const modTexto = modalidade === 'teleatendimento' ? 'teleatendimento online' : 'atendimento presencial';

  if (specialty === 'psicologia') {
    return {
      subjetivo: `${nome} comparece em ${modTexto} relatando sobrecarga emocional no ambiente de trabalho e dificuldade para impor limites nas demandas da semana. Mencionou melhora parcial após aplicar o exercício reflexivo combinado na última sessão.`,
      objetivo: 'Postura colaborativa, expressão emocional aberta com momentos de emoção contida ao narrar conflitos familiares, discurso organizado e boa capacidade de autorreflexão.',
      avaliacao: 'Demandas associadas a estresse ocupacional e ansiedade antecipatória. Boa resposta ao acolhimento e às técnicas de reestruturação cognitiva.',
      planoTerapeutico: '1. Manter o registro semanal de situações desencadeadoras no Diário.\n2. Praticar comunicação assertiva em pelo menos duas situações de rotina.\n3. Retomar o tema de autonomia familiar na próxima sessão.',
      medicacoesPrescritas: [],
      alertasRisco: 'Nenhum alerta crítico de risco identificado nesta sessão.',
      transcricaoDetectada: `[MODO: ${modTexto.toUpperCase()}]\n[Profissional]: Como você se sentiu ao longo desta semana após o último combinado?\n[${nome}]: Comecei bem na segunda e na terça, mas na quinta senti muita pressão no trabalho e acabei assumindo tarefas além do meu limite.\n[Profissional]: E quando percebeu essa sobrecarga, o que conseguiu fazer diferente?\n[${nome}]: Consegui respirar fundo, pausar por dez minutos e anotar no meu diário para não explodir na reunião.`,
      resumoOrganizado: {
        aberturaContextualizacao: `Abertura em ${modTexto} acolhendo o relato sobre os primeiros dias da semana e a rotina profissional.`,
        principaisQueixasRelatos: 'Sobrecarga no trabalho na quinta-feira, dificuldade em recusar demandas extras e cansaço emocional acumulado.',
        estadoEmocionalComportamental: 'Oscilação leve para ansiedade diante de pressão externa, com recurso preservado de autorregulação emocional.',
        intervencoesAbordadas: 'Validação emocional, exploração de crenças ligadas à necessidade de aprovação e reforço de limites saudáveis.',
        encaminhamentosCombinados: 'Manter anotações no Diário nos dias críticos e praticar posicionamento assertivo antes de aceitar novas demandas.',
        pontosAtencaoProximoEncontro: 'Verificar adesão às pausas programadas e impacto nas relações profissionais e familiares.',
      },
      processadoPor: 'simulacao_demo',
    };
  }

  if (specialty === 'terapia') {
    return {
      subjetivo: `Em ${modTexto}, ${nome} apresentou os registros de rotina matinal e episódios de procrastinação no final da tarde ligados ao uso prolongado de telas após jornadas cansativas.`,
      objetivo: 'Cumpriu 4 dos 6 combinados semanais. Demonstrou engajamento ativo na identificação de gatilhos ambientais e aderiu bem à caminhada leve em 3 dias.',
      avaliacao: 'Comportamento de esquiva mantido por alívio imediato ao postergar tarefas complexas. Resposta positiva ao fracionamento de metas e reforço imediato.',
      planoTerapeutico: '1. Aplicar blocos de 20 minutos para tarefas de maior atrito.\n2. Deixar o celular fora do quarto 45 minutos antes de dormir.\n3. Registrar diariamente no app o cumprimento da rotina matinal.',
      medicacoesPrescritas: [],
      alertasRisco: 'Sem alertas críticos. Adesão positiva às metas comportamentais.',
      transcricaoDetectada: `[MODO: ${modTexto.toUpperCase()}]\n[Profissional]: Vamos revisar as metas da semana: como foi a rotina pela manhã e os momentos de esquiva à tarde?\n[${nome}]: De manhã funcionou quatro dias seguidos, mas depois das 17h eu caía no celular para fugir dos relatórios pendentes.\n[Profissional]: Excelente perceber esse padrão. Vamos quebrar o relatório em blocos curtos de 20 minutos com pausa estruturada logo após.`,
      resumoOrganizado: {
        aberturaContextualizacao: `Revisão inicial do cumprimento dos combinados semanais durante ${modTexto}.`,
        principaisQueixasRelatos: 'Procrastinação vespertina após as 17h com fuga para o celular diante de atividades extensas.',
        estadoEmocionalComportamental: 'Energia estável pela manhã e queda de foco no fim do dia, com boa motivação para ajustes práticos.',
        intervencoesAbordadas: 'Mapeamento de antecedentes (cansaço + tarefa longa), análise funcional da esquiva e modelagem de metas em microblocos.',
        encaminhamentosCombinados: 'Protocolo 20/5 de foco no fim da tarde e higiene noturna sem telas 45 minutos antes de deitar.',
        pontosAtencaoProximoEncontro: 'Medir taxa de conclusão da nova rotina matinal e redução do tempo de tela noturno.',
      },
      processadoPor: 'simulacao_demo',
    };
  }

  return {
    subjetivo: `${nome} comparece em ${modTexto} para acompanhamento psiquiátrico. Relata estabilização progressiva do sono após manutenção da dose matinal, nega efeitos colaterais gastrointestinais ou sedação diurna, mantendo leve apreensão frente a demandas pontuais.`,
    objetivo: 'Lúcido, orientado no tempo e no espaço. Humor predominantemente eutímico, afeto congruente e modulado, discurso coerente, psicomotricidade preservada, sem alterações sensoperceptivas e juízo crítico íntegro.',
    avaliacao: 'F33.1 / F41.1 — Evolução favorável sob terapêutica atual, com resposta clínica consistente no ciclo sono-vigília.',
    planoTerapeutico: '1. Manter esquema farmacológico vigente sem alteração de dose.\n2. Reforçar higiene do sono e prática regular de atividade física.\n3. Renovar receita de controle especial para 60 dias.\n4. Retorno clínico programado em 60 dias.',
    medicacoesPrescritas: [
      {
        nome: 'Oxalato de Escitalopram',
        dosagem: '15mg',
        posologia: '1 comprimido pela manhã após o café',
        controlada: true,
        usoContinuo: true,
      },
    ],
    alertasRisco: 'Sem alertas de risco agudo. Nega ideação autolítica.',
    transcricaoDetectada: `[MODO: ${modTexto.toUpperCase()}]\n[Profissional]: Como esteve o sono e a tolerância à medicação desde a última consulta?\n[${nome}]: Dormi bem quase todas as noites, sem enjoos e sem sonolência de manhã. Só senti um pouco mais de agitação antes de uma viagem.\n[Profissional]: Ótimo sinal de estabilidade. Vamos manter a dose atual, renovar a receita para 60 dias e acompanhar seus registros no diário.`,
    resumoOrganizado: {
      aberturaContextualizacao: `Consulta de acompanhamento em ${modTexto} avaliando resposta terapêutica das últimas semanas.`,
      principaisQueixasRelatos: 'Sono consolidado e boa tolerabilidade à medicação, com leve ansiedade situacional antes de compromisso de viagem.',
      estadoEmocionalComportamental: 'Humor estável, contato adequado, cognição preservada e boa adesão ao tratamento medicamentoso.',
      intervencoesAbordadas: 'Avaliação do Exame do Estado Mental, checagem de efeitos adversos e orientação sobre regulação pré-eventos estressores.',
      encaminhamentosCombinados: 'Manutenção de Escitalopram 15mg/dia, renovação de receita para 60 dias e monitoramento contínuo via Diário.',
      pontosAtencaoProximoEncontro: 'Reavaliar manutenção da estabilidade clínica e qualidade do sono no retorno de 60 dias.',
    },
    processadoPor: 'simulacao_demo',
  };
}

export interface ProcessarAtendimentoOptions {
  transcricaoPrevia?: string;
  modalidade?: ModalidadeAtendimento;
  permitirFallbackDemo?: boolean;
}

/**
 * Processa o áudio e/ou transcrição da sessão inteira com Gemini adaptado aos 3 tipos de profissionais.
 */
export async function processarAudioComGemini(
  audioBlob: Blob | null,
  pacienteNome?: string,
  especialidade: string = 'Psiquiatria',
  options: ProcessarAtendimentoOptions = {}
): Promise<GeminiSOAPResponse> {
  const specialty = resolveSpecialtyType(especialidade);
  const modalidade = options.modalidade || 'presencial';
  const transcricaoPrevia = options.transcricaoPrevia?.trim();
  const hasAudioValido = Boolean(audioBlob && audioBlob.size > 1500 && audioBlob.size < 14 * 1024 * 1024);

  // Prioridade 1: Backend centralizado do SaaS (Cloud Function com conta paga protegida)
  const endpoint = getSaasAiEndpoint();
  if (endpoint && (transcricaoPrevia || hasAudioValido)) {
    try {
      const base64Audio = hasAudioValido && audioBlob ? await blobToBase64(audioBlob) : undefined;
      const resp = await fetch(`${endpoint}/gerarResumoConsulta`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: base64Audio,
          mimeType: audioBlob?.type || 'audio/webm',
          transcricaoPrevia,
          pacienteNome,
          specialty,
          modalidade,
        }),
      });
      if (resp.ok) {
        const parsed = (await resp.json()) as GeminiSOAPResponse;
        if (specialty !== 'psiquiatria') {
          parsed.medicacoesPrescritas = [];
        }
        if (
          transcricaoPrevia &&
          (!parsed.transcricaoDetectada || parsed.transcricaoDetectada.length < transcricaoPrevia.length * 0.5)
        ) {
          parsed.transcricaoDetectada = transcricaoPrevia;
        }
        parsed.processadoPor = 'gemini';
        return parsed;
      }
    } catch (err) {
      console.warn('Cloud Function de resumo indisponível, tentando chave central:', err);
    }
  }

  // Prioridade 2: Chave centralizada da plataforma SaaS
  const apiKey = getGeminiApiKey();

  const promptPrincipal = buildClinicalPrompt(specialty, modalidade, pacienteNome);

  if (apiKey && apiKey.trim() !== '') {
    const { urlParam, headers } = getRequestAuth(apiKey);

    for (const modelo of GEMINI_MODELS) {
      try {
        const parts: any[] = [{ text: promptPrincipal }];

        if (transcricaoPrevia) {
          parts.push({
            text: `TRANSCRIÇÃO CAPTURADA DURANTE A SESSÃO:\n"""\n${transcricaoPrevia}\n"""`,
          });
        }

        if (hasAudioValido && audioBlob) {
          const base64Audio = await blobToBase64(audioBlob);
          parts.push({
            inline_data: {
              mime_type: audioBlob.type || 'audio/webm',
              data: base64Audio,
            },
          });
        }

        parts.push({
          text: transcricaoPrevia
            ? 'Analise a transcrição integral (e o áudio, se anexo) para preencher os 4 blocos da especialidade e todas as 6 partes do resumoOrganizado em JSON.'
            : 'Analise este áudio clínico e produza a transcrição, os 4 blocos da especialidade e todas as 6 partes do resumoOrganizado em JSON.',
        });

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent${urlParam}`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: {
                response_mime_type: 'application/json',
                temperature: 0.2,
              },
            }),
          }
        );

        if (response.ok) {
          const data = await response.json();
          const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (textResponse) {
            const parsed = JSON.parse(cleanJsonText(textResponse)) as GeminiSOAPResponse;
            if (specialty !== 'psiquiatria') {
              parsed.medicacoesPrescritas = [];
            }
            if (transcricaoPrevia && (!parsed.transcricaoDetectada || parsed.transcricaoDetectada.length < transcricaoPrevia.length * 0.5)) {
              parsed.transcricaoDetectada = transcricaoPrevia;
            }
            parsed.processadoPor = 'gemini';
            return parsed;
          }
        }
      } catch (error) {
        console.warn(`Tentativa com ${modelo} falhou, tentando próximo modelo...`, error);
      }
    }
  }

  // Se já temos transcrição capturada ao vivo da conversa real, organiza os trechos reais sem descartar o conteúdo!
  if (transcricaoPrevia && transcricaoPrevia.length > 10) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    return organizarTranscricaoLocalmente(transcricaoPrevia, pacienteNome, specialty, modalidade);
  }

  // Fallback demonstrativo para simulação rápida sem microfone / sem API Key
  await new Promise((resolve) => setTimeout(resolve, 1600));
  return gerarDemonstracaoPorEspecialidade(pacienteNome, specialty, modalidade);
}
