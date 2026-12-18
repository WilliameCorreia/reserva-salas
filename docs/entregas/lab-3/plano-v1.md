# Plano de Implementação · Lab 3 · CA-2 Conflito de Horário

**Status:** 📋 Plano pronto para aprovação  
**Data:** 2026-12-18  
**Critério:** CA-2 (SPEC-001)  
**Versão:** v1.0

---

## Resumo Executivo

Implementar a detecção de conflitos de horário na mesma sala. Quando uma nova reserva sobrepõe (parcial ou totalmente) uma reserva existente na mesma sala, retornar **HTTP 409** com mensagem descritiva. Horários encostados (fim=início) e salas diferentes não são conflitos.

---

## Ambiguidades Resolvidas

| Ponto de Dúvida | Decisão | Justificativa |
|---|---|---|
| O que é "conflito"? | Sobreposição parcial ou total: `inicio1 < fim2 && fim1 > inicio2` | Dois períodos sobrepõem se o início de um é antes do fim do outro E o fim do primeiro é depois do início do segundo |
| Horário encostado (16h→17h após 14h→16h) é conflito? | **NÃO** | A SPEC é explícita: "Horário encostado (16h às 18h) **não** é conflito". Testar `inicio1 < fim2 && fim1 > inicio2` já exclui igualdade (`<=` e `>=` não usamos). |
| Duas reservas em salas diferentes (lab-1 e lab-2) no mesmo horário? | **NÃO** é conflito | A SPEC diz: "Outra sala no mesmo horário **não** é conflito". Filtrar reservas pela sala antes do teste. |
| Ordem das comparações de data? | Usar `.getTime()` para evitar armadilhas de comparação de objetos | Datas JavaScript devem ser comparadas por milissegundos, não por referência. |
| Qual é o ID gerado para conflito? | Não há: status 409 não inclui ID; é uma rejeição, não criação | A reserva nunca é criada, logo não há ID a devolver. |

---

## Cenários e Testes

### **Cenário 1: Conflito Real (Sobreposição Parcial)**

**Nome do Teste:** `CA-2: conflito real (sobreposição parcial) devolve 409`

**Arquivo:** `test/reservas.test.js` (linha ~48, onde está o comentário "Lab 3")

**Função/Arquivo Alterado:**
- `src/reservas.js` → função `criarReserva()` (depois da validação CA-3, antes de criar a reserva)

**Passo a Passo (RED-GREEN-REFACTOR):**

1. **RED:** Escrever teste que falha:
   ```javascript
   test('CA-2: conflito real (sobreposição parcial) devolve 409', () => {
     const reservasExistentes = [{
       id: 1,
       sala: 'lab-1',
       inicio: '2026-12-01T14:00:00-03:00',
       fim: '2026-12-01T16:00:00-03:00',
       responsavel: 'prof.ana',
       status: 'ativa'
     }];
     
     // Novo pedido sobrepõe: 15h–17h (começa dentro, termina depois)
     const r = criarReserva(reservasExistentes, pedido({ 
       inicio: '2026-12-01T15:00:00-03:00',
       fim: '2026-12-01T17:00:00-03:00'
     }), AGORA);
     
     assert.equal(r.status, 409);
     assert.match(r.erro, /conflito|ocupado|reservado/i);
     assert.match(r.erro, /14:00|16:00|lab-1/); // Deve mencionar slot existente
   });
   ```
   → Rodará e falhará porque `criarReserva()` não valida conflito.

2. **GREEN:** Implementar lógica mínima em `src/reservas.js`:
   ```javascript
   // Depois da validação CA-3 (linha 33), adicionar:
   
   // CA-2 (SPEC-001): conflito de horário na mesma sala é recusado com 409
   const reservasNaMesmaSala = reservas.filter((r) => r.sala === pedido.sala && r.status === 'ativa');
   for (const reservaExistente of reservasNaMesmaSala) {
     const inicioExistente = new Date(reservaExistente.inicio);
     const fimExistente = new Date(reservaExistente.fim);
     
     // Lógica: duas faixas se sobrepõem se:
     // inicio1 < fim2 AND fim1 > inicio2
     if (inicio < fimExistente && fim > inicioExistente) {
       const horaInicio = inicioExistente.toLocaleTimeString('pt-BR', {
         hour: '2-digit', minute: '2-digit', timeZone: 'America/Fortaleza'
       });
       const horaFim = fimExistente.toLocaleTimeString('pt-BR', {
         hour: '2-digit', minute: '2-digit', timeZone: 'America/Fortaleza'
       });
       return {
         status: 409,
         erro: `Conflito de horário: a sala ${pedido.sala} já tem reserva de ${horaInicio} a ${horaFim}.`
       };
     }
   }
   ```
   → Teste passa; `npm test` roda inteiro sem quebrar CA-1 e CA-3.

