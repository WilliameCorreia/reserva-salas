// Testes das regras de reserva. Cada teste cita o critério de aceite (CA) da SPEC que ele prova.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarReserva, cancelarReserva } from '../src/reservas.js';

const AGORA = new Date('2026-12-01T08:00:00-03:00');
const pedido = (extra = {}) => ({
  sala: 'lab-1',
  inicio: '2026-12-01T14:00:00-03:00',
  fim: '2026-12-01T16:00:00-03:00',
  responsavel: 'prof.ana',
  ...extra,
});

test('CA-1: sala livre é reservada', () => {
  const r = criarReserva([], pedido(), AGORA);
  assert.equal(r.status, 201);
  assert.equal(r.reserva.sala, 'lab-1');
  assert.equal(r.reserva.responsavel, 'prof.ana');
});

test('campo obrigatório ausente devolve 400 dizendo qual falta', () => {
  const r = criarReserva([], pedido({ responsavel: '' }), AGORA);
  assert.equal(r.status, 400);
  assert.match(r.erro, /responsavel/);
});

test('sala inexistente devolve 404', () => {
  const r = criarReserva([], pedido({ sala: 'sala-que-nao-existe' }), AGORA);
  assert.equal(r.status, 404);
});

test('fim antes do início devolve 400', () => {
  const r = criarReserva([], pedido({ fim: '2026-12-01T13:00:00-03:00' }), AGORA);
  assert.equal(r.status, 400);
});

// Lab 1: escreva aqui o teste do CA-3 ANTES de mexer em src/reservas.js.
test('CA-3: início no passado devolve 400 com a hora atual na mensagem', () => {
  const agora = new Date('2026-12-01T08:00:00-03:00');
  const r = criarReserva([], pedido({ inicio: '2026-12-01T07:00:00-03:00', fim: '2026-12-01T09:00:00-03:00' }), agora);
  assert.equal(r.status, 400);
  assert.match(r.erro, /08:00/);
  assert.match(r.erro, /passado/i);
});

// Lab 3: escreva aqui os testes do CA-2 ANTES de mexer em src/reservas.js.

test('CA-2: conflito real (sobreposição parcial) devolve 409', () => {
  const reservasExistentes = [{
    id: 1,
    sala: 'lab-1',
    inicio: '2026-12-01T14:00:00-03:00',
    fim: '2026-12-01T16:00:00-03:00',
    responsavel: 'prof.ana',
    status: 'ativa'
  }];
  
  // Novo pedido sobrepõe: 15h–17h (começa dentro, termina depois)
  const r = criarReserva(reservasExistentes, pedido({ 
    inicio: '2026-12-01T15:00:00-03:00',
    fim: '2026-12-01T17:00:00-03:00'
  }), AGORA);
  
  assert.equal(r.status, 409);
  assert.match(r.erro, /conflito|ocupado|reservado/i);
  assert.match(r.erro, /14:00|16:00|lab-1/);
});

test('CA-2: horário encostado (fim=início) não é conflito, devolve 201', () => {
  const reservasExistentes = [{
    id: 1,
    sala: 'lab-1',
    inicio: '2026-12-01T14:00:00-03:00',
    fim: '2026-12-01T16:00:00-03:00',
    responsavel: 'prof.ana',
    status: 'ativa'
  }];
  
  // Novo pedido começa exatamente quando a reserva termina
  const r = criarReserva(reservasExistentes, pedido({ 
    inicio: '2026-12-01T16:00:00-03:00',
    fim: '2026-12-01T18:00:00-03:00'
  }), AGORA);
  
  assert.equal(r.status, 201);
  assert.equal(r.reserva.sala, 'lab-1');
});

test('CA-2: outra sala no mesmo horário não é conflito, devolve 201', () => {
  const reservasExistentes = [{
    id: 1,
    sala: 'lab-1',
    inicio: '2026-12-01T14:00:00-03:00',
    fim: '2026-12-01T16:00:00-03:00',
    responsavel: 'prof.ana',
    status: 'ativa'
  }];
  
  // Novo pedido: mesma hora MAS sala diferente
  const r = criarReserva(reservasExistentes, pedido({ 
    sala: 'lab-2',
    inicio: '2026-12-01T14:00:00-03:00',
    fim: '2026-12-01T16:00:00-03:00'
  }), AGORA);
  
  assert.equal(r.status, 201);
  assert.equal(r.reserva.sala, 'lab-2');
});

test('CA-2: mesma sala, horário diferente não é conflito, devolve 201', () => {
  const reservasExistentes = [{
    id: 1,
    sala: 'lab-1',
    inicio: '2026-12-01T14:00:00-03:00',
    fim: '2026-12-01T16:00:00-03:00',
    responsavel: 'prof.ana',
    status: 'ativa'
  }];
  
  // Novo pedido: mesma sala MAS intervalo disjunto (depois)
  const r = criarReserva(reservasExistentes, pedido({ 
    inicio: '2026-12-01T18:00:00-03:00',
    fim: '2026-12-01T20:00:00-03:00'
  }), AGORA);
  
  assert.equal(r.status, 201);
  assert.equal(r.reserva.sala, 'lab-1');
});

