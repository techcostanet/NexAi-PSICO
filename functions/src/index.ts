import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { GoogleGenerativeAI } from '@google/generative-ai';

admin.initializeApp();

type SpecialtyType = 'psiquiatria' | 'psicologia' | 'terapia';
type ModalidadeAtendimento = 'presencial' | 'teleatendimento';

const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];

function resolveSpecialty(val?: string): SpecialtyType {
  const s = (val || '').toLowerCase();
  if (s === 'terapia' || s.includes('comportamental') || s.includes('terap')) return 'terapia';
  if (s === 'psicologia' || s.includes('psico')) return 'psicologia';
  return 'psiquiatria';
}

function cleanJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  }
  return trimmed;
}

function setCorsHeaders(res: functions.Response): void {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

function buildClinicalPrompt(
  specialty: SpecialtyType,
  modalidade: ModalidadeAtendimento,
  pacienteNome?: string
): string {
  const modLabel =
    modalidade === 'teleatendimento' ? 'Teleatendimento online' : 'Atendimento presencial';
  const nome = pacienteNome || (specialty === 'terapia' ? 'Cliente' : 'Paciente');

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
Você é o motor clínico central do SaaS NexAi-PSICO.
Modalidade: ${modLabel} • Pessoa atendida: ${nome}.

${instrucaoEspecialidade}

Além dos 4 blocos técnicos, gere obrigatoriamente "resumoOrganizado" passando por TODAS as 6 partes do atendimento, sem inventar fatos:
1. "aberturaContextualizacao": Como iniciou o encontro e contexto imediato trazido.
2. "principaisQueixasRelatos": Síntese dos acontecimentos, queixas e temas centrais narrados.
3. "estadoEmocionalComportamental": Emoções predominantes, padrões de sono, energia, ansiedade ou comportamentos observados.
4. "intervencoesAbordadas": O que o profissional trabalhou, orientou ou aplicou.
5. "encaminhamentosCombinados": Combinados práticos, metas, prescrições (se psiquiatria) ou exercícios até a próxima sessão.
6. "pontosAtencaoProximoEncontro": Pontos sensíveis, riscos ou tópicos para acompanhar no próximo encontro.

Retorne APENAS JSON válido:
{
  "subjetivo": "...",
  "objetivo": "...",
  "avaliacao": "...",
  "planoTerapeutico": "...",
  "medicacoesPrescritas": [],
  "alertasRisco": "Identificação de riscos clínicos (ou 'Nenhum alerta crítico identificado na sessão')",
  "transcricaoDetectada": "Transcrição completa e organizada da conversa em português",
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

function getCentralGeminiKey(): string | undefined {
  return process.env.GEMINI_API_KEY?.trim() || undefined;
}

// 1. Transcrição de bloco individual (chunk) via conta Gemini central do SaaS
export const transcreverTrechoConsulta = functions
  .runWith({ timeoutSeconds: 120, memory: '512MB' })
  .https.onRequest(async (req, res) => {
    setCorsHeaders(res);
    if (req.method === 'OPTIONS') {
      res.status(204).send('');
      return;
    }
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Método não permitido.' });
      return;
    }

    const apiKey = getCentralGeminiKey();
    if (!apiKey) {
      res.status(503).json({ error: 'GEMINI_API_KEY não configurada no servidor.' });
      return;
    }

    const { audioBase64, mimeType = 'audio/webm', specialty, modalidade = 'presencial', trechoNumero = 1 } =
      req.body || {};

    if (!audioBase64) {
      res.status(400).json({ error: 'audioBase64 é obrigatório.' });
      return;
    }

    const spec = resolveSpecialty(specialty);
    const pessoa = spec === 'terapia' ? 'Cliente' : 'Paciente';
    const area =
      spec === 'psiquiatria'
        ? 'Psiquiatria Médica'
        : spec === 'psicologia'
        ? 'Psicologia Clínica'
        : 'Terapia Comportamental';

    const genAI = new GoogleGenerativeAI(apiKey);
    const prompt = `Transcreva literalmente em português do Brasil este trecho (#${trechoNumero}) de um ${
      modalidade === 'teleatendimento' ? 'teleatendimento online' : 'atendimento presencial'
    } na área de ${area}. Sempre que possível identifique as falas como [Profissional]: e [${pessoa}]:. Não invente falas se houver apenas silêncio.`;

    for (const modelName of GEMINI_MODELS) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: { temperature: 0.1 },
        });
        const result = await model.generateContent([
          { text: prompt },
          { inlineData: { mimeType, data: audioBase64 } },
        ]);
        const texto = result.response.text().trim();
        res.status(200).json({ transcricao: texto, modeloUsado: modelName });
        return;
      } catch (err) {
        console.warn(`Falha no modelo ${modelName} (chunk):`, err);
      }
    }

    res.status(502).json({ error: 'Não foi possível transcrever o trecho no momento.' });
  });

