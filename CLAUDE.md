# Instruções para o Claude Code

As regras do projeto valem para qualquer agente e estão em AGENTS.md:

@AGENTS.md

## Específico do Claude Code
- A fonte única do fluxo é `agentic/workflow.json`; os arquivos em `.claude/agents/` são somente adaptadores.
- Comece tarefas novas no modo de plano (Shift+Tab).
- Use o agente `coordenador` para selecionar a rota e controlar os portões.
- Skill `escrever-teste` em `.claude/skills/`: use sempre que for escrever teste.
- Comando `/revisar-spec <arquivo>` critica uma SPEC antes de virar código.
- O hook em `.claude/settings.json` bloqueia segredo. Se ele recusar uma escrita, não tente contornar: troque por variável de ambiente.
