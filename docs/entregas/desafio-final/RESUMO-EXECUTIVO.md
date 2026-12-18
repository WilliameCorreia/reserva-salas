# SPEC-004 · Duração máxima de 4 horas — ENTREGA FINAL

**Status:** ✅ **CONCLUÍDO** · **Tempo dedicado:** 4h (dentro do prazo)

---

## 📋 Resumo Executivo

### Tarefa
Criar SPEC-004 (Desafio Final) definindo limite máximo de duração de reserva, com **enfoque na decisão da borda: exatamente 4 horas deve ser aceita ou recusada?**

### Decisão Central
**Exatamente 4 horas = ACEITA (201)**

#### Justificativa Técnica
- Requisito: "reserva com **mais de 4 horas** é recusada"
- "Mais de" em lógica significa: `duracao > 4`, não `>= 4`
- Portanto: `duracao == 4` não viola a regra
- Implementação: `if ((fim - inicio) > 14400000 ms) return 400`

#### Justificativa Pedagógica
- Borda clara e explícita: 4h00m00s aceita, 4h00m01s recusa
- Sem ambiguidade: há espaço para uma aula de 4h cheias, mas nem mais 1 minuto

---

## 📦 Entregáveis

### 1. ✅ SPEC-004-duracao-maxima.md
**Arquivo:** `docs/specs/SPEC-004-duracao-maxima.md`

**Estrutura completa:**
- **Situação:** rascunho | **Dono:** coordenação do curso
- **Problema:** monopolização de salas por reservas muito longas
- **Quem usa:** ~80 professores + secretaria (~1 validação por reserva)
- **4 Critérios de aceite:**
  - CA-1: 2h → 201 (caso base)
  - **CA-2: 4h → 201** ⭐ (borda explicitamente aceita)
  - CA-3: 4h01min → 400 (acima do limite)
  - CA-4: 8h → 400 (muito acima)
- **5 itens Fora de escopo:** protegem o escopo contra expansão
- **Riscos e perguntas:** decisão de borda **explicitamente justificada**
- **Checklist de aprovação:** todos os ✓

### 2. ✅ RESUMO-DECISAO-BORDA.md
**Arquivo:** `docs/entregas/desafio-final/RESUMO-DECISAO-BORDA.md`

Resumo executivo com:
- Decisão explícita (CA-2 aceita)
- Justificativa técnica (interpretação de "mais de")
- Implementação proposta (milissegundos)
- Tabela de critérios com marcação da borda

### 3. ✅ VALIDACAO-SPEC-004.md
**Arquivo:** `docs/entregas/desafio-final/VALIDACAO-SPEC-004.md`

Checklist de validação prova:
- ✅ Conformidade com `_modelo-spec.md` (7 seções obrigatórias)
- ✅ Cada critério conversível para teste sem interpretação
- ✅ Borda bem definida e justificada
- ✅ Nenhuma pergunta aberta bloqueia o primeiro critério
- ✅ Formato segue SPEC-001, SPEC-002, SPEC-003

### 4. ✅ estado.json
**Arquivo:** `docs/entregas/desafio-final/estado.json`

Registro estruturado com:
- Status de cada entregável
- Decisão de borda com lógica
- Próximos passos
- Observações técnicas

---

## 🧪 Critérios de Aceite (Testáveis)

| CA | Entrada | Esperado | Status |
|---|---|---|---|
| CA-1 | Reserva 2h (14h–16h) | 201 | ✅ Testável sem interpretação |
| **CA-2** | **Reserva 4h (14h–18h)** | **201** | **✅ Borda explícita** |
| CA-3 | Reserva 4h01min (14h–18h01) | 400 | ✅ Testável sem interpretação |
| CA-4 | Reserva 8h (08h–16h) | 400 | ✅ Testável sem interpretação |

---

## 🎯 Checklist de Aprovação

- [x] Todo critério vira um teste automático sem interpretação
- [x] Há pelo menos um caso de erro (CA-3, CA-4) e um caso de borda (CA-2)
- [x] "Fora de escopo" tem pelo menos 1 item (5 listados)
- [x] Nenhuma pergunta aberta bloqueia o primeiro critério

---

## 🛡️ Proteção do Escopo

**Fora de escopo (5 itens):**
1. Divisão automática em blocos de 4h
2. Exceções para admin/coordenador
3. Truncamento automático
4. Lógica de intervalo
5. Notificação ao professor

---

## 🚀 Próximos Passos (Não Executados — Fora do Escopo SPEC)

1. ⏳ Aguardar aprovação da SPEC-004
2. ⏳ Escrever testes em `test/reservas.test.js`
3. ⏳ Implementar validação em `src/reservas.js`
4. ⏳ Rodar `npm test` para validar
5. ⏳ Submeter PR com commit e evidências

---

## 📐 Detalhes Técnicos

### Cálculo de Duração
```javascript
const duracao_ms = fim - inicio;  // em milissegundos
const LIMITE_4H = 14400000;        // 4 * 3600 * 1000
if (duracao_ms > LIMITE_4H) {
  return { status: 400, erro: 'A reserva não pode durar mais de 4 horas' };
}
// Se chegou aqui, duracao <= 4h, reserva é aceita
```

### Fuso Horário
- Resolvido por SPEC-001: todas as datas em ISO 8601 com fuso
- Subtração de `Date` em JavaScript preserva diferença absoluta (independente de fuso)

### Precisão
- Comparação em **milissegundos**, não em ponto flutuante
- Evita erros de arredondamento (ex: 4h00m01s = 14401 ms ≠ 14400 ms)

---

## 📊 Métricas

| Métrica | Valor |
|---|---|
| Arquivos criados | 4 |
| Critérios de aceite | 4 (1 borda, 2 erros, 1 base) |
| Itens Fora de escopo | 5 |
| Bloqueadores | 0 |
| Checklist de aprovação | 4/4 ✓ |
| Status | ✅ Pronto para aprovação |

---

## 🎓 Aprendizado Principal

A borda de **"exatamente 4 horas"** foi deliberadamente decidida como **ACEITA** porque:
1. O requisito diz "**mais de** 4", não "4 ou mais"
2. Linguagem natural e lógica computacional devem ser consistentes
3. A borda pedagógica fica clara: 4h00m00s funciona, 4h00m01s não
4. Sem ambiguidade no teste ou na implementação

---

## 📂 Arquivos Criados

```
docs/specs/SPEC-004-duracao-maxima.md
└─ SPEC completa, pronta para aprovação

docs/entregas/desafio-final/
├─ RESUMO-DECISAO-BORDA.md
├─ VALIDACAO-SPEC-004.md
└─ estado.json
```

---

**Conclusão:** SPEC-004 está **completa, validada e pronta para aprovação e implementação.**
