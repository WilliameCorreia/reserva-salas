# Plano v1 · Desafio Final · Duração máxima de 4 horas

**SPEC:** SPEC-004 (rascunho)  
**Dono:** coordenação do curso  
**Data:** 2026-12-18  
**Duração estimada:** 4 horas  

---

## 1. Ambiguidades resolvidas (decisões já aprovadas)

| Decisão | Valor | Fonte |
|---------|-------|-------|
| Duração exatamente 4h | ✅ Aceita (201) | SPEC-004, CA-2 |
| Comparação | `>` não `>=` | SPEC-004 · "mais de 4" |
| Fórmula em ms | `(fim - inicio) > 14400000` | SPEC-004 · 4h = 14400000 ms |
| Fuso horário | ISO 8601 (já resolvido) | SPEC-001 |
| Mensagem de erro | Deve informar "limite é 4 horas" | SPEC-004, CA-3 |

---

## 2. Critérios de aceite e testes

### CA-1: Duração de 2 horas → aceita (201)

| Item | Valor |
|------|-------|
| **Teste** | `Desafio Final: CA-1 — duração de 2h é aceita (201)` |
| **Arquivo** | `test/reservas.test.js` (nova seção) |
| **Entrada** | inicio: `2026-12-01T14:00:00-03:00`, fim: `2026-12-01T16:00:00-03:00` |
| **Esperado** | `status: 201` + `reserva.sala === 'lab-1'` |
| **Lógica afetada** | Nenhuma (passa com o mínimo implementado em CA-3) |
| **Risco** | Baixo — sem dependências |

---

### CA-2: Duração exatamente 4 horas → aceita (201)

| Item | Valor |
|------|-------|
| **Teste** | `Desafio Final: CA-2 — duração exatamente 4h é aceita (201)` |
| **Arquivo** | `test/reservas.test.js` (nova seção) |
| **Entrada** | inicio: `2026-12-01T14:00:00-03:00`, fim: `2026-12-01T18:00:00-03:00` |
| **Esperado** | `status: 201` + `reserva.sala === 'lab-1'` |
| **Lógica afetada** | Nenhuma se comparação for `>` (não `>=`) |
| **Risco** | **Crítico:** a borda (`>` vs `>=`) determina o resultado. |

---

### CA-3: Duração 4h01min → erro 400 com mensagem

| Item | Valor |
|------|-------|
| **Teste** | `Desafio Final: CA-3 — duração > 4h recebe 400 com limite` |
| **Arquivo** | `test/reservas.test.js` (nova seção) |
| **Entrada** | inicio: `2026-12-01T14:00:00-03:00`, fim: `2026-12-01T18:01:00-03:00` (4h01min) |
| **Esperado** | `status: 400` + `erro.match(/4 horas/i)` |
| **Lógica afetada** | `src/reservas.js` função `criarReserva()` — adicionar validação após linha 33 (CA-3 do SPEC-001) e antes do TODO CA-2 existente |
| **Risco** | Alto — ponto de inserção exato, pode quebrar lógica existente se não posicionado corretamente |

---

### CA-4: Duração de 8 horas → erro 400 com mensagem

| Item | Valor |
|------|-------|
| **Teste** | `Desafio Final: CA-4 — duração 8h recebe 400 com limite` |
| **Arquivo** | `test/reservas.test.js` (nova seção) |
| **Entrada** | inicio: `2026-12-01T08:00:00-03:00`, fim: `2026-12-01T16:00:00-03:00` (8h) |
| **Esperado** | `status: 400` + `erro.match(/4 horas/i)` |
| **Lógica afetada** | Mesma que CA-3 (mesma validação) |
| **Risco** | Baixo — reutiliza a mesma lógica de CA-3 |

---

## 3. Ordem de implementação (RED-GREEN-REFACTOR)

