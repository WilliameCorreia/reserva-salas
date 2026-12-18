import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  aprovarPlano,
  autorizarCommit,
  concluirConsulta,
  concluirEntrega,
  concluirPlanejamento,
  criarEntrega,
  enviarParaRevisao,
  iniciarConstrucao,
  registrarCommit,
  registrarPlano,
  registrarRevisao,
  validarPR,
} from '../src/fluxo-agentico.js';

test('fluxo: nova entrega começa como rascunho e registra a revisão base', () => {
  const entrega = criarEntrega({
    id: 'ent-001',
    titulo: 'Criar fluxo agêntico',
    revisaoBase: 'abc123',
  });

  assert.equal(entrega.id, 'ent-001');
  assert.equal(entrega.titulo, 'Criar fluxo agêntico');
  assert.equal(entrega.estado, 'rascunho');
  assert.equal(entrega.revisaoBase, 'abc123');
  assert.deepEqual(entrega.historico.map((item) => item.estado), ['rascunho']);
});

test('fluxo: construção exige aprovação da versão exata do plano', () => {
  let entrega = criarEntrega({ id: 'ent-002', titulo: 'Entrega protegida', revisaoBase: 'base1' });

  assert.throws(() => iniciarConstrucao(entrega), /plano aprovado/i);

  entrega = registrarPlano(entrega, { versao: 'plano-v1', arquivo: 'docs/entregas/ent-002/plano.md' });
  assert.equal(entrega.estado, 'plano_aguardando_aprovacao');
  assert.throws(
    () => aprovarPlano(entrega, { versao: 'plano-v2', por: 'William' }),
    /versão exata/i,
  );

  entrega = aprovarPlano(entrega, { versao: 'plano-v1', por: 'William' });
  entrega = iniciarConstrucao(entrega);

  assert.equal(entrega.estado, 'em_construcao');
  assert.equal(entrega.plano.aprovadoPor, 'William');
});

test('fluxo: revisores obrigatórios avaliam a mesma revisão', () => {
  let entrega = criarEntrega({ id: 'ent-003', titulo: 'Revisão independente', revisaoBase: 'base1' });
  entrega = registrarPlano(entrega, { versao: 'v1', arquivo: 'plano.md' });
  entrega = aprovarPlano(entrega, { versao: 'v1', por: 'William' });
  entrega = iniciarConstrucao(entrega);
  entrega = enviarParaRevisao(entrega, {
    revisao: 'sha-final-1',
    obrigatorios: ['qa', 'seguranca', 'contrato'],
  });

  assert.throws(
    () => registrarRevisao(entrega, { tipo: 'qa', decisao: 'aprovado', revisao: 'outra-sha' }),
    /mesma revisão/i,
  );

  entrega = registrarRevisao(entrega, { tipo: 'qa', decisao: 'aprovado', revisao: 'sha-final-1' });
  entrega = registrarRevisao(entrega, { tipo: 'seguranca', decisao: 'aprovado', revisao: 'sha-final-1' });
  assert.equal(entrega.estado, 'em_revisao');

  entrega = registrarRevisao(entrega, { tipo: 'contrato', decisao: 'aprovado', revisao: 'sha-final-1' });
  assert.equal(entrega.estado, 'aguardando_autorizacao_commit');
});

test('fluxo: commit e conclusão exigem autorizações explícitas', () => {
  let entrega = criarEntrega({ id: 'ent-004', titulo: 'Entrega até o PR', revisaoBase: 'base1' });
  entrega = registrarPlano(entrega, { versao: 'v1', arquivo: 'plano.md' });
  entrega = aprovarPlano(entrega, { versao: 'v1', por: 'William' });
  entrega = iniciarConstrucao(entrega);
  entrega = enviarParaRevisao(entrega, { revisao: 'arvore-1', obrigatorios: ['qa', 'seguranca', 'contrato'] });
  entrega = registrarRevisao(entrega, { tipo: 'qa', decisao: 'aprovado', revisao: 'arvore-1' });
  entrega = registrarRevisao(entrega, { tipo: 'seguranca', decisao: 'aprovado', revisao: 'arvore-1' });
  entrega = registrarRevisao(entrega, { tipo: 'contrato', decisao: 'aprovado', revisao: 'arvore-1' });

  assert.throws(
    () => registrarCommit(entrega, { sha: 'commit-1', revisao: 'arvore-1' }),
    /autorização de commit/i,
  );

  entrega = autorizarCommit(entrega, { por: 'William' });
  entrega = registrarCommit(entrega, { sha: 'commit-1', revisao: 'arvore-1' });
  assert.equal(entrega.estado, 'pr_em_validacao');
  assert.throws(() => concluirEntrega(entrega), /CI verde.*aprovação humana/i);

  entrega = validarPR(entrega, { ciVerde: true, aprovadoPor: 'William', url: 'https://github.test/pr/1' });
  entrega = concluirEntrega(entrega);
  assert.equal(entrega.estado, 'concluida');
});

