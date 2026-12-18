// Teste de ponta a ponta da API: sobe o servidor numa porta livre e faz requisições de verdade.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { criarApp } from '../src/app.js';

let servidor;
let base;

before(async () => {
  servidor = createServer(criarApp({ agora: () => new Date('2026-12-01T08:00:00-03:00') }));
  await new Promise((ok) => servidor.listen(0, ok));
  base = `http://localhost:${servidor.address().port}`;
});

after(() => servidor.close());

test('GET /salas lista as salas', async () => {
  const resp = await fetch(`${base}/salas`);
  assert.equal(resp.status, 200);
  const salas = await resp.json();
  assert.ok(salas.length >= 1);
});

test('POST /reservas cria e GET /reservas mostra a reserva', async () => {
  const criar = await fetch(`${base}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sala: 'auditorio', inicio: '2026-12-02T09:00:00-03:00', fim: '2026-12-02T11:00:00-03:00', responsavel: 'prof.bruno' }),
  });
  assert.equal(criar.status, 201);
  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.ok(lista.some((r) => r.responsavel === 'prof.bruno'));
});

test('JSON inválido devolve 400', async () => {
  const resp = await fetch(`${base}/reservas`, { method: 'POST', body: '{isso não é json' });
  assert.equal(resp.status, 400);
});

test('SPEC-002 HTTP: cancelar atualiza o GET, impede repetição e libera o horário', async () => {
  const reserva = {
    sala: 'lab-2',
    inicio: '2026-12-04T09:00:00-03:00',
    fim: '2026-12-04T11:00:00-03:00',
    responsavel: 'prof.ana',
  };
  const criar = await fetch(`${base}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(reserva),
  });
  assert.equal(criar.status, 201);
  const criada = await criar.json();

  const tentativaDeTrocarId = await fetch(`${base}/reservas/999999`, {
    method: 'DELETE',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: criada.id }),
  });
  assert.equal(tentativaDeTrocarId.status, 404);
  const antesDoCancelamento = await (await fetch(`${base}/reservas`)).json();
  assert.equal(antesDoCancelamento.find((r) => r.id === criada.id)?.status, 'ativa');

  const cancelar = await fetch(`${base}/reservas/${criada.id}`, { method: 'DELETE' });
  assert.equal(cancelar.status, 204);
  assert.equal(await cancelar.text(), '');

  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.equal(lista.find((r) => r.id === criada.id)?.status, 'cancelada');

  const repetir = await fetch(`${base}/reservas/${criada.id}`, { method: 'DELETE' });
  assert.equal(repetir.status, 400);
  assert.match((await repetir.json()).erro, /já foi cancelada/i);

  const reutilizar = await fetch(`${base}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...reserva, responsavel: 'prof.bruno' }),
  });
  assert.equal(reutilizar.status, 201);

  const conflitoAtivo = await fetch(`${base}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...reserva, inicio: '2026-12-04T10:00:00-03:00', fim: '2026-12-04T12:00:00-03:00', responsavel: 'prof.carla' }),
  });
  assert.equal(conflitoAtivo.status, 409);

  for (const id of ['0', '-1', '999999', 'abc']) {
    const inexistente = await fetch(`${base}/reservas/${id}`, { method: 'DELETE' });
    assert.equal(inexistente.status, 404, `id ${id}`);
    assert.match((await inexistente.json()).erro, /^Reserva não encontrada/i, `id ${id}`);
  }
});

test('SPEC-002 HTTP: reserva iniciada exige justificativa textual não vazia', async (t) => {
  const relogio = { agora: new Date('2026-12-01T08:00:00-03:00') };
  const servidorDoTeste = createServer(criarApp({ agora: () => relogio.agora }));
  await new Promise((ok) => servidorDoTeste.listen(0, ok));
  t.after(() => servidorDoTeste.close());
  const url = `http://localhost:${servidorDoTeste.address().port}`;

  const criar = await fetch(`${url}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      sala: 'lab-1',
      inicio: '2026-12-01T09:00:00-03:00',
      fim: '2026-12-01T11:00:00-03:00',
      responsavel: 'prof.ana',
    }),
  });
  assert.equal(criar.status, 201);
  const criada = await criar.json();
  relogio.agora = new Date('2026-12-01T09:00:00-03:00');

  for (const corpo of [{}, { justificativa: '   ' }, { justificativa: 123 }]) {
    const recusado = await fetch(`${url}/reservas/${criada.id}`, {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(corpo),
    });
    assert.equal(recusado.status, 400, JSON.stringify(corpo));
    assert.match((await recusado.json()).erro, /Justificativa/i);
  }

  const antes = await (await fetch(`${url}/reservas`)).json();
  assert.equal(antes.find((r) => r.id === criada.id)?.status, 'ativa');

  const aceito = await fetch(`${url}/reservas/${criada.id}`, {
    method: 'DELETE',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ justificativa: 'mudança de agenda' }),
  });
  assert.equal(aceito.status, 204);
  assert.equal(await aceito.text(), '');

  const depois = await (await fetch(`${url}/reservas`)).json();
  assert.equal(depois.find((r) => r.id === criada.id)?.status, 'cancelada');
});
