# L-01 · Revisor criou arquivo de evidência fora da pasta correta

- **Data e lab:** 18/12/2026, Lab 2 e Lab 3
- **Ferramenta e modelo:** Claude Code, claude-haiku-4-5 (revisor de Segurança)

**O que aconteceu (com evidência):**
No Lab 2, o revisor de Segurança criou `test-seguranca-lab2.mjs` na raiz do projeto. Isso fez `npm test` detectar o arquivo e contar 1 falha extra. No Lab 3, o mesmo revisor criou a pasta `docs/entregas/lab-3-ca2-seguranca/` fora da pasta `docs/entregas/lab-3/`. O erro se repetiu porque o perfil do revisor não tinha restrição explícita sobre onde criar arquivos.

**Esperado:**
Revisores não criam arquivos no projeto. Se precisam documentar, criam dentro de `docs/entregas/<id>/` ou não criam nada.

**Por que aconteceu:**
O perfil `agentic/agents/seguranca.md` dizia "Não altere arquivos" mas não dizia "Não crie arquivos fora de docs/entregas/". O agente interpretou que criar documentação era permitido.

**Sugestão:**
Adicionar ao perfil de todos os revisores: "Não crie arquivos fora de `docs/entregas/<id>/`. Prefira não criar nenhum arquivo — o veredito em texto na resposta é suficiente."

**Virou regra?** Sim — atualizado em `agentic/agents/seguranca.md`, `agentic/agents/qa.md` e `agentic/agents/contrato.md` neste commit.
