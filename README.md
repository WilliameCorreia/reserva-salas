# reserva-salas · projeto-modelo da disciplina

API de reserva de salas, pequena de propósito, para praticar engenharia de software com agentes de IA.
Serve para qualquer ferramenta: Claude Code, GitHub Copilot, Gemini CLI ou outra.

## Entrega do Lab 2

**[Abrir a entrega documental do Lab 2](docs/entregas/lab-2/README.md)** — SPEC-002, crítica formal e registro do processo.

## Começar em 3 minutos
```bash
# 1. Copie esta pasta para o repositório do seu grupo (ou use o repositório-modelo da turma)
# 2. Node.js 20 ou mais novo:
node --version
# 3. Rode os testes (não há nada para instalar):
npm test
# 4. Suba a API e abra http://localhost:3000/salas
npm start
# 5. Ligue o hook de git que bloqueia segredo e teste quebrado:
npm run hooks:git
```

Testar na mão (outro terminal):
```bash
curl -X POST http://localhost:3000/reservas -H "content-type: application/json" \
  -d '{"sala":"lab-1","inicio":"2030-03-11T14:00:00-03:00","fim":"2030-03-11T16:00:00-03:00","responsavel":"prof.ana"}'
```
No Windows PowerShell, `curl` não é o curl de verdade. Use:
```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/reservas -ContentType 'application/json' -Body '{"sala":"lab-1","inicio":"2030-03-11T14:00:00-03:00","fim":"2030-03-11T16:00:00-03:00","responsavel":"prof.ana"}'
```

## Aula a aula
- **Desafios:** [docs/desafios.md](docs/desafios.md), para quem terminar antes.
- **Aula 1:** siga o [roteiro da Aula 1](docs/roteiro-aula-1.md). Ficou para trás? A branch `lab-1-solucao` é publicada depois da aula (`git fetch` e `git switch lab-1-solucao`).

## O que tem aqui
| Arquivo | Para que serve | Aula |
|---|---|---|
| `AGENTS.md` | Contexto do projeto para qualquer agente | 1 e 2 |
| `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md` | Apontam cada ferramenta para o `AGENTS.md` | 1 e 2 |
| `docs/specs/SPEC-001-reservar-sala.md` | A SPEC com os critérios dos labs | 1 a 3 |
| `docs/specs/_modelo-spec.md` | Modelo para as próximas SPECs | 2 |
| `.claude/skills/escrever-teste/` e `.claude/commands/revisar-spec.md` | Skill e comando de exemplo | 2 |
| `.claude/settings.json` e `scripts/bloqueia-segredo.js` | Hook do Claude Code que bloqueia segredo | 3 |
| `.githooks/pre-commit` | O mesmo bloqueio, para qualquer ferramenta | 3 |
| `.github/workflows/ci.yml` e `revisao-ia.yml` | CI e revisão automática do PR | 3 |
| `.claude/agents/` | Subagentes planejador, construtor e revisor | 4 |
| `docs/fluxo-exemplo.yaml` | Fluxo da mini-fábrica | 4 |
| `docs/licoes/_modelo-licao.md` e `diario/DIARIO.md` | Lições e diário de bordo | todas |

## O que foi feito

| Entrega | Critério | Commit |
|---------|----------|--------|
| **Fluxo agêntico v1** | 8 agentes, 3 rotas, portões humanos, CLI | `d7afd0c` |
| **Lab 1** | CA-3: reserva no passado informa a hora atual | `41bd17a` |
| **[Lab 2](docs/entregas/lab-2/README.md)** | SPEC-002 escrita e criticada; o código foi antecipado por engano no mesmo commit | `f6bb5e6` |
| **Lab 3** | CA-2: conflito de horário na mesma sala devolve 409 | `ba1513d` |
| **Lab 4 — obrigatório** | Implementação da SPEC-002 já estava antecipada; desvio registrado no diário | `f6bb5e6` |
| **Lab 4 — desafio** | SPEC-003: secretaria cancela qualquer reserva (mini-fábrica) | `7a354a2` |
| **Desafio Final** | SPEC-004: duração máxima de 4 horas por reserva | `4f18e04` |

**61 testes passando · 4 SPECs documentadas · 0 dependências externas · 0 segredos**

```bash
npm test        # 61/61 passando
npm run segredos  # nenhum segredo encontrado
npm run fluxo -- status lab-1  # evidência do fluxo agêntico
```

## Fluxo agêntico

Cada entrega seguiu o ciclo:

```
SPEC aprovada → Planejador propõe plano → humano aprova
→ Construtor implementa (TDD) → 4 revisores em paralelo
→ humano autoriza commit → commit registrado no fluxo
```

Evidências em `docs/entregas/` · Perfis em `agentic/agents/` · Fonte única em `agentic/workflow.json`