### Passo 1: Escrever todos os 4 testes (RED)
- Adicionar seção `// Desafio Final (SPEC-004)` em `test/reservas.test.js`
- Implementar os 4 testes de CA-1, CA-2, CA-3, CA-4
- Executar `npm test` — confirmar que CA-3 e CA-4 **falham**
- CA-1 e CA-2 **passam** sem modificação de código

### Passo 2: Implementar validação de duração (GREEN)
- Arquivo: `src/reservas.js`, função `criarReserva()`
- **Localização:** após linha 33 (após validação CA-3 SPEC-001) e antes da linha 35 (conflito de horário)
- **Código a adicionar:**
  ```javascript
  // CA-1,2,3,4 (SPEC-004): validar duração máxima de 4 horas
  const duracao = fim - inicio; // em milissegundos
  const DURACAO_MAXIMA_MS = 4 * 60 * 60 * 1000; // 14400000 ms
  if (duracao > DURACAO_MAXIMA_MS) {
    return { status: 400, erro: 'A duração máxima de uma reserva é 4 horas.' };
  }
  ```
- Executar `npm test` — confirmar que todos os 4 testes **passam**

### Passo 3: Verificar (REFACTOR / QA)
- Executar `npm test` completo
- Nenhum teste deve quebrar
- Confirmar mensagem de erro menciona "4 horas"

---

## 4. Arquivos afetados

### A criar:
- `docs/entregas/desafio-final/plano-v1.md` ← este arquivo

### A modificar:

#### `test/reservas.test.js`
- **Localização:** após linha 251 (após testes SPEC-003)
- **Adição:** nova seção com 4 testes
- **Risco:** baixo — testes são isolados

#### `src/reservas.js`
- **Localização:** após linha 33, antes da linha 35
- **Adição:** 3–4 linhas de validação de duração
- **Risco:** médio — inserção entre duas lógicas críticas (past-check e conflict-check)

---

## 5. Verificação pré-construção

| Item | Status | Evidência |
|------|--------|-----------|
| SPEC-004 lida completa | ✅ | SPEC-004 traduzida; CA-1 a CA-4 mapeados |
| Decisão de borda clara | ✅ | CA-2 = `>`, não `>=` |
| Localização de código exata | ✅ | Linha 33 → 35 em `src/reservas.js` |
| Ordem de testes definida | ✅ | RED (todos os 4), GREEN (implementação), REFACTOR (npm test) |
| Mensagem de erro especificada | ✅ | "A duração máxima de uma reserva é 4 horas." |
| Sem dependência de SPEC-002/003 | ✅ | Validação é independente de cancelamento |
| Sem .github/ ou .claude/ | ✅ | Nenhuma alteração autorizada nessas pastas |

---

## 6. Riscos e mitigação

| Risco | Probabilidade | Impacto | Mitigação |
|-------|--------------|--------|-----------|
| Comparação `>=` em vez de `>` gera erro em CA-2 | Média | Alto | Revisar SPEC-004 durante implementação; teste CA-2 é a prova |
| Inserção em local errado quebra validação de conflito | Média | Alto | Usar comentário exato no código; inserir antes da linha 35 |
| Mensagem de erro não menciona "4 horas" | Baixa | Médio | CA-3 e CA-4 testam mensagem com regex `/4 horas/i` |
| npm test falha por outro motivo (dependência rompida) | Baixa | Baixo | Rodar npm test completo antes de entregar |

---

## 7. Próximas etapas (após aprovação)

1. ✋ **Aguardar aprovação da versão exata deste plano** (AGENTS.md, linha 42)
2. 🎯 Implementador: seguir ordem RED-GREEN-REFACTOR
3. 🔍 QA: validar comportamento descrito na CA-1 a CA-4
4. ✅ Entregar commit com evidência de `npm test` passando

---

**Versão:** 1  
**Estado:** Pronto para aprovação humana  
**Próximo passo:** Implementador lê este plano e executa Passo 1 (escrever testes)
