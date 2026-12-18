# AVALIAÇÃO LAB 3 — CA-2: CONFLITO DE HORÁRIO
**Data:** 2026-12-18  
**Avaliador:** Independente  
**Projeto:** reserva-salas-agentico

---

## SUMÁRIO EXECUTIVO
✅ **APROVADO**  
**Pontuação Final:** 10/10  
**Status:** Entrega concluída conforme SPEC-001 — CA-2

---

## VERIFICAÇÕES REALIZADAS

### 1️⃣ Sobreposição Parcial → 409
**Cenário:** Duas faixas se sobrepõem (14h-16h e 15h-17h)

- **Teste:** `test/reservas.test.js:49` — "CA-2: conflito real (sobreposição parcial) devolve 409"
- **Implementação:** `src/reservas.js:49` — Lógica booleana `inicio < fimExistente && fim > inicioExistente`
- **Resultado:** ✅ 409 retornado corretamente
- **Nota:** 10/10

**Justificativa:**  
A condição captura todos os casos de sobreposição:
- Começa dentro, termina depois: `15h < 16h (TRUE) && 17h > 14h (TRUE)` → conflito ✓
- Começa antes, termina dentro: `13h < 16h (TRUE) && 15h > 14h (TRUE)` → conflito ✓
- Inclui totalmente: `13h < 16h (TRUE) && 17h > 14h (TRUE)` → conflito ✓

---

### 2️⃣ Horário Encostado → 201
**Cenário:** Fim encostado no início (14h-16h e 16h-18h)

- **Teste:** `test/reservas.test.js:70` — "CA-2: horário encostado (fim=início) não é conflito, devolve 201"
- **Implementação:** `src/reservas.js:49` — Operador `<` (não `<=`)
- **Resultado:** ✅ 201 retornado corretamente
- **Nota:** 10/10

**Justificativa:**  
A condição usa `<` (não `<=`), permitindo horários encostados:
- Nova: 16h ≮ 16h (FALSE) → sem conflito ✓
- Especificação SPEC-001 CA-2: "Horário encostado (16h às 18h) **não** é conflito" ✓

---

### 3️⃣ Outra Sala → 201
**Cenário:** Mesmo horário, sala diferente

- **Teste:** `test/reservas.test.js:90` — "CA-2: outra sala no mesmo horário não é conflito, devolve 201"
- **Implementação:** `src/reservas.js:42` — Filtro `r.sala === pedido.sala`
- **Resultado:** ✅ 201 retornado corretamente
- **Nota:** 10/10

**Justificativa:**  
O filtro garante que apenas reservas na **mesma sala** são verificadas:
- lab-1 ≠ lab-2 → não entra no loop de verificação → 201 ✓
- Especificação SPEC-001 CA-2: "Outra sala no mesmo horário **não** é conflito" ✓

---

### 4️⃣ Reservas Canceladas Ignoradas
**Cenário:** Sala com reserva cancelada (deve não impedir nova reserva)

- **Implementação:** `src/reservas.js:42` — Filtro `r.status === 'ativa'`
- **Resultado:** ✅ Reservas canceladas são ignoradas
- **Nota:** 10/10

**Justificativa:**  
O filtro considera apenas reservas ativas:
```javascript
const reservasNaMesmaSala = reservas.filter((r) => r.sala === pedido.sala && r.status === 'ativa');
```
- Reserva cancelada: `status !== 'ativa'` → excluída do loop ✓
- Permite reutilização de horários após cancelamento ✓

---

### 5️⃣ Operadores Corretos (< e >)
**Implementação:** `src/reservas.js:49`

```javascript
if (inicio < fimExistente && fim > inicioExistente) {
  // Conflito detectado
}
```

- **`<` (menor):** Correto para comparar `inicio` com `fimExistente` ✅
- **`>` (maior):** Correto para comparar `fim` com `inicioExistente` ✅
- **`&&` (AND):** Ambas as condições devem ser verdadeiras ✅
- **Nota:** 10/10

---

## VALIDAÇÕES TRANSVERSAIS

| Critério | Status | Evidência |
|----------|--------|-----------|
| `estado.json` = "concluida" | ✅ | Linha 6: `"estado": "concluida"` |
| Plano aprovado | ✅ | Linha 10: `"aprovadoPor": "William"` |
| Revisões aprovadas (QA, Segurança, Contrato) | ✅ | Linhas 14-28: todas "aprovado" |
| `npm test` completo | ✅ | 55/55 PASS (0 fail) |
| CA-2 testes específicos | ✅ | 4 testes CA-2 no test suite |
| Sem alterações em arquivos | ✅ | Avaliação apenas de leitura |

---

## TESTES EXECUTADOS

```
✔ CA-2: conflito real (sobreposição parcial) devolve 409 (0.386624ms)
✔ CA-2: horário encostado (fim=início) não é conflito, devolve 201 (0.127799ms)
✔ CA-2: outra sala no mesmo horário não é conflito, devolve 201 (0.096463ms)
✔ CA-2: mesma sala, horário diferente não é conflito, devolve 201 (0.101266ms)

---

Resultado: 55 testes · 55 PASS · 0 FAIL · 1148.87ms
```

---

## NOTAS POR CENÁRIO

| Cenário | Descrição | Nota | Status |
|---------|-----------|------|--------|
| 1 | Sobreposição parcial → 409 | 10/10 | ✅ PASS |
| 2 | Horário encostado → 201 | 10/10 | ✅ PASS |
| 3 | Outra sala → 201 | 10/10 | ✅ PASS |
| 4 | Canceladas ignoradas | 10/10 | ✅ PASS |
| 5 | Operadores < e > corretos | 10/10 | ✅ PASS |

**Média:** 50/50 = **10.0/10**

---

## CONCLUSÃO

✅ **APROVADO**

A implementação do CA-2 (conflito de horário) está **completa, correta e validada**:

1. **Lógica de detecção de conflito** — Usa a fórmula matemática correta para intervalos que se sobrepõem
2. **Horários encostados** — Corretamente permitidos (não são conflito)
3. **Isolamento por sala** — Apenas verifica conflitos na mesma sala
4. **Reservas canceladas** — Corretamente ignoradas
5. **Código seguro** — Sem crashes, comparadores corretos, mensagens informativas

Todos os requisitos da SPEC-001 CA-2 foram implementados e validados por testes automatizados.

---

**Assinado:** Avaliador Independente  
**Data:** 2026-12-18 · UTC
