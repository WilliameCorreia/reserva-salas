import { obterRevisoresObrigatorios, obterMaximoRodadasCorrecao, obterDecisosValidas, validarTransicao, obterRevisorCondicional, obterRota } from './config-agentico.js';

function copiar(entrega) {
  return structuredClone(entrega);
}

function mudarEstado(entrega, estado, agora = new Date().toISOString()) {
  const proxima = copiar(entrega);
  proxima.estado = estado;
  proxima.historico.push({ estado, em: agora });
  return proxima;
}

function validarId(id) {
  if (!id || typeof id !== 'string') {
    throw new Error('ID deve ser uma string não vazia');
  }
  const padrao = /^[a-z0-9][a-z0-9._-]{0,63}$/;
  if (!padrao.test(id)) {
    throw new Error(`Padrão de ID inválido: ${id}. Deve corresponder a ^[a-z0-9][a-z0-9._-]{0,63}$`);
  }
}

function validarString(campo, valor, nome = 'Campo') {
  if (!valor || typeof valor !== 'string' || !valor.trim()) {
    throw new Error(`${nome} não pode estar vazio`);
  }
}

function validarDecisao(decisao) {
  const decisoesValidas = obterDecisosValidas();
  if (!decisoesValidas.includes(decisao)) {
    throw new Error(`Decisão deve ser uma de: ${decisoesValidas.join(', ')}`);
  }
}

function validarURL(url) {
  if (!url || !url.startsWith('https://')) {
    throw new Error('URL deve ser HTTPS');
  }
}

function validarSHA(sha) {
  if (!sha || !sha.trim()) {
    throw new Error('SHA/revisão não pode estar vazio');
  }
}

export function criarEntrega({ id, titulo, revisaoBase, rota = 'entrega', agora = new Date().toISOString() }) {
  validarId(id);
  validarString('titulo', titulo, 'Título');
  validarString('revisaoBase', revisaoBase, 'Revisão base');
  
  // Validar rota contra workflow.json
  const rotaConfig = obterRota(rota);
  if (!rotaConfig) {
    throw new Error(`Rota inválida: ${rota}. Rotas válidas: consulta, planejamento, entrega`);
  }

  return {
    id,
    titulo,
    revisaoBase,
    rota,
    estado: 'rascunho',
    plano: null,
    revisoes: {},
    revisoresObrigatorios: [],
    autorizacaoCommit: null,
    commit: null,
    validacaoPR: null,
    rodadaCorrecao: 0,
    historico: [{ estado: 'rascunho', em: agora }],
  };
}

export function registrarPlano(entrega, { versao, arquivo, agora = new Date().toISOString() }) {
  validarString('versao', versao, 'Versão do plano');
  validarString('arquivo', arquivo, 'Arquivo do plano');

  const proxima = mudarEstado(entrega, 'plano_aguardando_aprovacao', agora);
  proxima.plano = { versao, arquivo, aprovadoPor: null, aprovadoEm: null };
  proxima.revisaoAlvo = null;
  proxima.revisoresObrigatorios = [];
  proxima.revisoes = {};
  proxima.autorizacaoCommit = null;
  proxima.commit = null;
  proxima.validacaoPR = null;
  return proxima;
}

export function aprovarPlano(entrega, { versao, por, agora = new Date().toISOString() }) {
  // Guarda: Deve estar em plano_aguardando_aprovacao
  if (entrega.estado !== 'plano_aguardando_aprovacao') {
    throw new Error('Plano só pode ser aprovado quando está aguardando aprovação');
  }
  
  if (!entrega.plano || entrega.plano.versao !== versao) {
    throw new Error('A aprovação deve apontar para a versão exata do plano');
  }
  
  // Guarda: Uma única aprovação por versão
  if (entrega.plano.aprovadoPor) {
    throw new Error('Este plano já foi aprovado');
  }
  
  validarString('por', por, 'Aprovador');

  const proxima = copiar(entrega);
  proxima.plano.aprovadoPor = por;
  proxima.plano.aprovadoEm = agora;
  return proxima;
}

export function iniciarConstrucao(entrega, { agora = new Date().toISOString() } = {}) {
  // Guarda: Plano deve estar aprovado
  if (!entrega.plano?.aprovadoPor) {
    throw new Error('A construção exige um plano aprovado');
  }
  
  const proxima = mudarEstado(entrega, 'em_construcao', agora);
  // Limpeza de aprovações obsoletas
  proxima.revisoes = {};
  proxima.autorizacaoCommit = null;
  
  return proxima;
}

export function enviarParaRevisao(entrega, { revisao, interface: comInterface = false, agora = new Date().toISOString() }) {
  // Guarda: Apenas de em_construcao
  if (entrega.estado !== 'em_construcao') {
    throw new Error('Somente uma entrega em construção pode seguir para revisão');
  }
  
  validarString('revisao', revisao, 'Revisão');

  // Sempre derivar revisores obrigatórios da configuração
  const revisoresObrigatorios = [...obterRevisoresObrigatorios()];
  
  // Adicionar revisor condicional (Tela) se interface for true
  if (comInterface) {
    const revisorCondicional = obterRevisorCondicional();
    if (revisorCondicional && !revisoresObrigatorios.includes(revisorCondicional)) {
      revisoresObrigatorios.push(revisorCondicional);
    }
  }

  const proxima = mudarEstado(entrega, 'em_revisao', agora);
  proxima.revisaoAlvo = revisao;
  proxima.revisoresObrigatorios = revisoresObrigatorios;
  proxima.revisoes = {};
  return proxima;
}