test('fluxo: nova versão do plano invalida aprovação e revisões anteriores', () => {
  let entrega = criarEntrega({ id: 'ent-005', titulo: 'Mudança de escopo', revisaoBase: 'base1' });
  entrega = registrarPlano(entrega, { versao: 'v1', arquivo: 'plano.md' });
  entrega = aprovarPlano(entrega, { versao: 'v1', por: 'William' });
  entrega = iniciarConstrucao(entrega);
  entrega = enviarParaRevisao(entrega, { revisao: 'arvore-1', obrigatorios: ['qa', 'seguranca', 'contrato'] });
  entrega = registrarRevisao(entrega, { tipo: 'qa', decisao: 'aprovado', revisao: 'arvore-1' });
  entrega = registrarRevisao(entrega, { tipo: 'seguranca', decisao: 'aprovado', revisao: 'arvore-1' });
  entrega = registrarRevisao(entrega, { tipo: 'contrato', decisao: 'aprovado', revisao: 'arvore-1' });

  entrega = registrarPlano(entrega, { versao: 'v2', arquivo: 'plano-v2.md' });

  assert.equal(entrega.estado, 'plano_aguardando_aprovacao');
  assert.equal(entrega.plano.aprovadoPor, null);
  assert.equal(entrega.revisaoAlvo, null);
  assert.deepEqual(entrega.revisoresObrigatorios, []);
  assert.deepEqual(entrega.revisoes, {});
  assert.equal(entrega.autorizacaoCommit, null);
});

// ============ TESTES RED: Requisitos Novos ============

test('segurança: ID deve validar padrão seguro ^[a-z0-9][a-z0-9._-]{0,63}$', () => {
  // IDs válidos
  assert.doesNotThrow(() => criarEntrega({ id: 'ent-001', titulo: 'Válido', revisaoBase: 'base1' }));
  assert.doesNotThrow(() => criarEntrega({ id: 'a', titulo: 'Válido', revisaoBase: 'base1' }));
  assert.doesNotThrow(() => criarEntrega({ id: 'ent.001_v2', titulo: 'Válido', revisaoBase: 'base1' }));
  
  // IDs inválidos
  assert.throws(
    () => criarEntrega({ id: 'ENT-001', titulo: 'Maiúscula', revisaoBase: 'base1' }),
    /padrão de id inválido/i,
  );
  assert.throws(
    () => criarEntrega({ id: '-ent', titulo: 'Começa com hífen', revisaoBase: 'base1' }),
    /padrão de id inválido/i,
  );
  assert.throws(
    () => criarEntrega({ id: 'ent@001', titulo: 'Caracter inválido', revisaoBase: 'base1' }),
    /padrão de id inválido/i,
  );
  assert.throws(
    () => criarEntrega({ id: 'ent-' + 'a'.repeat(61), titulo: 'Muito longo', revisaoBase: 'base1' }),
    /padrão de id inválido/i,
  );
});

test('segurança: path traversal bloqueado no identificador da entrega', () => {
  const diretorio = mkdtempSync(join(tmpdir(), 'reserva-salas-fluxo-'));
  const executar = (...args) => {
    const resultado = spawnSync(
      process.execPath,
      ['scripts/fluxo-agentico.js', ...args, '--dir', diretorio],
      { cwd: process.cwd(), encoding: 'utf8' },
    );
    return resultado;
  };

  // Tenta path traversal
  const resultado = executar('nova', '../../../etc/passwd', 'Tentativa traversal', '--base', 'base-1');
  assert.notEqual(resultado.status, 0, 'Path traversal deve ser rejeitado');
  assert.match(resultado.stderr, /padrão de id inválido/i);
});