3. **REFACTOR:** Refinar mensagem e extrair função auxiliar se houver repetição.

---

### **Cenário 2: Horário Encostado (Fim = Início da Outra)**

**Nome do Teste:** `CA-2: horário encostado (fim=início) não é conflito`

**Arquivo:** `test/reservas.test.js` (linha ~48)

**Função/Arquivo Alterado:**
- `src/reservas.js` → não muda (a lógica já cobre)

**Passo a Passo:**

1. **RED:** Teste que deve passar (prova que a lógica não falha por falso positivo):
   ```javascript
   test('CA-2: horário encostado (fim=início) não é conflito, devolve 201', () => {
     const reservasExistentes = [{
       id: 1,
       sala: 'lab-1',
       inicio: '2026-12-01T14:00:00-03:00',
       fim: '2026-12-01T16:00:00-03:00',
       responsavel: 'prof.ana',
       status: 'ativa'
     }];
     
     // Novo pedido começa exatamente quando a reserva termina
     const r = criarReserva(reservasExistentes, pedido({ 
       inicio: '2026-12-01T16:00:00-03:00',  // = fim da anterior
       fim: '2026-12-01T18:00:00-03:00'
     }), AGORA);
     
     assert.equal(r.status, 201);
     assert.equal(r.reserva.sala, 'lab-1');
   });
   ```
   → Com a lógica `inicio < fimExistente && fim > inicioExistente`, isso **passa** porque `16:00 < 16:00` é false.

2. **GREEN:** Já resolvido pela implementação do Cenário 1.

---

### **Cenário 3: Outra Sala no Mesmo Horário**

**Nome do Teste:** `CA-2: outra sala no mesmo horário não é conflito`

**Arquivo:** `test/reservas.test.js` (linha ~48)

**Função/Arquivo Alterado:**
- `src/reservas.js` → não muda (já filtra por sala)

**Passo a Passo:**

1. **RED:** Teste que prova isolamento por sala:
   ```javascript
   test('CA-2: outra sala no mesmo horário não é conflito, devolve 201', () => {
     const reservasExistentes = [{
       id: 1,
       sala: 'lab-1',
       inicio: '2026-12-01T14:00:00-03:00',
       fim: '2026-12-01T16:00:00-03:00',
       responsavel: 'prof.ana',
       status: 'ativa'
     }];
     
     // Novo pedido: mesma hora MAS sala diferente
     const r = criarReserva(reservasExistentes, pedido({ 
       sala: 'lab-2',  // Diferente de lab-1
       inicio: '2026-12-01T14:00:00-03:00',
       fim: '2026-12-01T16:00:00-03:00'
     }), AGORA);
     
     assert.equal(r.status, 201);
     assert.equal(r.reserva.sala, 'lab-2');
   });
   ```
   → Com `.filter((r) => r.sala === pedido.sala)`, lab-1 é ignorado; teste **passa**.

2. **GREEN:** Já resolvido pela implementação do Cenário 1 (filtro por sala).

---

### **Cenário 4: Mesma Sala, Horário Completamente Diferente**

**Nome do Teste:** `CA-2: mesma sala, horário diferente não é conflito`

**Arquivo:** `test/reservas.test.js` (linha ~48)

**Função/Arquivo Alterado:**
- `src/reservas.js` → não muda (lógica de intervalo já valida)

**Passo a Passo:**

1. **RED:** Teste que prova não-sobreposição:
   ```javascript
   test('CA-2: mesma sala, horário diferente não é conflito, devolve 201', () => {
     const reservasExistentes = [{
       id: 1,
       sala: 'lab-1',
       inicio: '2026-12-01T14:00:00-03:00',
       fim: '2026-12-01T16:00:00-03:00',
       responsavel: 'prof.ana',
       status: 'ativa'
     }];
     
     // Novo pedido: mesma sala MAS intervalo disjunto (depois)
     const r = criarReserva(reservasExistentes, pedido({ 
       inicio: '2026-12-01T18:00:00-03:00',
       fim: '2026-12-01T20:00:00-03:00'
     }), AGORA);
     
     assert.equal(r.status, 201);
     assert.equal(r.reserva.sala, 'lab-1');
   });
   ```
   → Com lógica `inicio < fimExistente && fim > inicioExistente`, temos `18:00 < 16:00` = false; **passa**.

