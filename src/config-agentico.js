import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const configPath = join(__dirname, '..', 'agentic', 'workflow.json');

let cachedConfig = null;

export function carregarConfiguracao() {
  if (cachedConfig) {
    return cachedConfig;
  }

  const conteudo = readFileSync(configPath, 'utf8');
  cachedConfig = JSON.parse(conteudo);
  return cachedConfig;
}

export function obterRevisoresObrigatorios() {
  return carregarConfiguracao().revisoresObrigatorios || [];
}

export function obterRevisorCondicional() {
  return carregarConfiguracao().revisorCondicional || null;
}

export function obterMaximoRodadasCorrecao() {
  return carregarConfiguracao().maximoRodadasCorrecao || 2;
}

export function obterRotas() {
  return carregarConfiguracao().rotas || [];
}

export function obterRota(id) {
  return obterRotas().find(r => r.id === id) || null;
}

export function obterAgentes() {
  return carregarConfiguracao().agentes || [];
}

export function obterEstadosFinais() {
  return carregarConfiguracao().estadosFinais || ['concluida'];
}

export function obterDecisosValidas() {
  return carregarConfiguracao().decisoesValidas || ['aprovado', 'bloqueado', 'dispensado'];
}

export function obterTransicoes() {
  return carregarConfiguracao().transicoes || {};
}

export function validarTransicao(estadoAtual, estadoProximo) {
  const transicoes = obterTransicoes();
  const permitidas = transicoes[estadoAtual] || [];
  if (!permitidas.includes(estadoProximo)) {
    throw new Error(`Transição inválida: de '${estadoAtual}' para '${estadoProximo}'. Transições permitidas: ${permitidas.join(', ')}`);
  }
}
