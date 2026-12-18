# Plano Lab 4 — Secretaria cancela qualquer reserva

**Especificação:** SPEC-003  
**Data do plano:** 2026-12-18  
**Versão:** v1  
**Status:** Pronto para aprovação  

---

## 1. Ambiguidades resolvidas

### 1.1 Novo parâmetro `papel` em `cancelarReserva`

**Decisão:** O pedido de cancelamento agora recebe um novo campo `papel` que indica o perfil de quem cancela.

**Estrutura:**
```javascript
{
  id: <número>,
  justificativa?: <string>,  // obrigatória se papel=professor E reserva já começou
  papel?: <string>            // 'professor' | 'secretaria', padrão: 'professor'
}
```

**Comportamento:**
- Se `papel` está ausente ou é inválido (não é `'professor'` nem `'secretaria'`), trata como `'professor'` (padrão seguro).
- Valor esperado: será lido do `body` do DELETE por consistência com `id` e `justificativa`.

### 1.2 Regras diferentes por papel

#### Professor (papel = 'professor' ou padrão)
Segue SPEC-002 (CA-1 a CA-5):
- **CA-1:** Reserva futura → cancelada SEM justificativa (204)
- **CA-2:** Reserva em andamento → rejeita sem justificativa (400)
- **CA-3:** Reserva em andamento + justificativa válida → cancelada (204)
- **CA-4:** ID não existe → 404
- **CA-5:** Já cancelada → 400

#### Secretaria (papel = 'secretaria')
SPEC-003 (CA-1 a CA-4), **sem restrição de justificativa**:
- **CA-1:** Reserva futura → cancelada SEM justificativa (204)
- **CA-2:** Reserva em andamento → cancelada SEM justificativa (204) ← **diferença vs. professor**
- **CA-3:** Já cancelada → 400
- **CA-4:** ID não existe → 404

### 1.3 Integração com app.js

A camada HTTP (`src/app.js`) lerá o campo `papel` do `body` do DELETE e o passará junto com `id` e `justificativa` para `cancelarReserva`.

**Exemplo de requisição:**
```bash
DELETE /reservas/123 HTTP/1.1
Content-Type: application/json

{
  "justificativa": "",
  "papel": "secretaria"
}
```

---

## 2. Critérios de aceite e testes

### CA-1 (SPEC-003): Secretaria cancela reserva futura

| Atributo | Valor |
|----------|-------|
| **Descrição** | Dado uma reserva que começa no futuro (em 2 horas), quando a secretaria solicita cancelamento sem justificativa, então a reserva é cancelada (204). |
| **Nome do teste** | `CA-1-SPEC-003: secretaria cancela reserva futura` |
| **Arquivo do teste** | `test/reservas.test.js` |
| **Função alterada** | `cancelarReserva` em `src/reservas.js` |
| **Arquivo alterado** | `src/reservas.js` |
| **Risco** | Baixo. Lógica isolada: se `papel === 'secretaria'`, ignora validação de justificativa mesmo no futuro. |
| **Ordem** | 1º: RED (escrever teste com `papel: 'secretaria'`); 2º: Implementar (adicionar condicional); 3º: GREEN (rodar suite). |

---

### CA-2 (SPEC-003): Secretaria cancela reserva em andamento sem exigência de justificativa

| Atributo | Valor |
|----------|-------|
| **Descrição** | Dado uma reserva que já começou (5 minutos atrás), quando a secretaria solicita cancelamento sem justificativa, então a reserva é cancelada (204) — sem exigência de justificativa (diferença vs. professor em SPEC-002). |
| **Nome do teste** | `CA-2-SPEC-003: secretaria cancela reserva em andamento sem justificativa` |
| **Arquivo do teste** | `test/reservas.test.js` |
| **Função alterada** | `cancelarReserva` em `src/reservas.js` |
| **Arquivo alterado** | `src/reservas.js` |
| **Risco** | Médio. Muda o fluxo lógico: distinguir entre `papel === 'secretaria'` (ignora `agora >= inicio`) e `papel === 'professor'` (exige justificativa). Testar ambos os casos. |
| **Ordem** | 1º: RED (teste com `papel: 'secretaria'`, `agora >= inicio`, sem justificativa); 2º: Implementar (adicionar condicional `if (papel === 'secretaria') { ir direto a cancelamento }`); 3º: GREEN. |

---

