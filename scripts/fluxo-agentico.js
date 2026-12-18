#!/usr/bin/env node
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  aprovarPlano,
  autorizarCommit,
  concluirEntrega,
  criarEntrega,
  enviarParaRevisao,
  iniciarConstrucao,
  registrarCommit,
  registrarPlano,
  registrarRevisao,
  validarPR,
} from '../src/fluxo-agentico.js';

function retirarOpcao(argumentos, nome, padrao = null) {
  const indice = argumentos.indexOf(nome);
  if (indice === -1) return padrao;
  const valor = argumentos[indice + 1];
  argumentos.splice(indice, 2);
  return valor;
}

const argumentos = process.argv.slice(2);
const diretorio = resolve(retirarOpcao(argumentos, '--dir', 'docs/entregas'));
const revisaoBase = retirarOpcao(argumentos, '--base');
const [comando, id, ...dados] = argumentos;

function caminhoDaEntrega() {
  if (!id) throw new Error('Informe o identificador da entrega');
  // Bloqueia path traversal: o caminho resolvido deve ficar dentro do diretório
  const caminho = resolve(join(diretorio, id, 'estado.json'));
  if (!caminho.startsWith(diretorio + '/')) {
    throw new Error(`Padrão de ID inválido: ${id}`);
  }
  return caminho;
}

async function lerEntrega() {
  return JSON.parse(await readFile(caminhoDaEntrega(), 'utf8'));
}

async function salvarEntrega(entrega) {
  const caminho = caminhoDaEntrega();
  await mkdir(join(diretorio, id), { recursive: true });
  await writeFile(caminho, `${JSON.stringify(entrega, null, 2)}\n`);
  return entrega;
}

async function executar() {
  let entrega;
  switch (comando) {
    case 'nova':
      // Verificar se já existe
      if (existsSync(caminhoDaEntrega())) {
        throw new Error(`EEXIST: Entrega com ID "${id}" já existe`);
      }
      entrega = criarEntrega({ id, titulo: dados.join(' '), revisaoBase });
      break;
    case 'status':
      entrega = await lerEntrega();
      console.log(JSON.stringify(entrega, null, 2));
      return;
    case 'plano':
      entrega = registrarPlano(await lerEntrega(), { versao: dados[0], arquivo: dados[1] });
      break;
    case 'aprovar-plano':
      entrega = aprovarPlano(await lerEntrega(), { versao: dados[0], por: dados[1] });
      break;
    case 'iniciar-construcao':
      entrega = iniciarConstrucao(await lerEntrega());
      break;
    case 'iniciar-revisao':
      entrega = enviarParaRevisao(await lerEntrega(), {
        revisao: dados[0],
        interface: dados[1] === 'interface',
      });
      break;
    case 'revisar':
      entrega = registrarRevisao(await lerEntrega(), {
        tipo: dados[0], decisao: dados[1], revisao: dados[2], evidencia: dados[3] ?? null,
      });
      break;
    case 'autorizar-commit':
      entrega = autorizarCommit(await lerEntrega(), { por: dados[0] });
      break;
    case 'commit':
      entrega = registrarCommit(await lerEntrega(), { sha: dados[0], revisao: dados[1] });
      break;
    case 'validar-pr':
      entrega = validarPR(await lerEntrega(), {
        url: dados[0], ciVerde: dados[1] === 'verde', aprovadoPor: dados[2],
      });
      break;
    case 'concluir':
      entrega = concluirEntrega(await lerEntrega());
      break;
    default:
      throw new Error(`Comando desconhecido: ${comando ?? '(vazio)'}`);
  }
  await salvarEntrega(entrega);
  console.log(JSON.stringify({ id: entrega.id, estado: entrega.estado }));
}

executar().catch((erro) => {
  console.error(erro.message);
  process.exitCode = 1;
});