// Lab 2 (SPEC-002): Testes de cancelamento de reserva (CA-1 a CA-5)

test('CA-1: reserva futura é cancelada sem justificativa', () => {
  const reservas = [];
  const r1 = criarReserva(reservas, pedido(), AGORA);
  assert.equal(r1.status, 201);
  reservas.push(r1.reserva); // Adicionar manualmente (como faz app.js)
  
  // Cancelar a reserva 2 horas depois do agora (reserva está 6h no futuro)
  const agoraPlus2h = new Date(AGORA.getTime() + 2 * 60 * 60 * 1000);
  const resultado = cancelarReserva(reservas, { id: r1.reserva.id }, agoraPlus2h);
  
  assert.equal(resultado.status, 204);
});

test('CA-2: reserva em andamento sem justificativa devolve 400', () => {
  const reservas = [];
  const r1 = criarReserva(reservas, pedido({ inicio: '2026-12-01T09:00:00-03:00', fim: '2026-12-01T11:00:00-03:00' }), AGORA);
  assert.equal(r1.status, 201);
  reservas.push(r1.reserva); // Adicionar manualmente
  
  // Cancelar quando a reserva já começou (agora está após o início)
  const agoraNoMeioReserva = new Date('2026-12-01T09:30:00-03:00');
  const resultado = cancelarReserva(reservas, { id: r1.reserva.id }, agoraNoMeioReserva);
  
  assert.equal(resultado.status, 400);
  assert.match(resultado.erro, /Justificativa/i);
});

test('CA-2 borda: justificativa só com espaços é inválida', () => {
  const reservas = [];
  const r1 = criarReserva(reservas, pedido({ inicio: '2026-12-01T09:00:00-03:00', fim: '2026-12-01T11:00:00-03:00' }), AGORA);
  assert.equal(r1.status, 201);
  reservas.push(r1.reserva);

  const resultado = cancelarReserva(
    reservas,
    { id: r1.reserva.id, justificativa: '   ' },
    new Date('2026-12-01T09:30:00-03:00'),
  );

  assert.equal(resultado.status, 400);
  assert.match(resultado.erro, /Justificativa/i);
  assert.equal(reservas[0].status, 'ativa');
});

test('CA-2 borda: justificativa que não é texto é inválida', () => {
  const reservas = [];
  const r1 = criarReserva(reservas, pedido({ inicio: '2026-12-01T09:00:00-03:00', fim: '2026-12-01T11:00:00-03:00' }), AGORA);
  assert.equal(r1.status, 201);
  reservas.push(r1.reserva);

  const resultado = cancelarReserva(
    reservas,
    { id: r1.reserva.id, justificativa: 123 },
    new Date('2026-12-01T09:30:00-03:00'),
  );

  assert.equal(resultado.status, 400);
  assert.match(resultado.erro, /Justificativa/i);
  assert.equal(reservas[0].status, 'ativa');
});

test('CA-2 borda: exatamente no início exige justificativa', () => {
  const reservas = [];
  const r1 = criarReserva(reservas, pedido({ inicio: '2026-12-01T09:00:00-03:00', fim: '2026-12-01T11:00:00-03:00' }), AGORA);
  assert.equal(r1.status, 201);
  reservas.push(r1.reserva);

  const resultado = cancelarReserva(
    reservas,
    { id: r1.reserva.id },
    new Date('2026-12-01T09:00:00-03:00'),
  );

  assert.equal(resultado.status, 400);
  assert.match(resultado.erro, /Justificativa/i);
  assert.equal(reservas[0].status, 'ativa');
});

test('CA-3: reserva em andamento com justificativa válida é cancelada', () => {
  const reservas = [];
  const r1 = criarReserva(reservas, pedido({ inicio: '2026-12-01T09:00:00-03:00', fim: '2026-12-01T11:00:00-03:00' }), AGORA);
  assert.equal(r1.status, 201);
  reservas.push(r1.reserva); // Adicionar manualmente
  
  // Cancelar com justificativa válida quando a reserva já começou
  const agoraNoMeioReserva = new Date('2026-12-01T09:30:00-03:00');
  const resultado = cancelarReserva(reservas, { id: r1.reserva.id, justificativa: 'mudança de agenda' }, agoraNoMeioReserva);
  
  assert.equal(resultado.status, 204);
});

test('CA-4: ID de reserva inexistente devolve 404', () => {
  const reservas = [];
  const resultado = cancelarReserva(reservas, { id: 999 }, AGORA);
  
  assert.equal(resultado.status, 404);
  assert.match(resultado.erro, /não encontrada/i);
});

test('CA-4 borda: ID zero devolve 404', () => {
  const resultado = cancelarReserva([], { id: 0 }, AGORA);

  assert.equal(resultado.status, 404);
  assert.match(resultado.erro, /não encontrada/i);
});