### CA-3 (SPEC-003): Secretaria tenta cancelar reserva já cancelada

| Atributo | Valor |
|----------|-------|
| **Descrição** | Dado uma reserva já cancelada, quando a secretaria solicita cancelamento novamente, então recebo 400 indicando que já foi cancelada. |
| **Nome do teste** | `CA-3-SPEC-003: secretaria recebe 400 ao tentar cancelar reserva já cancelada` |
| **Arquivo do teste** | `test/reservas.test.js` |
| **Função alterada** | `cancelarReserva` em `src/reservas.js` |
| **Arquivo alterado** | `src/reservas.js` |
| **Risco** | Muito baixo. Validação existente (CA-5 SPEC-002) reutilizada; basta que `papel` não a contorne. |
| **Ordem** | 1º: RED (teste com `papel: 'secretaria'`, reserva já `status === 'cancelada'`); 2º: Verificar que a validação existente ainda funciona; 3º: GREEN. |

---

### CA-4 (SPEC-003): Secretaria tenta cancelar ID inexistente

| Atributo | Valor |
|----------|-------|
| **Descrição** | Dado um ID de reserva que não existe, quando a secretaria solicita cancelamento, então recebo 404. |
| **Nome do teste** | `CA-4-SPEC-003: secretaria recebe 404 para ID inexistente` |
| **Arquivo do teste** | `test/reservas.test.js` |
| **Função alterada** | `cancelarReserva` em `src/reservas.js` |
| **Arquivo alterado** | `src/reservas.js` |
| **Risco** | Muito baixo. Validação existente (CA-4 SPEC-002) reutilizada; basta que `papel` não a contorne. |
| **Ordem** | 1º: RED (teste com `papel: 'secretaria'`, `id` não existe); 2º: Verificar que validação existente permanece; 3º: GREEN. |

---

## 3. Arquivos afetados

| Arquivo | Tipo | Mudança resumida | Criticidade |
|---------|------|------------------|-------------|
| `src/reservas.js` | Fonte | Adicionar parâmetro `papel` a `cancelarReserva`; implementar lógica de bypass de justificativa para secretaria | Alta |
| `src/app.js` | Fonte | Ler `papel` do `body` do DELETE e passá-lo a `cancelarReserva` | Média |
| `test/reservas.test.js` | Teste | Adicionar 4 testes novos: CA-1, CA-2, CA-3, CA-4 (SPEC-003) | Alta |

---

## 4. Plano de implementação (ordem TDD)

### Passo 1: Escrever testes RED (CA-1 a CA-4, SPEC-003)
**Arquivo:** `test/reservas.test.js`

```javascript
// CA-1: Secretaria cancela reserva futura sem justificativa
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

// CA-2: Secretaria cancela reserva em andamento sem justificativa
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

// CA-3: Secretaria tenta cancelar reserva já cancelada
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

// CA-4: Secretaria recebe 404 para ID inexistente
test('CA-4-SPEC-003: secretaria recebe 404 para ID inexistente', () => {
  const reservas = [];
  const resultado = cancelarReserva(reservas, { id: 999, papel: 'secretaria' }, AGORA);
  
  assert.equal(resultado.status, 404);
  assert.match(resultado.erro, /não encontrada/i);
});
```

**Resultado esperado:** Todos 4 testes FALHAM (RED). ✅

---

### Passo 2: Implementar lógica de `papel` em `cancelarReserva`

**Arquivo:** `src/reservas.js`

**Mudança na assinatura:**
```javascript
/**
 * Tenta cancelar uma reserva.
 * @param {Array} reservas  reservas que já existem
 * @param {object} pedido   { id, justificativa?, papel? }
 *   - id (obrigatório): número da reserva
 *   - justificativa (opcional): obrigatória se papel=professor E reserva já começou
 *   - papel (opcional): 'professor' | 'secretaria', padrão 'professor'
 * @param {Date} agora      momento atual (injetado para o teste controlar o tempo)
 */
export function cancelarReserva(reservas, pedido, agora = new Date()) {
  // CA-4: Validar se a reserva existe
  if (!pedido?.id) {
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
    if (!pedido.justificativa || pedido.justificativa.trim().length === 0) {
      return { status: 400, erro: 'Justificativa obrigatória quando a reserva já começou' };
    }
  }

  // Cancelar a reserva
  reserva.status = 'cancelada';
  return { status: 204 };
}
```