test('segurança: nova entrega não sobrescreve entrega existente', () => {
  const diretorio = mkdtempSync(join(tmpdir(), 'reserva-salas-fluxo-'));
  const executar = (...args) => {
    const resultado = spawnSync(
      process.execPath,
      ['scripts/fluxo-agentico.js', ...args, '--dir', diretorio],
      { cwd: process.cwd(), encoding: 'utf8' },
    );
    assert.equal(resultado.status, 0, resultado.stderr);
    return resultado.stdout;
  };

  // Cria primeira entrega
  executar('nova', 'ent-001', 'Primeira entrega', '--base', 'base-1');
  
  // Tenta criar com mesmo ID
  const resultado2 = spawnSync(
    process.execPath,
    ['scripts/fluxo-agentico.js', 'nova', 'ent-001', 'Tentativa sobrescrever', '--dir', diretorio, '--base', 'base-1'],
    { cwd: process.cwd(), encoding: 'utf8' },
  );
  assert.notEqual(resultado2.status, 0, 'Não deve sobrescrever entrega existente');
  assert.match(resultado2.stderr, /já existe|not found|EEXIST|ENOENT/i);
});

test('fluxo: revisores obrigatórios do workflow não são contornáveis', () => {
  let entrega = criarEntrega({ id: 'ent-006', titulo: 'Revisores obrigatórios', revisaoBase: 'base1' });
  entrega = registrarPlano(entrega, { versao: 'v1', arquivo: 'plano.md' });
  entrega = aprovarPlano(entrega, { versao: 'v1', por: 'William' });
  entrega = iniciarConstrucao(entrega);
  
  // enviarParaRevisao sempre inclui qa, seguranca e contrato da configuração
  entrega = enviarParaRevisao(entrega, { revisao: 'arvore-1' });
  
  assert.deepEqual(
    entrega.revisoresObrigatorios.sort(),
    ['contrato', 'qa', 'seguranca'],
    'Deve ter exatamente os 3 revisores obrigatórios do workflow'
  );
});

test('fluxo: decisão inválida é bloqueada', () => {
  let entrega = criarEntrega({ id: 'ent-007', titulo: 'Decisão inválida', revisaoBase: 'base1' });
  entrega = registrarPlano(entrega, { versao: 'v1', arquivo: 'plano.md' });
  entrega = aprovarPlano(entrega, { versao: 'v1', por: 'William' });
  entrega = iniciarConstrucao(entrega);
  entrega = enviarParaRevisao(entrega, { revisao: 'sha1' });

  assert.throws(
    () => registrarRevisao(entrega, { tipo: 'qa', decisao: 'talvez', revisao: 'sha1' }),
    /decisão.*deve ser/i,
  );
});

test('fluxo: campos vazios são bloqueados', () => {
  assert.throws(
    () => criarEntrega({ id: '', titulo: 'Título', revisaoBase: 'base1' }),
    /deve ser.*string não vazia|ID.*vazio/i,
  );
  
  assert.throws(
    () => criarEntrega({ id: 'ent-001', titulo: '', revisaoBase: 'base1' }),
    /Título.*vazio|Título não pode estar vazio/i,
  );

  let entrega = criarEntrega({ id: 'ent-008', titulo: 'Teste', revisaoBase: 'base1' });
  
  assert.throws(
    () => registrarPlano(entrega, { versao: '', arquivo: 'plano.md' }),
    /Versão.*vazio|versão não pode estar vazio|Versão do plano/i,
  );
});

test('fluxo: URL deve ser HTTPS', () => {
  let entrega = criarEntrega({ id: 'ent-009', titulo: 'URL HTTPS', revisaoBase: 'base1' });
  entrega = registrarPlano(entrega, { versao: 'v1', arquivo: 'plano.md' });
  entrega = aprovarPlano(entrega, { versao: 'v1', por: 'William' });
  entrega = iniciarConstrucao(entrega);
  entrega = enviarParaRevisao(entrega, { revisao: 'sha1' });
  entrega = registrarRevisao(entrega, { tipo: 'qa', decisao: 'aprovado', revisao: 'sha1' });
  entrega = registrarRevisao(entrega, { tipo: 'seguranca', decisao: 'aprovado', revisao: 'sha1' });
  entrega = registrarRevisao(entrega, { tipo: 'contrato', decisao: 'aprovado', revisao: 'sha1' });
  entrega = autorizarCommit(entrega, { por: 'William' });
  entrega = registrarCommit(entrega, { sha: 'commit1', revisao: 'sha1' });

  assert.throws(
    () => validarPR(entrega, { ciVerde: true, aprovadoPor: 'William', url: 'http://inseguro.test' }),
    /https|url.*segura/i,
  );
});


