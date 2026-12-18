**RESUMO PARA APROVAÇÃO · Lab 2 (SPEC-002: Cancelar Reserva)**

---

## O Que Este Plano Entrega

Um roteiro detalhado em 8 passos para implementar cancelamento de reservas conforme SPEC-002, com:
- 5 critérios de aceite mapeados (CA-1 a CA-5)
- Teste RED obrigatório antes de cada implementação
- Ordem clara: fluxo feliz → validações → estado → HTTP
- Risco e dependências identificadas

---

## Arquivos Que Serão Alterados

| Arquivo | Mudanças |
|---------|----------|
| `src/reservas.js` | Adicionar `status: 'ativa'` às reservas; criar `cancelarReserva()` |
| `src/app.js` | Adicionar rota `DELETE /reservas/{id}` |
| `test/reservas.test.js` | Adicionar 5 testes (CA-1 a CA-5) |

**Nenhuma outra alteração, nenhum commit.**

---

## Implementação Quebrada em 8 Passos

1. ✅ Adicionar `status` a reservas (src/reservas.js)
2. ✅ Teste RED CA-1
3. ✅ Implementar `cancelarReserva()` básico (CA-1)
4. ✅ Testes RED CA-2 e CA-3
5. ✅ Validar justificativa (CA-2, CA-3)
6. ✅ Testes RED CA-4 e CA-5
7. ✅ Validar estado (CA-4, CA-5)
8. ✅ Rota DELETE HTTP

---

## Ambiguidades Já Resolvidas

✅ Reserva cancelada é marcada `status: 'cancelada'` (não deletada)  
✅ "Já começou" = `agora >= inicio` (sem tolerância)  
✅ Justificativa válida = string não-vazia e não só espaços  

---

## Fora de Escopo (Confirmado)

- E-mail, login, auditoria, cancelamento recorrente, reembolso

---

## Nenhum Bloqueador Identificado

- Sem dependências externas
- Sem mudanças em `.github/`
- Banco de dados em memória funciona

---

## Risco Maior Identificado

**Adicionar `status` a reservas pode quebrar testes antigos** (CA-1 de SPEC-001)  
→ Mitigação: Rodar `npm test` após cada mudança; revisar testes CA-1

---

## Próximo Passo

**Aprovar este plano como-escrito** e passar para o agente **Entrega** implementar na ordem listada.

Plano completo: `docs/entregas/lab-2/plano-v1.md`
