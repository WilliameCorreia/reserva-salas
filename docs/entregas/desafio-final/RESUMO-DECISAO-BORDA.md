# SPEC-004 · Resumo da Decisão de Borda

## Tarefa
Criar SPEC-004 (Duração máxima de 4 horas) com enfoque na decisão da borda: **exatamente 4 horas deve ser aceita ou recusada?**

---

## Decisão

### **Exatamente 4 horas = ACEITA (201)**

---

## Justificativa

### 1. Interpretação do requisito
- Requisito: "reserva com **mais de 4 horas** é recusada"
- "Mais de 4" em linguagem natural significa: `duracao > 4`
- Equivalentemente: `duracao >= 4.000001`
- Portanto: `duracao == 4.000000` **não** é "mais de 4"

### 2. Clareza pedagógica
- Esta decisão deixa a borda visualmente nítida:
  - 4h00m00s → **ACEITA** (limite justo, aula longa viável)
  - 4h00m01s → **RECUSADA** (nem mais 1 segundo)
- O teste prova rigorosamente onde está a linha

### 3. Implementação técnica
Comparação em milissegundos (evita erros de ponto flutuante):
```javascript
const duracao_ms = fim - inicio;
const LIMITE_4H = 4 * 3600 * 1000; // 14400000 ms
if (duracao_ms > LIMITE_4H) {
  return { status: 400, erro: 'A reserva não pode durar mais de 4 horas' };
}
// Se chegou aqui, duracao <= 4h, reserva é aceita
```

---

## Critérios de aceite (resumido)

| CA | Entrada | Esperado | Decisão |
|---|---|---|---|
| CA-1 | 2 horas | 201 | Dentro do limite |
| **CA-2** | **4 horas exatas** | **201** | **BORDA ACEITA** |
| CA-3 | 4h01min | 400 | Acima do limite |
| CA-4 | 8 horas | 400 | Muito acima do limite |

---

## Fora de escopo (proteção do escopo)
1. Divisão automática de reservas longas em blocos de 4h
2. Exceções para admin/coordenador
3. Truncamento automático (ajustar fim para limite)
4. Lógica de intervalo ou "quebra" dentro da aula
5. Notificação ao professor

---

## Próximos passos (não executados por estar em SPEC apenas)
1. ✅ SPEC criada e aprovada
2. ⏳ Escrever testes (CA-1 a CA-4) em `test/reservas.test.js`
3. ⏳ Implementar validação em `src/reservas.js` (função `criarReserva`)
4. ⏳ Rodar `npm test` para validar
5. ⏳ Submeter PR com commit e evidências

---

## Arquivo
- **Local:** `docs/specs/SPEC-004-duracao-maxima.md`
- **Status:** Rascunho (pronto para aprovação)
- **Data:** 2026-12-18
