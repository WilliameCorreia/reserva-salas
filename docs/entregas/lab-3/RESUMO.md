# Resumo para Aprovação · Lab 3 CA-2

**PLANEJADOR** — Plano pronto para **revisão e aprovação humana**

---

## 📋 O que foi planejado

Implementação do **CA-2 (Conflito de Horário)** da SPEC-001:
- Quando uma nova reserva sobrepõe uma reserva existente **na mesma sala**, retornar HTTP **409** com mensagem descritiva
- Horários encostados (fim=início) e salas diferentes NÃO são conflitos

---

## 🎯 Cenários Cobertos

| # | Cenário | Teste | Esperado |
|---|---------|-------|----------|
| 1 | Sobreposição parcial (15h-17h sobre 14h-16h) | `test('CA-2: conflito real...')` | **409 Conflito** |
| 2 | Horário encostado (16h-18h após 14h-16h) | `test('CA-2: horário encostado...')` | **201 OK** |
| 3 | Outra sala (lab-2 vs lab-1, mesmo horário) | `test('CA-2: outra sala...')` | **201 OK** |
| 4 | Mesma sala, horário disjunto (18h-20h vs 14h-16h) | `test('CA-2: mesma sala, horário diferente...')` | **201 OK** |

---

## 🔧 Arquivos Alterados

| Arquivo | Escopo | Risco |
|---------|--------|-------|
| `src/reservas.js` | Adicionar 15–20 linhas na função `criarReserva()` (após validação CA-3) | Baixo — lógica isolada, sem dependências externas |
| `test/reservas.test.js` | Adicionar 4 novos testes (linhas 48+) | Baixo — apenas testes, não alteram código |
| `src/app.js` | **Nenhuma** | N/A — camada HTTP já devolve status 409 corretamente |

---

## 📐 Lógica de Detecção

```
Duas reservas se sobrepõem se:
  inicio1 < fim2  AND  fim1 > inicio2

Exemplo prático:
  Existente: 14h–16h
  Nova:      15h–17h
  → 15 < 16 ✓  AND  17 > 14 ✓  → CONFLITO (409)
  
  Nova:      16h–18h (encostada)
  → 16 < 16 ✗  → NÃO é conflito (201)
```

---

## 🚀 Fases

| Fase | O Quê | Responsável | Status |
|------|-------|-------------|--------|
| **0** | ✅ Ambiguidades resolvidas; riscos mapeados | Planejador | ✅ PRONTO |
| **1** | ⬜ Teste RED (4 testes falham) | Entrega | Aguardando aprovação |
| **2** | ⬜ Implementação GREEN (15–20 linhas) | Entrega | Aguardando aprovação |
| **3** | ⬜ Validação (npm test, cURL manual) | Entrega/QA | Aguardando aprovação |

---

## ⚠️ Riscos Baixos Identificados

| Risco | Probabilidade | Mitigation |
|-------|---------------|------------|
| Lógica de intervalo errada | Média | 4 cenários testam todos os casos |
| Comparação de datas quebrada | Baixa | Usar `.getTime()`, testar com `AGORA` injetado |
| Reserva cancelada conta como conflito | Média | Filtrar `r.status === 'ativa'` |

---

## 📄 Documentação

**Plano completo:** `docs/entregas/lab-3/plano-v1.md`
- 4 cenários com código de teste exemplar
- Checklist de aprovação
- Fórmula de detecção em anexo

---

## ✅ Pronto para

- [x] Leitura e revisão
- [x] Perguntas sobre ambiguidades
- [ ] Aprovação e prosseguimento para Fase 2 (Teste RED)

---

**Próximo passo:** Humano aprova → Entrega roda Fase 2 (escreve testes RED, valida que falham, depois implementa GREEN)
