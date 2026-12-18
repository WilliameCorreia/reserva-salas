# Plano de Implementação · Lab 2 (SPEC-002: Cancelar Reserva)

**Versão:** 1.0  
**Data:** 2026-12-18  
**Situação:** Pronto para aprovação  

---

## 1. Ambiguidades Resolvidas

A SPEC-002 incluiu decisões já tomadas que eliminam ambiguidades no escopo:

1. **Status de cancelamento:** Reserva cancelada é marcada com status `cancelada` (não deletada). Permite auditoria futura.
   - Implicação: `cancelarReserva()` altera o campo `status` da reserva de `ativa` para `cancelada`.

2. **Critério de "já começou":** Se `agora >= inicio`, a reserva já começou. Sem tolerância de minutos.
   - Implicação: Comparação direta entre timestamps sem margem.

3. **Validação de justificativa:** String vazia ou só espaços em branco não é válida.
   - Implicação: `justificativa.trim().length > 0`.

---

## 2. Critérios de Aceite · Por CA

### CA-1: Cancelamento de reserva futura sem justificativa

| Campo | Descrição |
|-------|-----------|
| **CA** | CA-1 |
| **Teste** | `'CA-1: reserva futura é cancelada sem justificativa'` |
| **Arquivo de teste** | `test/reservas.test.js` |
| **Função afetada** | `cancelarReserva()` (nova em `src/reservas.js`) |
| **Dependência** | Exige que `criarReserva()` adicione `status: 'ativa'` a cada reserva |
| **Risco** | Baixo. Fluxo feliz, sem validações de justificativa. |
| **Resultado esperado** | `{ status: 204 }` (No Content) |

---

### CA-2: Cancelamento de reserva em andamento sem justificativa é recusado

| Campo | Descrição |
|-------|-----------|
| **CA** | CA-2 |
| **Teste** | `'CA-2: reserva em andamento sem justificativa devolve 400'` |
| **Arquivo de teste** | `test/reservas.test.js` |
| **Função afetada** | `cancelarReserva()` em `src/reservas.js` |
| **Dependência** | CA-1. Lógica de comparação `agora >= inicio`. |
| **Risco** | Médio. Exige validação condicional (se começou, justificativa é obrigatória). |
| **Resultado esperado** | `{ status: 400, erro: 'Justificativa obrigatória quando a reserva já começou' }` |

---

### CA-3: Cancelamento de reserva em andamento com justificativa válida

| Campo | Descrição |
|-------|-----------|
| **CA** | CA-3 |
| **Teste** | `'CA-3: reserva em andamento com justificativa válida é cancelada'` |
| **Arquivo de teste** | `test/reservas.test.js` |
| **Função afetada** | `cancelarReserva()` em `src/reservas.js` |
| **Dependência** | CA-2. Mesmo fluxo, validação de justificativa. |
| **Risco** | Baixo. Estende CA-2 com path feliz. |
| **Resultado esperado** | `{ status: 204 }` (No Content) |

---

### CA-4: Cancelamento de ID inexistente devolve 404

| Campo | Descrição |
|-------|-----------|
| **CA** | CA-4 |
| **Teste** | `'CA-4: ID de reserva inexistente devolve 404'` |
| **Arquivo de teste** | `test/reservas.test.js` |
| **Função afetada** | `cancelarReserva()` em `src/reservas.js` |
| **Dependência** | Nenhuma. Validação de entrada. |
| **Risco** | Baixo. Fluxo de erro simples (buscar por ID, não encontrar). |
| **Resultado esperado** | `{ status: 404, erro: 'Reserva não encontrada: {id}' }` |

---

### CA-5: Cancelamento de reserva já cancelada devolve 400

| Campo | Descrição |
|-------|-----------|
| **CA** | CA-5 |
| **Teste** | `'CA-5: reserva já cancelada devolve 400 indicando já foi cancelada'` |
| **Arquivo de teste** | `test/reservas.test.js` |
| **Função afetada** | `cancelarReserva()` em `src/reservas.js` |
| **Dependência** | CA-1 e CA-3. Exige que a reserva tenha `status` e que se verifique `status === 'cancelada'`. |
| **Risco** | Baixo. Validação de estado. |
| **Resultado esperado** | `{ status: 400, erro: 'Esta reserva já foi cancelada' }` |

---

## 3. Ordem de Implementação

Segue a ordem: **teste RED**, depois **implementação mínima**, depois **suíte completa**.

### Fase 1: Setup e CA-1 (Fluxo Feliz)

**Passo 1:** Adicionar `status: 'ativa'` a novas reservas em `criarReserva()`
- Arquivo: `src/reservas.js`
- Mudança: Linha ~37, adicionar `status: 'ativa'` ao objeto `reserva`
- Risco: Pode quebrar testes antigos se não verificarem `status`
- Verificação: Rodar `npm test` após a mudança

**Passo 2:** Escrever teste RED do CA-1
- Arquivo: `test/reservas.test.js`
- Conteúdo: Teste que chama `cancelarReserva(reservas, { id: 1 }, agora)` e espera `{ status: 204 }`
- Verificação: Confirmar que o teste falha (RED)

**Passo 3:** Implementar `cancelarReserva()` mínimo para CA-1
- Arquivo: `src/reservas.js`
- Função nova: `export function cancelarReserva(reservas, pedido, agora = new Date())`
- Lógica mínima:
  1. Validar se `pedido.id` existe
  2. Buscar reserva por ID
  3. Se existe, retornar `{ status: 204 }`
- Verificação: Rodar `npm test` e verificar que CA-1 passa

### Fase 2: CA-2 e CA-3 (Validação Condicional de Justificativa)

