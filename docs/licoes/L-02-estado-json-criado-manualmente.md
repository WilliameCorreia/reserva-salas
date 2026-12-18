# L-02 · Agente criou estado.json manualmente com formato inválido

- **Data e lab:** 18/12/2026, Desafio Final
- **Ferramenta e modelo:** Claude Code, claude-haiku-4-5 (Analista-SPEC)

**O que aconteceu (com evidência):**
O Analista-SPEC do Desafio Final criou `docs/entregas/desafio-final/estado.json` com um formato próprio (chaves como `"desafio"`, `"status"`, `"entregaveis"`). O CLI do fluxo (`npm run fluxo`) esperava o formato padrão com `"id"`, `"estado"`, `"historico"`. Ao tentar executar `npm run fluxo -- plano desafio-final v1 ...`, o comando falhou com `Cannot read properties of undefined (reading 'push')`. Foi necessário apagar o arquivo e recriar via CLI.

**Esperado:**
`estado.json` só deve ser criado e modificado pelo CLI `npm run fluxo`. Nenhum agente deve escrever esse arquivo diretamente.

**Por que aconteceu:**
O perfil do Analista-SPEC não tinha restrição sobre arquivos de estado do fluxo. O agente quis documentar a entrega e não sabia que `estado.json` tem formato reservado.

**Sugestão:**
Adicionar ao perfil de todos os agentes: "Nunca crie nem edite `docs/entregas/*/estado.json`. Esse arquivo é gerenciado exclusivamente pelo CLI `npm run fluxo`."

**Virou regra?** Sim — adicionado ao `AGENTS.md` como restrição explícita neste commit.