test('CA-5: reserva já cancelada devolve 400 indicando já foi cancelada', () => {
  const reservas = [];
  const r1 = criarReserva(reservas, pedido(), AGORA);
  assert.equal(r1.status, 201);
  reservas.push(r1.reserva); // Adicionar manualmente
  
  // Cancelar a primeira vez (futuro, sem justificativa)
  const agoraPlus2h = new Date(AGORA.getTime() + 2 * 60 * 60 * 1000);
  const resultado1 = cancelarReserva(reservas, { id: r1.reserva.id }, agoraPlus2h);
  assert.equal(resultado1.status, 204);
  
  // Tentar cancelar de novo
  const resultado2 = cancelarReserva(reservas, { id: r1.reserva.id }, agoraPlus2h);
  
  assert.equal(resultado2.status, 400);
  assert.match(resultado2.erro, /já foi cancelada/i);
});

// Lab 4 (SPEC-003): Testes de cancelamento de reserva pela secretaria (CA-1 a CA-4)

test('CA-1-SPEC-003: secretaria cancela reserva futura sem justificativa', () => {
  const reservas = [];
  const r1 = criarReserva(reservas, pedido(), AGORA);
  assert.equal(r1.status, 201);
  reservas.push(r1.reserva);
  
  // Cancelar como secretaria, 2 horas depois, sem justificativa
  const agoraPlus2h = new Date(AGORA.getTime() + 2 * 60 * 60 * 1000);
  const resultado = cancelarReserva(reservas, { id: r1.reserva.id, papel: 'secretaria' }, agoraPlus2h);
  
  assert.equal(resultado.status, 204);
});

test('CA-2-SPEC-003: secretaria cancela reserva em andamento sem justificativa', () => {
  const reservas = [];
  const r1 = criarReserva(reservas, pedido({ inicio: '2026-12-01T09:00:00-03:00', fim: '2026-12-01T11:00:00-03:00' }), AGORA);
  assert.equal(r1.status, 201);
  reservas.push(r1.reserva);
  
  // Cancelar como secretaria quando reserva já começou, sem justificativa
  const agoraNoMeioReserva = new Date('2026-12-01T09:30:00-03:00');
  const resultado = cancelarReserva(reservas, { id: r1.reserva.id, papel: 'secretaria' }, agoraNoMeioReserva);
  
  assert.equal(resultado.status, 204);
});

test('CA-3-SPEC-003: secretaria recebe 400 ao tentar cancelar reserva já cancelada', () => {
  const reservas = [];
  const r1 = criarReserva(reservas, pedido(), AGORA);
  assert.equal(r1.status, 201);
  reservas.push(r1.reserva);
  
  // Cancelar uma primeira vez
  const agoraPlus2h = new Date(AGORA.getTime() + 2 * 60 * 60 * 1000);
  const resultado1 = cancelarReserva(reservas, { id: r1.reserva.id, papel: 'secretaria' }, agoraPlus2h);
  assert.equal(resultado1.status, 204);
  
  // Tentar cancelar de novo como secretaria
  const resultado2 = cancelarReserva(reservas, { id: r1.reserva.id, papel: 'secretaria' }, agoraPlus2h);
  
  assert.equal(resultado2.status, 400);
  assert.match(resultado2.erro, /já foi cancelada/i);
});

test('CA-4-SPEC-003: secretaria recebe 404 para ID inexistente', () => {
  const reservas = [];
  const resultado = cancelarReserva(reservas, { id: 999, papel: 'secretaria' }, AGORA);
  
  assert.equal(resultado.status, 404);
  assert.match(resultado.erro, /não encontrada/i);
});

// Desafio Final (SPEC-004): Testes de duração máxima de 4 horas

test('Desafio Final: CA-1 — duração de 2h é aceita (201)', () => {
  const r = criarReserva([], pedido({
    inicio: '2026-12-01T14:00:00-03:00',
    fim: '2026-12-01T16:00:00-03:00'
  }), AGORA);
  assert.equal(r.status, 201);
  assert.equal(r.reserva.sala, 'lab-1');
});

test('Desafio Final: CA-2 — duração exatamente 4h é aceita (201)', () => {
  const r = criarReserva([], pedido({
    inicio: '2026-12-01T14:00:00-03:00',
    fim: '2026-12-01T18:00:00-03:00'
  }), AGORA);
  assert.equal(r.status, 201);
  assert.equal(r.reserva.sala, 'lab-1');
});

test('Desafio Final: CA-3 — duração 4h01min recebe 400 com limite', () => {
  const r = criarReserva([], pedido({
    inicio: '2026-12-01T14:00:00-03:00',
    fim: '2026-12-01T18:01:00-03:00'
  }), AGORA);
  assert.equal(r.status, 400);
  assert.match(r.erro, /4 horas/i);
});

test('Desafio Final: CA-4 — duração 8h recebe 400 com limite', () => {
  const r = criarReserva([], pedido({
    inicio: '2026-12-01T08:00:00-03:00',
    fim: '2026-12-01T16:00:00-03:00'
  }), AGORA);
  assert.equal(r.status, 400);
  assert.match(r.erro, /4 horas/i);
});