test('fluxo: SHA/revisão deve ter formato plausível', () => {
  let entrega = criarEntrega({ id: 'ent-010', titulo: 'SHA válido', revisaoBase: 'base1' });
  entrega = registrarPlano(entrega, { versao: 'v1', arquivo: 'plano.md' });
  entrega = aprovarPlano(entrega, { versao: 'v1', por: 'William' });
  entrega = iniciarConstrucao(entrega);
  entrega = enviarParaRevisao(entrega, { revisao: 'sha1' });
  entrega = registrarRevisao(entrega, { tipo: 'qa', decisao: 'aprovado', revisao: 'sha1' });
  entrega = registrarRevisao(entrega, { tipo: 'seguranca', decisao: 'aprovado', revisao: 'sha1' });
  entrega = registrarRevisao(entrega, { tipo: 'contrato', decisao: 'aprovado', revisao: 'sha1' });
  entrega = autorizarCommit(entrega, { por: 'William' });

  // SHA vazio
  assert.throws(
    () => registrarCommit(entrega, { sha: '', revisao: 'sha1' }),
    /sha.*vazio|revisão.*plausível/i,
  );
});

test('fluxo: máximo de 2 rodadas de correção', () => {
  let entrega = criarEntrega({ id: 'ent-011', titulo: 'Duas rodadas', revisaoBase: 'base1' });
  entrega = registrarPlano(entrega, { versao: 'v1', arquivo: 'plano.md' });
  entrega = aprovarPlano(entrega, { versao: 'v1', por: 'William' });
  entrega = iniciarConstrucao(entrega);
  
  // Primeira revisão: bloqueado (rodada 1)
  entrega = enviarParaRevisao(entrega, { revisao: 'arvore-1', obrigatorios: ['qa', 'seguranca', 'contrato'] });
  entrega = registrarRevisao(entrega, { tipo: 'qa', decisao: 'bloqueado', revisao: 'arvore-1' });
  assert.equal(entrega.estado, 'correcao_necessaria');
  assert.equal(entrega.rodadaCorrecao, 1, 'Primeira rodada registrada');

  // Volta à construção, corrige
  entrega = iniciarConstrucao(entrega);
  assert.equal(entrega.rodadaCorrecao, 1, 'Rodada não deve incrementar em iniciarConstrucao');
  
  // Segunda revisão: bloqueado novamente (rodada 2)
  entrega = enviarParaRevisao(entrega, { revisao: 'arvore-2', obrigatorios: ['qa', 'seguranca', 'contrato'] });
  entrega = registrarRevisao(entrega, { tipo: 'qa', decisao: 'bloqueado', revisao: 'arvore-2' });
  assert.equal(entrega.estado, 'correcao_necessaria');
  assert.equal(entrega.rodadaCorrecao, 2, 'Segunda rodada registrada');

  // Volta à construção
  entrega = iniciarConstrucao(entrega);
  assert.equal(entrega.rodadaCorrecao, 2, 'Rodada não deve incrementar ao voltar');
  
  // Terceira tentativa: bloqueio deve encerrar como bloqueada (rodada 3)
  entrega = enviarParaRevisao(entrega, { revisao: 'arvore-3', obrigatorios: ['qa', 'seguranca', 'contrato'] });
  entrega = registrarRevisao(entrega, { tipo: 'qa', decisao: 'bloqueado', revisao: 'arvore-3' });
  assert.equal(entrega.estado, 'bloqueada', 'Terceiro bloqueio deve encerrar como bloqueada');
  assert.equal(entrega.rodadaCorrecao, 3, 'Terceira rodada registrada');
});

