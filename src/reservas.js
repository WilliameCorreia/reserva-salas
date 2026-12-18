// Regras de reserva de salas (SPEC-001).
// Funções puras: recebem os dados e devolvem um resultado { status, reserva | erro }.
// Não leem relógio nem banco por conta própria, por isso são fáceis de testar.
import { salaExiste } from './salas.js';

const CAMPOS_OBRIGATORIOS = ['sala', 'inicio', 'fim', 'responsavel'];

/**
 * Tenta criar uma reserva.
 * @param {Array} reservas  reservas que já existem
 * @param {object} pedido   { sala, inicio, fim, responsavel } com datas em ISO 8601
 * @param {Date} agora      momento atual (injetado para o teste controlar o tempo)
 */
export function criarReserva(reservas, pedido, agora = new Date()) {
  const faltando = CAMPOS_OBRIGATORIOS.filter((campo) => !pedido?.[campo]);
  if (faltando.length) return { status: 400, erro: `Campos obrigatórios: ${faltando.join(', ')}` };

  if (!salaExiste(pedido.sala)) return { status: 404, erro: `Sala não encontrada: ${pedido.sala}` };

  const inicio = new Date(pedido.inicio);
  const fim = new Date(pedido.fim);
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fim.getTime())) {
    return { status: 400, erro: 'Datas inválidas: use ISO 8601, ex.: 2026-12-01T14:00:00-03:00' };
  }
  if (fim <= inicio) return { status: 400, erro: 'O fim precisa ser depois do início' };

  // CA-3 (SPEC-001): reserva que começa no passado é recusada com 400. (Lab 1)
  if (inicio < agora) {
    const horaAtual = agora.toLocaleTimeString('pt-BR', {
      hour: '2-digit', minute: '2-digit', timeZone: 'America/Fortaleza',
    });
    return { status: 400, erro: `O início não pode estar no passado. Hora atual: ${horaAtual}. Escolha um horário futuro.` };
  }

  // CA-1,2,3,4 (SPEC-004): duração máxima de 4 horas
  const QUATRO_HORAS_MS = 4 * 60 * 60 * 1000;
  if (fim - inicio > QUATRO_HORAS_MS) {
    return { status: 400, erro: 'A reserva não pode ultrapassar 4 horas. Reduza o período.' };
  }

  // CA-2 (SPEC-001): conflito de horário na mesma sala é recusado com 409. (Lab 3)
  const reservasNaMesmaSala = reservas.filter((r) => r.sala === pedido.sala && r.status === 'ativa');
  for (const reservaExistente of reservasNaMesmaSala) {
    const inicioExistente = new Date(reservaExistente.inicio);
    const fimExistente = new Date(reservaExistente.fim);
    
    // Lógica: duas faixas se sobrepõem se:
    // inicio1 < fim2 AND fim1 > inicio2
    if (inicio < fimExistente && fim > inicioExistente) {
      const horaInicio = inicioExistente.toLocaleTimeString('pt-BR', {
        hour: '2-digit', minute: '2-digit', timeZone: 'America/Fortaleza'
      });
      const horaFim = fimExistente.toLocaleTimeString('pt-BR', {
        hour: '2-digit', minute: '2-digit', timeZone: 'America/Fortaleza'
      });
      return {
        status: 409,
        erro: `Conflito de horário: a sala ${pedido.sala} já tem reserva de ${horaInicio} a ${horaFim}.`
      };
    }
  }

  const reserva = {
    id: reservas.length + 1,
    sala: pedido.sala,
    inicio: inicio.toISOString(),
    fim: fim.toISOString(),
    responsavel: pedido.responsavel,
    status: 'ativa',
  };
  return { status: 201, reserva };
}

/**
 * Tenta cancelar uma reserva.
 * @param {Array} reservas  reservas que já existem
 * @param {object} pedido   { id, justificativa?, papel? } onde:
 *   - id (obrigatório): número da reserva
 *   - justificativa (opcional): obrigatória se papel=professor E reserva já começou
 *   - papel (opcional): 'professor' | 'secretaria', padrão 'professor'
 * @param {Date} agora      momento atual (injetado para o teste controlar o tempo)
 */
export function cancelarReserva(reservas, pedido, agora = new Date()) {
  // CA-4: Validar se a reserva existe
  if (pedido?.id === undefined || pedido?.id === null) {
    return { status: 400, erro: 'ID da reserva é obrigatório' };
  }

  const reserva = reservas.find((r) => r.id === pedido.id);
  if (!reserva) {
    return { status: 404, erro: `Reserva não encontrada: ${pedido.id}` };
  }

  // CA-5/CA-3: Validar se já foi cancelada (vale para ambos os papéis)
  if (reserva.status === 'cancelada') {
    return { status: 400, erro: 'Esta reserva já foi cancelada' };
  }

  // Normalizar papel: se inválido ou ausente, usa 'professor' (padrão seguro)
  const papel = ['professor', 'secretaria'].includes(pedido.papel) ? pedido.papel : 'professor';

  // SPEC-003: Se secretaria, ignora todas as validações de justificativa
  if (papel === 'secretaria') {
    reserva.status = 'cancelada';
    return { status: 204 };
  }

  // SPEC-002: Se professor, valida justificativa se reserva já começou
  const inicio = new Date(reserva.inicio);
  if (agora >= inicio) {
    // Reserva já começou
    if (typeof pedido.justificativa !== 'string' || pedido.justificativa.trim().length === 0) {
      return { status: 400, erro: 'Justificativa obrigatória quando a reserva já começou' };
    }
  }

  // Cancelar a reserva
  reserva.status = 'cancelada';
  return { status: 204 };
}