**Resultado esperado:** Testes CA-1, CA-2, CA-3, CA-4 PASSAM. Testes CA-1 a CA-5 (SPEC-002) continuam passando.

---

### Passo 3: Implementar leitura de `papel` em `app.js`

**Arquivo:** `src/app.js`

**Mudança no DELETE:**
```javascript
if (req.method === 'DELETE' && url.pathname.match(/^\\/reservas\\/\\d+$/)) {
  const id = parseInt(url.pathname.split('/').pop());
  const pedido = await lerJson(req);
  // papel já vem no pedido; será normalizado em cancelarReserva
  const resultado = cancelarReserva(reservas, { id, ...pedido }, agora());
  return responder(res, resultado.status, resultado.erro ? { erro: resultado.erro } : {});
}
```

**Nota:** A linha já estava correta (`{ id, ...pedido }`). O novo campo `papel` será automaticamente incluído do `body`.

**Resultado esperado:** Todos os testes continuam passando. ✅

---

### Passo 4: Rodar suite completa e verificar cobertura

```bash
npm test
```

**Resultado esperado:**
- ✅ Todos os testes de criação (SPEC-001)
- ✅ Todos os testes de cancelamento professor (SPEC-002, CA-1 a CA-5)
- ✅ Todos os testes de cancelamento secretaria (SPEC-003, CA-1 a CA-4)
- ✅ Sem regressão

---

## 5. Validações de segurança

### Validação 1: `papel` inválido → trata como professor
Se um cliente envia `{ papel: 'admin' }` ou `{ papel: null }`, a função normaliza para `'professor'` (caso conservador).

**Teste implícito:** Não há teste explícito, mas qualquer teste de CA-2 (professor em andamento) com `papel` ausente deve passar.

### Validação 2: Secretaria não contorna verificação de cancelamento
Mesmo sendo secretaria, não pode cancelar uma reserva já cancelada (CA-3).

**Teste explícito:** CA-3-SPEC-003.

### Validação 3: Secretaria não contorna verificação de ID
Mesmo sendo secretaria, recebe 404 para ID inexistente (CA-4).

**Teste explícito:** CA-4-SPEC-003.

---

## 6. Riscos e mitigações

| Risco | Probabilidade | Impacto | Mitigação |
|-------|---------------|--------|-----------|
| **R1:** Secretaria bypassa validação de cancelamento duplo | Média | Alto | Teste CA-3 garante que `status === 'cancelada'` é checado **antes** de avaliar `papel`. |
| **R2:** Professor recebe behavior de secretaria por bug | Média | Alto | Teste comparativo: CA-2 SPEC-002 (professor sem justificativa = 400) vs. CA-2 SPEC-003 (secretaria sem justificativa = 204). |
| **R3:** `app.js` não repassa `papel` | Baixa | Alto | Verificar manualmente que `{ id, ...pedido }` inclui `papel` do JSON do request. |
| **R4:** Quebra de testes SPEC-002 existentes | Baixa | Crítico | Rodar `npm test` inteiro após cada passo; exigir 100% de testes passando antes de aprovar. |

---

## 7. Fora de escopo

As seguintes funcionalidades **não são** implementadas neste Lab:
- ✗ Autenticação real ou verificação de credenciais.
- ✗ Auditoria (registro de quem cancelou e quando).
- ✗ Notificação por e-mail ao responsável.
- ✗ Cancelamento em lote.
- ✗ Alteração de `criarReserva`.
- ✗ Mudanças em `.github/` ou `.claude/settings.json`.

---

## 8. Checklist de aprovação

- [ ] Lido e entendido por: (nome, iniciais)
- [ ] Ambiguidades resolvidas? ✅
- [ ] Testes especificam todos os CA? ✅
- [ ] Arquivos afetados claros? ✅
- [ ] Ordem TDD explícita? ✅
- [ ] Riscos documentados? ✅
- [ ] Fora de escopo claro? ✅

---

## Próximos passos (após aprovação)

1. **Entrega** escreve 4 testes RED em `test/reservas.test.js`.
2. `npm test` → 4 testes falham, resto passa.
3. **Entrega** implementa lógica em `src/reservas.js`.
4. `npm test` → todos passam.
5. **QA** verifica com cliente (curl/Postman).
6. **Entrega** faz commit e PR com evidências.

---

**Plano preparado por:** Planejador  
**Data:** 2026-12-18  
**Versão:** v1  
