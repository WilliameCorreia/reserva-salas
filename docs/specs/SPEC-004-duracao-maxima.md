# SPEC-004 · Duração máxima de 4 horas

- **Situação:** rascunho
- **Dono:** coordenação do curso

## Problema
Professores tentam reservar salas por períodos muito longos (8, 10 ou até 12 horas), bloqueando o uso por outros professores e reduzindo a rotatividade. Sem limite de duração, uma única pessoa monopoliza a melhor sala o dia inteiro. É preciso estabelecer um limite justo que permita aulas longas (seminários, oficinas com intervalo) mas impeça monopólio.

## Quem usa
Professores que fazem reservas (mesmos ~80 usuários do SPEC-001). A secretaria consulta a agenda e pode questionar durações muito longas. Frequência: a cada reserva, o sistema valida a duração.

## Critérios de aceite
- **CA-1** · Dado uma sala livre, quando solicito uma reserva de 2 horas (14h às 16h), então a reserva é criada (201).
- **CA-2** · Dado uma sala livre, quando solicito uma reserva de **exatamente 4 horas** (14h às 18h), então a reserva é criada (201) — **borda aceita**.
- **CA-3** · Dado uma sala livre, quando solicito uma reserva de 4 horas e 1 minuto (14h às 18h01min), então recebo 400 com mensagem dizendo que o limite é 4 horas.
- **CA-4** · Dado uma sala livre, quando solicito uma reserva de 8 horas (08h às 16h), então recebo 400 com mensagem dizendo que o limite é 4 horas.

## Fora de escopo
- Divisão de reserva longa em múltiplos blocos de 4h (agendar dois slots de 2h + intervalo).
- Exceção para administrador ou coordenador (reservas ilimitadas).
- Ajuste automático do fim da reserva se ultrapassar 4h (truncar para 4h).
- Lógica de intervalo ou quebra dentro da reserva (aula de 2h + intervalo + aula de 2h como um único bloco).
- Notificação ao professor avisando que a duração foi limitada.

## Riscos e perguntas

**Decisão da borda (CA-2: exatamente 4 horas):**
- A regra é: "reserva com **mais de** 4 horas é recusada".
- "Mais de" significa `duracao > 4`, não `duracao >= 4`.
- Portanto, `duracao == 4` **é aceita (201)**.
- Cálculo de duração: `(fim - inicio) / 3600000` (resultado em horas).
- Comparação: usar `>` não `>=` para validação: `if (duracao > 4) return 400`.
- Pedagogicamente, esta decisão deixa a borda clara: há espaço para uma aula de 4h cheias, mas nem mais 1 minuto.

**Fuso horário:**
- Já resolvido pela SPEC-001: todas as datas em ISO 8601 com fuso (ex.: `-03:00`).
- O cálculo de duração em milissegundos é independente de fuso, pois a subtração de dois objetos `Date` preserva a diferença absoluta.

**Precisão:**
- Usar arredondamento ou truncamento? Exemplo: 4h00m01s = 14401 segundos = 4.0002777... horas.
- Decisão: usar comparação direta em milissegundos: `(fim - inicio) > 4 * 3600 * 1000` para evitar erros de ponto flutuante.
- Ou comparar: `(fim - inicio) > 14400000` (4h em ms).

**Interação com SPEC-002 e SPEC-003:**
- Cancelamento já foi implementado; duração não afeta cancelamento.
- Se uma reserva foi criada com duração <= 4h e depois o relógio avança (no futuro), a duração não muda.

---
Conferência antes de aprovar:
- [x] Todo critério vira um teste automático sem interpretação
- [x] Há pelo menos um caso de erro (CA-3, CA-4) e um caso de borda (CA-2)
- [x] "Fora de escopo" tem pelo menos um item (5 itens listados)
- [x] Nenhuma pergunta aberta bloqueia o primeiro critério