test('fluxo: registrar rota na entrega', () => {
  const entrega1 = criarEntrega({ id: 'ent-012', titulo: 'Consulta', revisaoBase: 'base1', rota: 'consulta' });
  assert.equal(entrega1.rota, 'consulta');

  const entrega2 = criarEntrega({ id: 'ent-013', titulo: 'Planejamento', revisaoBase: 'base1', rota: 'planejamento' });
  assert.equal(entrega2.rota, 'planejamento');

  const entrega3 = criarEntrega({ id: 'ent-014', titulo: 'Entrega', revisaoBase: 'base1', rota: 'entrega' });
  assert.equal(entrega3.rota, 'entrega');

  // Padrão
  const entrega4 = criarEntrega({ id: 'ent-015', titulo: 'Padrão', revisaoBase: 'base1' });
  assert.equal(entrega4.rota, 'entrega', 'Rota padrão deve ser entrega');
});

test('fluxo: rota consulta conclui com evidência', () => {
  let entrega = criarEntrega({ id: 'ent-016', titulo: 'Consulta', revisaoBase: 'base1', rota: 'consulta' });
  
  // Consulta não exige plano
  entrega = registrarPlano(entrega, { versao: 'investigacao', arquivo: 'investigacao.md' });
  
  // Pode concluir com evidência
  assert.doesNotThrow(() => {
    entrega = concluirConsulta(entrega, { evidencia: 'docs/investigacao.md' });
  });
  assert.equal(entrega.estado, 'concluida');
  assert.equal(entrega.evidencia, 'docs/investigacao.md');
});

test('fluxo: rota planejamento conclui após plano aprovado', () => {
  let entrega = criarEntrega({ id: 'ent-017', titulo: 'Planejamento', revisaoBase: 'base1', rota: 'planejamento' });
  entrega = registrarPlano(entrega, { versao: 'v1', arquivo: 'plano.md' });
  entrega = aprovarPlano(entrega, { versao: 'v1', por: 'William' });
  
  // Planejamento conclui após aprovação
  assert.equal(entrega.plano.aprovadoPor, 'William');
  assert.doesNotThrow(() => {
    entrega = concluirPlanejamento(entrega);
  });
  assert.equal(entrega.estado, 'concluida');
});

test('fluxo: limpeza de aprovações ao iniciar construção', () => {
  let entrega = criarEntrega({ id: 'ent-018', titulo: 'Limpeza', revisaoBase: 'base1' });
  entrega = registrarPlano(entrega, { versao: 'v1', arquivo: 'plano.md' });
  entrega = aprovarPlano(entrega, { versao: 'v1', por: 'William' });
  entrega = iniciarConstrucao(entrega);
  entrega = enviarParaRevisao(entrega, { revisao: 'sha1' });
  entrega = registrarRevisao(entrega, { tipo: 'qa', decisao: 'aprovado', revisao: 'sha1' });
  
  // Volta para construção (simula bloqueio)
  entrega = iniciarConstrucao(entrega);
  
  // Deve limpar revisões antigas
  assert.deepEqual(entrega.revisoes, {}, 'Revisões devem ser limpas ao voltar à construção');
  assert.equal(entrega.autorizacaoCommit, null, 'Autorização deve ser limpa');
});

test('fluxo: comando cria entrega e percorre os portões obrigatórios', () => {
  const diretorio = mkdtempSync(join(tmpdir(), 'reserva-salas-fluxo-'));
  const executar = (...args) => {
    const resultado = spawnSync(
      process.execPath,
      ['scripts/fluxo-agentico.js', ...args, '--dir', diretorio],
      { cwd: process.cwd(), encoding: 'utf8' },
    );
    assert.equal(resultado.status, 0, resultado.stderr);
    return resultado.stdout;
  };

  executar('nova', 'ent-cli-001', 'Entrega pelo comando', '--base', 'base-1');
  executar('plano', 'ent-cli-001', 'v1', 'docs/entregas/ent-cli-001/plano.md');
  executar('aprovar-plano', 'ent-cli-001', 'v1', 'William');
  executar('iniciar-construcao', 'ent-cli-001');
  executar('iniciar-revisao', 'ent-cli-001', 'arvore-1', 'qa,seguranca,contrato');
  executar('revisar', 'ent-cli-001', 'qa', 'aprovado', 'arvore-1');
  executar('revisar', 'ent-cli-001', 'seguranca', 'aprovado', 'arvore-1');
  executar('revisar', 'ent-cli-001', 'contrato', 'aprovado', 'arvore-1');
  executar('autorizar-commit', 'ent-cli-001', 'William');
  executar('commit', 'ent-cli-001', 'commit-1', 'arvore-1');
  executar('validar-pr', 'ent-cli-001', 'https://github.test/pr/1', 'verde', 'William');
  executar('concluir', 'ent-cli-001');

  const estado = JSON.parse(executar('status', 'ent-cli-001'));
  assert.equal(estado.estado, 'concluida');
  assert.equal(estado.commit.sha, 'commit-1');
  assert.equal(estado.validacaoPR.ciVerde, true);
});

