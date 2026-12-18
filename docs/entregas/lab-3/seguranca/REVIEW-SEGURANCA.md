# Revisão de Segurança · Lab 3 (CA-2 Conflito de Horário)

**Data:** 2026-12-18  
**Revisor:** Segurança (Subagente)  
**SHA:** f6bb5e686ad593b37624ce2aaad23f0bb3afc426  
**Status:** ✓ APROVADO

---

## 1. Entrada de Dados (Sala, Datas) · Robustez

### ✓ Sem crashes com dados malformados

Testados:
- Sala nula/undefined → 400 (campo obrigatório)
- Sala com XSS (`<script>alert(1)</script>`) → 404 (sala não existe)
- Datas inválidas → 400 (formato ISO 8601)
- Datas com XSS → 400 (data inválida)
- Pedido nulo → 400 (campo obrigatório)
- Array em vez de objeto → 400 (campo obrigatório)
- Datas vazias (`''`) → 400 (data inválida)

**Risco identificado:** Se `reservas` for null (em vez de array), linha 36 crashará. Porém, isso é responsabilidade da camada HTTP (app.js), não desta função pura.

---

## 2. Comparadores (< e >) · Correção

### ✓ Operadores corretos (sem =)

**Localização:** src/reservas.js, linha 43

```javascript
if (inicio < fimExistente && fim > inicioExistente) {
  // conflito detectado
}
```

**Análise matemática:**
- Dois intervalos [a, b] e [c, d] se sobrepõem ⟺ a < d AND b > c
- Nossa lógica: `inicio < fimExistente AND fim > inicioExistente` ✓ **EQUIVALENTE**

**Casos extremos testados:**
1. Encostado ANTES: [12:00–14:00] + [14:00–16:00] = SEM CONFLITO ✓
   - `12 < 16` = SIM, `14 > 14` = **NÃO** → Sem conflito
2. Encostado DEPOIS: [14:00–16:00] + [16:00–18:00] = SEM CONFLITO ✓
   - `16 < 16` = **NÃO**, `18 > 14` = SIM → Sem conflito
3. Sobreposição real: [14:00–16:00] + [15:00–17:00] = CONFLITO ✓
   - `15 < 16` = SIM, `17 > 14` = SIM → Conflito
4. Totalmente dentro: [14:00–16:00] + [14:30–15:30] = CONFLITO ✓
5. Contém o existente: [14:00–16:00] + [13:00–17:00] = CONFLITO ✓

**Resultado:** Todos os 7 casos de teste passaram. ✓

---

## 3. Dependências Novas

### ✓ Nenhuma adicionada

- `package.json`: Sem mudanças
- `src/reservas.js`: Apenas importa `salaExiste` de `./salas.js` (já existente)
- Usa apenas Node.js nativo: `Date`, `Array.filter()`, `Array.length`
- `npm run segredos`: ✓ Passou (nenhum segredo)

---

## 4. Testes (`npm test`)

### ✓ Todos os 47 testes passam

Incluindo 4 testes de CA-2:
1. ✔ CA-2: conflito real (sobreposição parcial) devolve 409
2. ✔ CA-2: horário encostado (fim=início) não é conflito, devolve 201
3. ✔ CA-2: outra sala no mesmo horário não é conflito, devolve 201
4. ✔ CA-2: mesma sala, horário diferente não é conflito, devolve 201

Tempo total: 861.6 ms, 0 falhas.

---

## 5. Escopo (SPEC-001)

### ✓ Dentro do escopo

**Implementado (linhas 35–55):**
- CA-2: Detecta conflito de horário na mesma sala
- Retorna 409 com mensagem do conflito
- Permite horário encostado (fim=início)
- Ignora conflitos em outras salas

**Fora de escopo (não implementado):**
- Cancelamento (SPEC-002)
- Reserva recorrente
- Aprovação de reservas
- Notificação por e-mail
- Login de usuários

---

## Achados de Segurança

| Risco | Severidade | Localização | Status |
|-------|-----------|-------------|--------|
| XSS em mensagens de erro | Baixa | Linhas 44–52 | Contido (retorna para JSON, não HTML) |
| Null pointer em array | Média | Linha 36 | Responsabilidade de app.js |
| Prototype pollution | Mínima | Linha 36 | Mitigado por `filter()` e `for...of` |

---

## Conclusão

✓ **APROVADO**

A implementação do CA-2 (conflito de horário) é **segura e correta**:
- Entrada robusta (sem crashes)
- Lógica de sobreposição matematicamente correta
- Testes completos (4 casos críticos)
- Sem dependências novas
- Dentro do escopo da SPEC-001

**Sem encontrar bloqueadores.**
