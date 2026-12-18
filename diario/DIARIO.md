# Diário de bordo do grupo

Uma entrada por aula. Vale 20% da nota e é avaliado pela **honestidade**, não pela ausência de erro.
Quem não registra o erro, repete o erro.

- **Grupo:** William
- **Tema do projeto:** reserva-salas (API de reserva de salas da faculdade)
- **Ferramenta(s):** Claude Code (claude-sonnet-4-6 como orquestrador, claude-haiku-4-5 como construtor)

---

## Entrada 1 · Aula 1 · 18/12/2026

**O que pedimos ao agente (os 3 prompts mais importantes):**
1. `Implemente o CA-3: reserva no passado é recusada. Teste antes do código.`
2. `A mensagem de erro deve informar a hora atual para o usuário saber quando pode reservar.`
3. `Rode npm test e confirme que todos os testes passam antes de commitar.`

**3 acertos do agente:**
- Escreveu o teste RED primeiro e mostrou que ele falhou antes de implementar.
- Usou `toLocaleTimeString` com fuso horário correto (America/Fortaleza).
- Não alterou testes existentes; CA-1 continuou passando.

**Erros do agente (pelo menos 1, com evidência):**
- O agente Gemini-3.6-flash falhou por indisponibilidade (HTTP 503) no meio da implementação do fluxo agêntico v1 e não alterou nenhum arquivo. Foi necessário redistribuir a tarefa para o claude-haiku-4-5.

**O que aprendemos:**
- Modelos baratos podem falhar por sobrecarga; o orquestrador deve detectar e redistribuir.
- Manter o agente barato focado em uma tarefa pequena reduz o risco de timeout.

**Ferramenta e modelo:** Claude Code, claude-haiku-4-5 (construtor), claude-sonnet-4-6 (orquestrador)

---

## Entrada 2 · Aula 2 · 18/12/2026

**O que pedimos ao agente (os 3 prompts mais importantes):**
1. `Crie a SPEC-002 de cancelamento de reserva seguindo o modelo do projeto.`
2. `Planejar a implementação do cancelamento com as regras: justificativa obrigatória quando a reserva já começou.`
3. `Implemente a SPEC-002 com TDD. Teste RED primeiro, depois o código mínimo.`

**3 acertos do agente:**
- O Analista-SPEC levantou e resolveu as 3 ambiguidades (status cancelada vs deletada, tolerância de início, espaços em branco na justificativa) antes de qualquer código.
- O Construtor adicionou `status: 'ativa'` em `criarReserva` sem quebrar os testes antigos.
- Os 4 revisores paralelos (QA, Segurança, Contrato, Tela) identificaram que `--dir` no CLI aceitava caminhos fora do projeto — corrigido antes do commit.

**Erros do agente (pelo menos 1, com evidência):**
- O Lab 2 pedia somente escrever e criticar a SPEC-002, mas o agente também planejou e implementou o cancelamento no mesmo commit. A implementação pertencia ao Lab 4. O histórico foi depois reorganizado para separar documentação (`e4365e2`) de implementação (`a6bb859`), preservando o conteúdo e este registro do desvio.
- A SPEC foi implementada ainda com `Situação: rascunho` e sem um relatório formal do comando `/revisar-spec`.
- O revisor de Segurança criou `test-seguranca-lab2.mjs` fora da pasta `test/`, causando uma falha adicional até o arquivo ser removido.

**Correção posterior da entrega:**
- A crítica formal foi registrada em `docs/entregas/lab-2/critica-spec.md`.
- A SPEC passou a explicitar rota, estado observável, liberação do horário e casos de borda.
- Foram acrescentados testes unitários e HTTP para espaços, tipo da justificativa, instante exato, IDs inválidos, prioridade do ID da URL, estado no `GET` e reutilização do horário.
- O histórico não foi reescrito: a antecipação do código permanece documentada como erro do processo.

**O que aprendemos:**
- Cada laboratório deve respeitar seu portão: Lab 2 termina com SPEC criticada; Lab 4 começa a implementação.
- Uma SPEC em rascunho não pode seguir para construção.
- Verificar `git status` antes de commitar para detectar arquivos indesejados.

**Ferramenta e modelo:** Claude Code, claude-haiku-4-5 (construtor/revisores), claude-sonnet-4-6 (orquestrador)

---

## Entrada 3 · Aula 3 · 18/12/2026

**O que pedimos ao agente (os 3 prompts mais importantes):**
1. `Implemente o CA-2 da SPEC-001: conflito de horário na mesma sala devolve 409. Teste antes do código.`
2. `A lógica de conflito deve ser: inicio1 < fim2 && fim1 > inicio2. Horário encostado não é conflito.`
3. `Reservas canceladas não devem entrar na verificação de conflito.`

**3 acertos do agente:**
- Implementou os 4 cenários (conflito real, encostado, outra sala, horário diferente) com testes distintos para cada um.
- Filtrou `status === 'ativa'` automaticamente, integrando corretamente com o Lab 2.
- Nenhum teste anterior foi afrouxado.

**Erros do agente (pelo menos 1, com evidência):**
- O revisor de Segurança criou novamente um arquivo de teste temporário fora da pasta correta (`docs/entregas/lab-3-ca2-seguranca/`). Padrão repetido do Lab 2 — virou lição L-01.

**O que aprendemos:**
- O mesmo erro aconteceu duas vezes (arquivo fora do lugar). A lição deve virar regra no perfil do agente revisor.

**Ferramenta e modelo:** Claude Code, claude-haiku-4-5 (construtor/revisores), claude-sonnet-4-6 (orquestrador)

---

## Entrada 4 · Aula 4 · 18/12/2026

**O que pedimos ao agente (os 3 prompts mais importantes):**
1. `Crie a SPEC-003: secretaria pode cancelar qualquer reserva sem justificativa, mesmo em andamento.`
2. `Implemente com campo 'papel' no pedido. Papel ausente ou inválido deve recair em professor (padrão seguro).`
3. `Desafio Final: duração máxima de 4 horas. Discuta a borda antes de codificar.`

**3 acertos do agente:**
- O Analista-SPEC discutiu explicitamente a borda (exatamente 4h = aceita ou recusada?) e apresentou justificativa antes de qualquer código. Decisão tomada pelo humano.
- A whitelist de papel (`['professor', 'secretaria']`) impediu bypass por valor inválido — detectado pelo revisor de Segurança.
- O fluxo completo (SPEC → plano → aprovação humana → construção → 4 revisores → autorização humana → commit) foi executado para cada entrega.

**Erros do agente (pelo menos 1, com evidência):**
- O Analista-SPEC do Desafio Final criou um `estado.json` com formato inválido para o CLI do fluxo, corrompendo o estado da entrega. Foi necessário apagar e recriar via `npm run fluxo -- nova`.

**O que aprendemos:**
- Agentes não devem criar `estado.json` manualmente — apenas o CLI do fluxo deve fazê-lo.
- Adicionar esta restrição explícita ao perfil do Analista-SPEC.

**Ferramenta e modelo:** Claude Code, claude-haiku-4-5 (construtor/revisores/analista), claude-sonnet-4-6 (orquestrador)
