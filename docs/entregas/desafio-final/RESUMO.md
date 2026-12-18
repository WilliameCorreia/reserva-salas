# Resumo para aprovação · Desafio Final (SPEC-004)

## O que foi planejado

Plano completo para implementar a **duração máxima de 4 horas** em reservas, seguindo SPEC-004.

---

## Decisões já aprovadas (não precisa perguntar de novo)

✅ **Exatamente 4h = aceita (201)**  
✅ **Comparação:** `(fim - inicio) > 14400000 ms` (uso de `>`, não `>=`)  
✅ **Fuso horário:** já resolvido pela SPEC-001 (ISO 8601)  
✅ **Mensagem de erro:** deve informar "limite é 4 horas"

---

## Critérios de aceite mapeados

| CA | Duração | Esperado | Teste |
|----|---------|----------|-------|
| CA-1 | 2h | 201 ✅ | Nova em Desafio Final |
| CA-2 | Exatamente 4h | 201 ✅ | Nova em Desafio Final |
| CA-3 | 4h01min | 400 ❌ | Nova em Desafio Final |
| CA-4 | 8h | 400 ❌ | Nova em Desafio Final |

---

## Ordem de trabalho (RED-GREEN-REFACTOR)

**Passo 1 (RED):** Escrever 4 testes novos em `test/reservas.test.js`  
→ CA-1 e CA-2 passam automaticamente  
→ CA-3 e CA-4 falham (sem implementação)

**Passo 2 (GREEN):** Adicionar validação em `src/reservas.js` (linha 33–35)  
```javascript
const duracao = fim - inicio;
const DURACAO_MAXIMA_MS = 4 * 60 * 60 * 1000;
if (duracao > DURACAO_MAXIMA_MS) {
  return { status: 400, erro: 'A duração máxima de uma reserva é 4 horas.' };
}
```
→ Todos os 4 testes passam

**Passo 3 (REFACTOR):** Rodar `npm test` completo, verificar ausência de regressões

---

## Arquivos afetados

| Arquivo | Localização | O quê |
|---------|-------------|--------|
| `docs/entregas/desafio-final/plano-v1.md` | Nova | Plano (criado ✅) |
| `test/reservas.test.js` | Linha 253+ | 4 testes novos |
| `src/reservas.js` | Linha 33–35 | 3–4 linhas de validação |

---

## Riscos identificados

🟡 **Médio:** Comparação `>=` em vez de `>` gera resultado errado em CA-2  
🟡 **Médio:** Inserção de código em local errado quebra lógica de conflito  

**Mitigação:** Revisar SPEC-004 durante implementação; testes CA-2, CA-3, CA-4 validam isso.

---

## Próximas etapas

1. ✋ **AGUARDAR aprovação deste plano**
2. 🎯 Implementador executa ordem RED-GREEN-REFACTOR
3. 🔍 QA valida 4 casos de teste
4. ✅ Entregar com evidência `npm test` ✅

---

**Responsabilidade do Planejador:** ✅ ENTREGUE  
**Próximo:** Implementador (após aprovação)