export function registrarRevisao(entrega, { tipo, decisao, revisao, evidencia = null, agora = new Date().toISOString() }) {
  // Guarda: Apenas em revisão
  if (entrega.estado !== 'em_revisao') {
    throw new Error('A entrega não está em revisão');
  }
  
  if (revisao !== entrega.revisaoAlvo) {
    throw new Error('Todos os revisores devem avaliar a mesma revisão');
  }
  
  if (!entrega.revisoresObrigatorios.includes(tipo)) {
    throw new Error(`Revisor não exigido: ${tipo}`);
  }
  
  // Validar decisão conforme o tipo de revisor
  const revisorCondicional = obterRevisorCondicional();
  if (tipo === revisorCondicional) {
    // Tela pode decidir: aprovado, bloqueado ou dispensado
    if (!['aprovado', 'bloqueado', 'dispensado'].includes(decisao)) {
      throw new Error(`Decisão deve ser uma de: aprovado, bloqueado, dispensado`);
    }
  } else {
    // QA, Segurança e Contrato: apenas aprovado ou bloqueado
    if (!['aprovado', 'bloqueado'].includes(decisao)) {
      throw new Error(`Decisão para ${tipo} deve ser uma de: aprovado, bloqueado`);
    }
  }
  
  validarDecisao(decisao);

  const proxima = copiar(entrega);
  proxima.revisoes[tipo] = { decisao, revisao, evidencia };
  
  if (decisao === 'bloqueado') {
    // Incrementar rodada de correção
    proxima.rodadaCorrecao = (proxima.rodadaCorrecao || 0) + 1;
    
    // Se já é a terceira rodada (máximo de 2 correções = 3 rodadas totais), encerra como bloqueada
    const maximo = obterMaximoRodadasCorrecao();
    if (proxima.rodadaCorrecao > maximo) {
      return mudarEstado(proxima, 'bloqueada', agora);
    }
    
    return mudarEstado(proxima, 'correcao_necessaria', agora);
  }
  
  // Decisão dispensado (apenas Tela) não muda estado, apenas registra
  if (decisao === 'dispensado') {
    return proxima;
  }
  
  const todosAprovados = proxima.revisoresObrigatorios.every(
    (nome) => proxima.revisoes[nome]?.decisao === 'aprovado',
  );
  return todosAprovados
    ? mudarEstado(proxima, 'aguardando_autorizacao_commit', agora)
    : proxima;
}

export function autorizarCommit(entrega, { por, agora = new Date().toISOString() }) {
  // Guarda: Apenas de aguardando_autorizacao_commit
  if (entrega.estado !== 'aguardando_autorizacao_commit') {
    throw new Error('A entrega ainda não está pronta para autorização de commit');
  }
  
  validarString('por', por, 'Autorizador');

  const proxima = copiar(entrega);
  proxima.autorizacaoCommit = { por, em: agora, revisao: entrega.revisaoAlvo };
  return proxima;
}

export function registrarCommit(entrega, { sha, revisao, agora = new Date().toISOString() }) {
  // Guarda: Deve ter autorização prévia
  if (!entrega.autorizacaoCommit) {
    throw new Error('O commit exige autorização de commit explícita');
  }
  
  if (revisao !== entrega.revisaoAlvo || revisao !== entrega.autorizacaoCommit.revisao) {
    throw new Error('O commit deve representar a mesma revisão autorizada');
  }
  
  // Guarda: Apenas de aguardando_autorizacao_commit (já verificado pelo autorizacaoCommit)
  if (entrega.estado !== 'aguardando_autorizacao_commit') {
    throw new Error('Commit só pode ser registrado após autorização');
  }
  
  validarSHA(sha);

  const proxima = mudarEstado(entrega, 'pr_em_validacao', agora);
  proxima.commit = { sha, revisao };
  return proxima;
}

export function validarPR(entrega, { ciVerde, aprovadoPor, url }) {
  // Guarda: Apenas com commit autorizado
  if (entrega.estado !== 'pr_em_validacao' || !entrega.commit) {
    throw new Error('A validação do PR exige um commit autorizado');
  }
  
  validarURL(url);
  validarString('aprovadoPor', aprovadoPor, 'Aprovador do PR');

  const proxima = copiar(entrega);
  proxima.validacaoPR = { ciVerde, aprovadoPor, url };
  return proxima;
}

export function concluirEntrega(entrega, { agora = new Date().toISOString() } = {}) {
  // Guarda: Apenas de pr_em_validacao
  if (entrega.estado !== 'pr_em_validacao') {
    throw new Error('Conclusão só pode ocorrer após validação do PR');
  }
  
  if (!entrega.validacaoPR?.ciVerde || !entrega.validacaoPR?.aprovadoPor) {
    throw new Error('A conclusão exige CI verde e aprovação humana do PR');
  }
  
  return mudarEstado(entrega, 'concluida', agora);
}

// Funções específicas de rotas
export function concluirConsulta(entrega, { evidencia, agora = new Date().toISOString() } = {}) {
  // Guarda: Rota deve ser consulta
  if (entrega.rota !== 'consulta') {
    throw new Error('Rota deve ser consulta');
  }
  
  validarString('evidencia', evidencia, 'Arquivo de evidência');
  
  const proxima = copiar(entrega);
  proxima.evidencia = evidencia;
  return mudarEstado(proxima, 'concluida', agora);
}

export function concluirPlanejamento(entrega, { agora = new Date().toISOString() } = {}) {
  // Guarda: Rota deve ser planejamento
  if (entrega.rota !== 'planejamento') {
    throw new Error('Rota deve ser planejamento');
  }
  
  // Guarda: Plano deve estar aprovado
  if (!entrega.plano?.aprovadoPor) {
    throw new Error('Planejamento exige plano aprovado');
  }
  
  return mudarEstado(entrega, 'concluida', agora);
}