// 2. Síntese completa (4 blocos da especialidade + resumo em 6 etapas) via conta Gemini central do SaaS
export const gerarResumoConsulta = functions
  .runWith({ timeoutSeconds: 180, memory: '512MB' })
  .https.onRequest(async (req, res) => {
    setCorsHeaders(res);
    if (req.method === 'OPTIONS') {
      res.status(204).send('');
      return;
    }
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Método não permitido.' });
      return;
    }

    const apiKey = getCentralGeminiKey();
    if (!apiKey) {
      res.status(503).json({ error: 'GEMINI_API_KEY não configurada no servidor.' });
      return;
    }

    const {
      audioBase64,
      mimeType = 'audio/webm',
      transcricaoPrevia,
      pacienteNome,
      specialty,
      modalidade = 'presencial',
    } = req.body || {};

    if (!audioBase64 && (!transcricaoPrevia || !String(transcricaoPrevia).trim())) {
      res.status(400).json({ error: 'Informe audioBase64 ou transcricaoPrevia.' });
      return;
    }

    const spec = resolveSpecialty(specialty);
    const mod: ModalidadeAtendimento =
      modalidade === 'teleatendimento' ? 'teleatendimento' : 'presencial';
    const prompt = buildClinicalPrompt(spec, mod, pacienteNome);
    const genAI = new GoogleGenerativeAI(apiKey);

    const parts: any[] = [{ text: prompt }];
    if (transcricaoPrevia && String(transcricaoPrevia).trim()) {
      parts.push({
        text: `TRANSCRIÇÃO CAPTURADA DURANTE A SESSÃO:\n"""\n${String(transcricaoPrevia).trim()}\n"""`,
      });
    }
    if (audioBase64) {
      parts.push({ inlineData: { mimeType, data: audioBase64 } });
    }
    parts.push({
      text: transcricaoPrevia
        ? 'Analise a transcrição integral (e o áudio, se anexo) para preencher os 4 blocos da especialidade e todas as 6 partes do resumoOrganizado em JSON.'
        : 'Analise este áudio clínico e produza a transcrição, os 4 blocos da especialidade e todas as 6 partes do resumoOrganizado em JSON.',
    });

    for (const modelName of GEMINI_MODELS) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        });
        const result = await model.generateContent(parts);
        const parsed = JSON.parse(cleanJsonText(result.response.text()));
        if (spec !== 'psiquiatria') {
          parsed.medicacoesPrescritas = [];
        }
        res.status(200).json(parsed);
        return;
      } catch (err) {
        console.warn(`Falha no modelo ${modelName} (resumo):`, err);
      }
    }

    res.status(502).json({ error: 'Não foi possível gerar o resumo clínico no momento.' });
  });

// 3. Mantido por compatibilidade com chamadas callable existentes
export const processarAudioSOAP = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Requer autenticação.');
  }

  const { audioBase64, mimeType = 'audio/webm', especialidade = 'Psiquiatria' } = data || {};
  const apiKey = getCentralGeminiKey();

  if (!apiKey) {
    throw new functions.https.HttpsError('failed-precondition', 'GEMINI_API_KEY não configurada.');
  }

  const spec = resolveSpecialty(especialidade);
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: GEMINI_MODELS[0],
    generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
  });

  const result = await model.generateContent([
    { text: buildClinicalPrompt(spec, 'presencial') },
    { inlineData: { mimeType, data: audioBase64 } },
  ]);

  return JSON.parse(cleanJsonText(result.response.text()));
});

// 4. Sincronização futura de agendamento com Google Calendar
export const onAgendamentoCriado = functions.firestore
  .document('agendamentos/{agendamentoId}')
  .onCreate(async (snap) => {
    const agendamento = snap.data();
    console.log('Novo agendamento recebido para sincronização:', agendamento.pacienteNome);
    return null;
  });
