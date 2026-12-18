# Resumo Executivo — Lab 4: Secretaria cancela qualquer reserva

**Data:** 18 de dezembro de 2026  
**Especificação:** SPEC-003  
**Versão do plano:** v1  

---

## O que foi planejado

Implementação de um **novo papel "secretaria"** que pode cancelar qualquer reserva sem restrições de justificativa, mesmo que a aula já tenha começado.

### Mudança principal

Adicionar um parâmetro `papel` ao endpoint DELETE `/reservas/{id}`:

```bash
DELETE /reservas/123 HTTP/1.1
Content-Type: application/json

{
  "papel": "secretaria",
  "justificativa": ""  # Secretaria ignora isso
}
```

---

## Ambiguidades resolvidas

1. **Como distinguir secretaria de professor?** → Campo `papel` no body do DELETE
2. **Secretaria precisa de justificativa?** → Não, **ignora** validação mesmo se reserva começou
3. **Papel inválido ou ausente?** → Trata como `'professor'` (padrão seguro)
4. **Secretaria pode cancelar reserva cancelada?** → Não, retorna 400 (mesma regra)

---

## 4 Critérios de aceite (CA-1 a CA-4, SPEC-003)

| CA | Cenário | Resultado esperado | Teste novo |
|----|---------|-------------------|-----------|
| **CA-1** | Secretaria cancela reserva futura, sem justificativa | 204 ✅ | Novo |
| **CA-2** | Secretaria cancela reserva em andamento, sem justificativa | 204 ✅ | Novo |
| **CA-3** | Secretaria tenta cancelar reserva já cancelada | 400 ❌ | Novo |
| **CA-4** | Secretaria tenta cancelar ID inexistente | 404 ❌ | Novo |

**Diferença vs. professor (SPEC-002):** Professor em CA-2 (reserva em andamento) recebe **400 sem justificativa**. Secretaria recebe **204** (cancela mesmo assim).

---

## Arquivos afetados

| Arquivo | Mudança |
|---------|---------|
| `src/reservas.js` | Adicionar parâmetro `papel` a `cancelarReserva`; lógica: se `papel === 'secretaria'`, ignora validação de justificativa |
| `src/app.js` | Nenhuma mudança (já passa `{ id, ...pedido }`) |
| `test/reservas.test.js` | +4 testes: CA-1, CA-2, CA-3, CA-4 (SPEC-003) |

---

## Ordem de implementação (TDD)

1. **RED:** Escrever 4 testes novos em `test/reservas.test.js` → `npm test` falha
2. **GREEN:** Implementar lógica em `src/reservas.js` → `npm test` passa
3. **VERIFY:** Todos os testes (SPEC-001, SPEC-002, SPEC-003) devem passar

---

## Riscos

| Risco | Mitigação |
|-------|-----------|
| Professor recebe behavior de secretaria | Teste comparativo: CA-2 SPEC-002 (400) vs. CA-2 SPEC-003 (204) |
| Secretaria contorna validação de duplicação | CA-3 testa que `status === 'cancelada'` é checado primeiro |
| Regressão em SPEC-001 ou SPEC-002 | Rodar suite completa após cada mudança |

---

## Fora de escopo

❌ Autenticação real  
❌ Auditoria de cancelamento  
❌ Notificação por e-mail  
❌ Cancelamento em lote  
❌ Alteração de `criarReserva`  

---

## Checklist para Aprovação

- [ ] Ambiguidades resolvidas claramente?
- [ ] 4 CAs transformados em testes?
- [ ] Arquivos afetados documentados?
- [ ] Ordem TDD explícita?
- [ ] Riscos mitigados?
- [ ] Plano completo em `docs/entregas/lab-4/plano-v1.md`?

---

## Próximo passo

**Aguardando aprovação humana da versão exata deste plano.**

Após aprovação:
1. Entrega escreve testes RED
2. Entrega implementa
3. QA testa
4. Commit + PR com evidências

---

**Planejador**  
Projeto: reserva-salas-agentico  
18 de dezembro de 2026