2. **GREEN:** Já resolvido.

---

## Ordem de Implementação

### Fase 1: Preparação (Sem Código)
1. ✅ Ler SPEC-001, AGENTS.md, planejador.md
2. ✅ Revisar código: `src/reservas.js`, `src/app.js`, testes
3. ✅ **Escrever este plano**

### Fase 2: Testes RED (Teste Falha)
4. 📝 Adicionar **4 testes** em `test/reservas.test.js`:
   - `CA-2: conflito real (sobreposição parcial) devolve 409`
   - `CA-2: horário encostado (fim=início) não é conflito, devolve 201`
   - `CA-2: outra sala no mesmo horário não é conflito, devolve 201`
   - `CA-2: mesma sala, horário diferente não é conflito, devolve 201`
5. 📝 Rodar `npm test` → testes CA-2 falham; CA-1 e CA-3 passam

### Fase 3: Implementação (GREEN)
6. 📝 Implementar lógica em `src/reservas.js` (função `criarReserva`):
   - Filtrar reservas pela sala
   - Testar sobreposição: `inicio < fimExistente && fim > inicioExistente`
   - Retornar 409 com mensagem descritiva se conflitar
   - Incluir horários e sala na mensagem
7. 📝 Rodar `npm test` → todos os testes passam

### Fase 4: Validação
8. 📝 Revisar diff e documentar decisões
9. 📝 Rodar manual: `npm start` e cURL para testar 409

---

## Riscos e Decisões

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Lógica de intervalo errada | Média | Alto: 409 falso positivo/negativo | Testar 4 cenários diferentes; visualizar números antes de codar |
| Comparação de datas quebrada | Baixa | Alto: sempre 409 ou nunca 409 | Usar `.getTime()` sempre; evitar `<` direto com `Date` |
| Reserva cancelada conta como conflito? | Média | Médio: overbooking de salas canceladas | Filtrar `r.status === 'ativa'` obrigatoriamente |
| Mensagem 409 vaga demais | Baixa | Baixo: UX ruim | Incluir sala, horário existente, responsável existente |
| Teste interfere com CA-1 ou CA-3 | Baixa | Alto: quebra regressão | Separar testes; usar `pedido()` builder corretamente |

---

## Fora de Escopo

Conforme SPEC-001:
- ❌ Cancelamento de reservas (SPEC-002, Lab 2)
- ❌ Reservas recorrentes
- ❌ Aprovação de conflitos
- ❌ Notificação por e-mail
- ❌ Login/autenticação
- ❌ Alteração de UI (GET `/salas` não muda)

---

## Checklist de Aprovação

Antes de prosseguir para a **Fase 3 (GREEN)**, validar:

- ⬜ Ambiguidades resolvidas? ✅ Sim, tabela preenchida
- ⬜ 4 cenários bem definidos? ✅ Sim, cada um com teste exemplar
- ⬜ Lógica de intervalo clara? ✅ Sim, `inicio < fim2 && fim > inicio2`
- ⬜ Riscos identificados? ✅ Sim, tabela preenchida
- ⬜ Fora de escopo explícito? ✅ Sim, listado acima
- ⬜ Nenhuma mudança em `.github/` ou config? ✅ Correto
- ⬜ Teste RED antes de código? ✅ Obrigatório na Fase 2

**Decisão:** 🟡 **Aguardando aprovação humana antes de Fase 2**

---

## Anexo: Fórmula de Detecção de Conflito

```
Dois períodos [inicio1, fim1) e [inicio2, fim2) se sobrepõem se e somente se:
  inicio1 < fim2 AND fim1 > inicio2

Exemplos (lab-1):
  Existente: 14:00-16:00
  
  ✓ Conflito: 15:00-17:00  (15 < 16 AND 17 > 14) = true + true = conflito
  ✓ Conflito: 13:00-15:00  (13 < 16 AND 15 > 14) = true + true = conflito
  ✓ Conflito: 14:00-16:00  (14 < 16 AND 16 > 14) = true + true = conflito
  
  ✗ Sem conflito: 16:00-18:00  (16 < 16 AND 18 > 14) = false + true = OK (horário encostado)
  ✗ Sem conflito: 12:00-14:00  (12 < 16 AND 14 > 14) = true + false = OK
  ✗ Sem conflito: outra sala   (filtrado antes do teste)
```

---

**Preparado por:** Planejador  
**Versão:** 1.0  
**Próximo passo:** Revisão e aprovação humana