**Passo 4:** Escrever testes RED de CA-2 e CA-3
- Arquivo: `test/reservas.test.js`
- CA-2: Reserva em andamento sem justificativa → 400
- CA-3: Reserva em andamento com justificativa → 204
- Verificação: Confirmar RED (testes falham com implementação de CA-1)

**Passo 5:** Estender `cancelarReserva()` para validar justificativa
- Arquivo: `src/reservas.js`
- Lógica:
  1. Se `agora >= reserva.inicio` (já começou) E `!pedido.justificativa` → 400
  2. Se `agora >= reserva.inicio` E `pedido.justificativa.trim().length === 0` → 400
  3. Senão, prosseguir com cancelamento
- Verificação: Rodar `npm test` e verificar que CA-2 e CA-3 passam

### Fase 3: CA-4 e CA-5 (Validações de Estado)

**Passo 6:** Escrever testes RED de CA-4 e CA-5
- Arquivo: `test/reservas.test.js`
- CA-4: ID inexistente → 404
- CA-5: Reserva já cancelada → 400
- Verificação: Confirmar RED

**Passo 7:** Adicionar validações de estado em `cancelarReserva()`
- Arquivo: `src/reservas.js`
- Lógica:
  1. Se ID não existe → `{ status: 404, erro: ... }`
  2. Se `reserva.status === 'cancelada'` → `{ status: 400, erro: 'Esta reserva já foi cancelada' }`
  3. Senão, prosseguir com cancelamento
- Verificação: Rodar `npm test` e verificar que CA-4 e CA-5 passam

### Fase 4: Rota HTTP e Integração

**Passo 8:** Adicionar rota DELETE em `src/app.js`
- Arquivo: `src/app.js`
- Rota: `DELETE /reservas/{id}`
- Padrão:
  ```javascript
  if (req.method === 'DELETE' && url.pathname.match(/^\/reservas\/\d+$/)) {
    const id = parseInt(url.pathname.split('/').pop());
    const pedido = await lerJson(req); // Pega { justificativa } do corpo
    const resultado = cancelarReserva(reservas, { id, ...pedido }, agora());
    return responder(res, resultado.status, resultado.erro ? { erro: resultado.erro } : {});
  }
  ```
- Verificação: Testar manualmente com `curl -X DELETE http://localhost:3000/reservas/1 -H "Content-Type: application/json" -d '{"justificativa":"mudança de agenda"}'`

---

## 4. Fora de Escopo

Conforme SPEC-002:

- ❌ Notificação por e-mail ao responsável (SPEC futura)
- ❌ Login e autenticação (quem pode cancelar qual reserva)
- ❌ Cancelamento recorrente (aplica a toda a série)
- ❌ Auditoria detalhada (registro de quem cancelou e quando)
- ❌ Reembolso ou compensação (gestão de créditos de reserva)

---

## 5. Dependências e Bloqueadores

### Dependência Cruzada: Estrutura de Reserva

**Problema:** A SPEC-002 assume que cada reserva tem um `id`. O código atual em `criarReserva()` já cria `id: reservas.length + 1`, portanto não há bloqueio.

**Verificação:** Confirmar que `test/reservas.test.js` CA-1 (SPEC-001) ainda passa após adicionar `status: 'ativa'`.

### Dependência de Ordem de Testes

**Problema:** Se CA-5 for testado antes de CA-1 ser implementado, o teste tentará cancelar uma reserva já cancelada que não existe.

**Solução:** Implementar CA-1 primeiro. Cada teste de CA posterior cria sua própria reserva no setup.

### Nenhum Bloqueador Identificado

- Sem dependências externas
- Sem mudanças em `.github/`
- Sem autenticação necessária
- Banco de dados em memória (já funciona)

---

## 6. Riscos Técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|-------|---------------|--------|-----------|
| Quebra de testes antigos ao adicionar `status` | **Média** | Baixo | Rodar `npm test` após cada mudança; revisar testes CA-1 (SPEC-001) |
| Comparação de datas com fuso errada | **Baixa** | Alto | Já testado em SPEC-001 CA-3; usar `new Date()` nativo |
| Validação de justificativa muito permissiva | **Baixa** | Médio | Teste RED explícito em CA-2 |
| Perda de reserva cancelada (CA-5 não funciona) | **Baixa** | Alto | Marcar `status: 'cancelada'`, não deletar |

---

## 7. Resumo da Implementação

| Ação | Arquivo | Tipo | Complexidade |
|------|---------|------|--------------|
| Adicionar `status: 'ativa'` a novas reservas | `src/reservas.js` | Alteração | Baixa |
| Criar função `cancelarReserva()` | `src/reservas.js` | Nova | Média |
| Adicionar rota DELETE | `src/app.js` | Alteração | Baixa |
| Escrever testes CA-1 até CA-5 | `test/reservas.test.js` | Novo | Média |

**Total de testes a adicionar:** 5 (um por CA)  
**Total de funções a criar:** 1 (`cancelarReserva()`)  
**Total de rotas a adicionar:** 1 (DELETE `/reservas/{id}`)  
**Linhas de código esperadas:** ~80–100 (função + testes)

---

## 8. Critérios de Aceitação do Plano

✅ Plano cita cada CA de forma separada  
✅ Cada CA tem teste esperado, arquivo e risco identificado  
✅ Ordem de implementação segue RED-GREEN-REFACTOR  
✅ Dependências e bloqueadores mapeados  
✅ Fora de escopo explicitado  
✅ Nenhuma implementação, apenas plano  
✅ Sem commits  

---

## Próximos Passos

1. ✋ **Aguardar aprovação humana** deste plano
2. 🔧 **Entrega** aplica cada passo na ordem listada
3. ✅ **QA** e **Segurança** validam suíte completa
4. 📝 **Contrato** formaliza integração na SPEC-001