test('fluxo: configuração declara equipe, rotas e modelos obrigatórios', () => {
  const configuracao = JSON.parse(readFileSync('agentic/workflow.json', 'utf8'));
  assert.deepEqual(configuracao.rotas.map((rota) => rota.id), ['consulta', 'planejamento', 'entrega']);
  assert.deepEqual(
    configuracao.agentes.map((agente) => agente.id),
    ['coordenador', 'analista-spec', 'planejador', 'construtor', 'qa', 'seguranca', 'contrato', 'tela'],
  );
  assert.deepEqual(configuracao.revisoresObrigatorios, ['qa', 'seguranca', 'contrato']);
  assert.equal(configuracao.revisorCondicional, 'tela');

  for (const agente of configuracao.agentes) {
    const perfil = readFileSync(`agentic/agents/${agente.id}.md`, 'utf8');
    assert.match(perfil, /## Limites/);
    assert.match(perfil, /## Entrega obrigatória/);
  }

  for (const modelo of ['demanda', 'plano', 'evidencias']) {
    const conteudo = readFileSync(`agentic/modelos/${modelo}.md`, 'utf8');
    assert.match(conteudo, /^# /);
  }
});

test('fluxo: projeto e adaptadores apontam para a fonte única', () => {
  const pacote = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.equal(pacote.scripts.fluxo, 'node scripts/fluxo-agentico.js');
  assert.match(readFileSync('AGENTS.md', 'utf8'), /agentic\/workflow\.json/);
  assert.match(readFileSync('CLAUDE.md', 'utf8'), /agentic\/workflow\.json/);

  for (const agente of ['coordenador', 'analista-spec', 'planejador', 'construtor', 'qa', 'seguranca', 'contrato', 'tela']) {
    const adaptador = readFileSync(`.claude/agents/${agente}.md`, 'utf8');
    assert.match(adaptador, new RegExp(`agentic/agents/${agente}\\.md`));
  }
});

// ============ TESTES RED: Requisitos Novos ============

test('segurança: ID deve validar padrão seguro ^[a-z0-9][a-z0-9._-]{0,63}$', () => {
  // IDs válidos
  assert.doesNotThrow(() => criarEntrega({ id: 'ent-001', titulo: 'Válido', revisaoBase: 'base1' }));
  assert.doesNotThrow(() => criarEntrega({ id: 'a', titulo: 'Válido', revisaoBase: 'base1' }));
  assert.doesNotThrow(() => criarEntrega({ id: 'ent.001_v2', titulo: 'Válido', revisaoBase: 'base1' }));
  
  // IDs inválidos
  assert.throws(
    () => criarEntrega({ id: 'ENT-001', titulo: 'Maiúscula', revisaoBase: 'base1' }),
    /padrão de id inválido/i,
  );
  assert.throws(
    () => criarEntrega({ id: '-ent', titulo: 'Começa com hífen', revisaoBase: 'base1' }),
    /padrão de id inválido/i,
  );
  assert.throws(
    () => criarEntrega({ id: 'ent@001', titulo: 'Caracter inválido', revisaoBase: 'base1' }),
    /padrão de id inválido/i,
  );
});

test('segurança: campos vazios são bloqueados', () => {
  assert.throws(
    () => criarEntrega({ id: '', titulo: 'Título', revisaoBase: 'base1' }),
    /deve ser.*string não vazia|ID.*vazio/i,
  );
  
  assert.throws(
    () => criarEntrega({ id: 'ent-001', titulo: '', revisaoBase: 'base1' }),
    /Título.*vazio|Título não pode estar vazio/i,
  );

  let entrega = criarEntrega({ id: 'ent-008', titulo: 'Teste', revisaoBase: 'base1' });
  
  assert.throws(
    () => registrarPlano(entrega, { versao: '', arquivo: 'plano.md' }),
    /Versão.*vazio|versão não pode estar vazio|Versão do plano/i,
  );
});

test('segurança: URL deve ser HTTPS', () => {
  let entrega = criarEntrega({ id: 'ent-009', titulo: 'URL HTTPS', revisaoBase: 'base1' });
  entrega = registrarPlano(entrega, { versao: 'v1', arquivo: 'plano.md' });
  entrega = aprovarPlano(entrega, { versao: 'v1', por: 'William' });
  entrega = iniciarConstrucao(entrega);
  entrega = enviarParaRevisao(entrega, { revisao: 'sha1' });
  entrega = registrarRevisao(entrega, { tipo: 'qa', decisao: 'aprovado', revisao: 'sha1' });
  entrega = registrarRevisao(entrega, { tipo: 'seguranca', decisao: 'aprovado', revisao: 'sha1' });
  entrega = registrarRevisao(entrega, { tipo: 'contrato', decisao: 'aprovado', revisao: 'sha1' });
  entrega = autorizarCommit(entrega, { por: 'William' });
  entrega = registrarCommit(entrega, { sha: 'commit1', revisao: 'sha1' });

  assert.throws(
    () => validarPR(entrega, { ciVerde: true, aprovadoPor: 'William', url: 'http://inseguro.test' }),
    /https|url.*segura/i,
  );
});

// ============ TESTES REAIS: Validações conforme Spec Aprovada ============

test('fluxo: rota inválida é rejeitada em criarEntrega', () => {
  assert.throws(
    () => criarEntrega({ id: 'ent-invalid', titulo: 'Teste', revisaoBase: 'base1', rota: 'invalida' }),
    /rota inválida/i,
  );
});

test('fluxo: Tela pode decidir aprovado, bloqueado ou dispensado', () => {
  let entrega = criarEntrega({ id: 'ent-tela-01', titulo: 'Com Tela', revisaoBase: 'base1' });
  entrega = registrarPlano(entrega, { versao: 'v1', arquivo: 'plano.md' });
  entrega = aprovarPlano(entrega, { versao: 'v1', por: 'William' });
  entrega = iniciarConstrucao(entrega);
  
  // Enviar com interface: true inclui Tela
  entrega = enviarParaRevisao(entrega, { revisao: 'sha1', interface: true });
  
  assert.deepEqual(
    entrega.revisoresObrigatorios.sort(),
    ['contrato', 'qa', 'seguranca', 'tela'],
    'Deve incluir Tela quando interface:true'
  );
  
  // Tela pode decidir dispensado
  assert.doesNotThrow(() => {
    registrarRevisao(entrega, { tipo: 'tela', decisao: 'dispensado', revisao: 'sha1' });
  });
});

test('fluxo: QA, Segurança e Contrato não podem decidir dispensado', () => {
  let entrega = criarEntrega({ id: 'ent-no-dispensa', titulo: 'Teste', revisaoBase: 'base1' });
  entrega = registrarPlano(entrega, { versao: 'v1', arquivo: 'plano.md' });
  entrega = aprovarPlano(entrega, { versao: 'v1', por: 'William' });
  entrega = iniciarConstrucao(entrega);
  entrega = enviarParaRevisao(entrega, { revisao: 'sha1' });
  
  // QA não pode dispensar
  assert.throws(
    () => registrarRevisao(entrega, { tipo: 'qa', decisao: 'dispensado', revisao: 'sha1' }),
    /decisão.*deve ser uma de: aprovado, bloqueado/i,
  );
  
  // Segurança não pode dispensar
  assert.throws(
    () => registrarRevisao(entrega, { tipo: 'seguranca', decisao: 'dispensado', revisao: 'sha1' }),
    /decisão.*deve ser uma de: aprovado, bloqueado/i,
  );
  
  // Contrato não pode dispensar
  assert.throws(
    () => registrarRevisao(entrega, { tipo: 'contrato', decisao: 'dispensado', revisao: 'sha1' }),
    /decisão.*deve ser uma de: aprovado, bloqueado/i,
  );
});



