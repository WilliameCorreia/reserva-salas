# Verificação de Conformidade — Fluxo Agêntico v2 com Fonte Única

**Data:** 2024-12-18 | **Status:** BLOQUEADO

## Resumo

A implementação do fluxo agêntico v2 apresenta **1 não-conformidade crítica** e **2 arquivos concorrentes obsoletos** que podem criar confusão. A fonte única `agentic/workflow.json` está corretamente implementada em `src/config-agentico.js` e `src/fluxo-agentico.js`, mas o CLI em `scripts/fluxo-agentico.js` viola o contrato ao aceitar um parâmetro que deveria ser derivado da configuração.

---

## Conformidade por Contrato

| Contrato | Esperado | Observado | Evidência | Status |
|----------|----------|-----------|-----------|--------|
| **1. Source of Truth** | `agentic/workflow.json` é a fonte única de `revisoresObrigatorios`, `maximoRodadasCorrecao`, `decisoesValidas`, `transicoes`, `rotas` | `config-agentico.js` carrega JSON via `carregarConfiguracao()` (linha 11-18); todas as 5 funções derivam de lá: `obterRevisoresObrigatorios()`, `obterMaximoRodadasCorrecao()`, `obterDecisosValidas()`, `obterTransicoes()`, `obterRotas()` | `src/config-agentico.js:11-54`; testes em `test/fluxo-agentico.test.js:399-419` validam estrutura | ✅ APROVADO |
| **2. CLI sem parâmetro manual** | `npm run fluxo -- iniciar-revisao` não recebe `obrigatorios` manualmente; é derivado do JSON | **VIOLAÇÃO:** linha 71-74 de `scripts/fluxo-agentico.js` aceita `dados[1].split(',')`, passando revisores como terceiro parâmetro na CLI. Teste em linha 384 passa `qa,seguranca,contrato` manualmente | `scripts/fluxo-agentico.js:70-74`; `test/fluxo-agentico.test.js:384` | ❌ BLOQUEADO |
| **3. Portões humanos** | 3 portões declarados: `aprovar-plano`, `autorizar-commit`, `validar-pr` têm guarda real | Todos presentes e guardados: (1) `aprovarPlano()` valida estado + versão exata (linha 94-96); (2) `autorizarCommit()` rejeita sem estado aguardando (linha 216-218); (3) `validarPR()` rejeita sem commit e CI verde (linha 251-252) | `src/fluxo-agentico.js:92-113` (aprovar), `214-225` (autorizar), `249-261` (validar); testes `test/fluxo-agentico.test.js:368-397` | ✅ APROVADO |
| **4. Rotas distintas** | 3 rotas (consulta/planejamento/entrega) com caminhos independentes, sem cruzamento | Verificado: `consulta` → `concluirConsulta()` com evidência (linha 277-288); `planejamento` → `concluirPlanejamento()` com plano aprovado (linha 290-302); `entrega` → fluxo completo com portões (linhas 49+ de testes) | `src/fluxo-agentico.js:277-302`; testes `test/fluxo-agentico.test.js:325-350` | ✅ APROVADO |
| **5. Revisor condicional** | Tela declarado no JSON (linha 42: `"revisorCondicional": "tela"`) e tratado como tal no código | Sim: (1) JSON declara `revisorCondicional: "tela"`; (2) função `obterRevisorCondicional()` (linha 25-27); (3) lógica em `enviarParaRevisao()` linha 141-146 adiciona Tela se `interface:true`; (4) `registrarRevisao()` linha 171-180 permite `dispensado` só para Tela | Workflow.json:42; `config-agentico.js:25-27`; `fluxo-agentico.js:141-180`; testes `test/fluxo-agentico.test.js:502-521` | ✅ APROVADO |
| **6. Persistência de estado** | `docs/entregas/<id>/estado.json` persiste todas decisões, datas e evidências | Sim: CLI salva estado completo em JSON (linha 42-44 de `scripts/fluxo-agentico.js`); estado inclui `revisoes{}`, `autorizacaoCommit`, `commit`, `validacaoPR`, `historico[]` com datas, `rodadaCorrecao` | `scripts/fluxo-agentico.js:31-44`; teste `test/fluxo-agentico.test.js:368-397` cria, persiste e verifica com `status` | ✅ APROVADO |
| **7. README/AGENTS.md/adaptadores** | Apontam para fonte única `agentic/workflow.json` | Verificado: (1) AGENTS.md linha 39 declara "A fonte única do processo é `agentic/workflow.json`"; (2) CLAUDE.md linha 8 idem; (3) `.claude/agents/contrato.md`, `qa.md`, etc. dizem "Leia e siga `agentic/agents/XXX.md` e `agentic/workflow.json`. Esses arquivos são a fonte única" | AGENTS.md:39; CLAUDE.md:8; `.claude/agents/contrato.md:6` | ✅ APROVADO |
| **8. Sem arquivo concorrente** | Nenhum `docs/fluxo-exemplo.yaml`, `.claude/agents/revisor.md` antigo conflita com workflow.json | **ENCONTRADO:** (1) `docs/fluxo-exemplo.yaml` existe como comentário educativo (linha 1: "Copie para docs/fluxo.yaml e adapte"), descreve ciclo antigo com "agente revisor" (linha 22) não mais em workflow.json v2; (2) `.claude/agents/revisor.md` antigo existe e define descrição `"Revisa mudanças contra a SPEC"` usando lógica de diff+teste, não é adaptador (linha 2-5) | `docs/fluxo-exemplo.yaml:1,22`; `.claude/agents/revisor.md:2-5` | ⚠️ CONFLITO |

---

## Achados Críticos

### **Bloqueio 1: CLI ignora JSON para revisores obrigatórios**
- **Problema:** `scripts/fluxo-agentico.js` linha 71-74 aceita revisores como parâmetro manual
  ```javascript
  case 'iniciar-revisao':
    entrega = enviarParaRevisao(await lerEntrega(), {
      revisao: dados[0],
      obrigatorios: dados[1].split(',').filter(Boolean),  // ❌ IGNORA JSON!
    });
  ```
- **Contrato violado:** Revisores devem ser sempre derivados de `workflow.json` (linha 138 de `fluxo-agentico.js` já faz isso corretamente, mas CLI as passa manualmente)
- **Prova:** Teste `test/fluxo-agentico.test.js:384` passa `'qa,seguranca,contrato'` como terceiro argumento CLI
- **Impacto:** Admin pode chamar CLI com subset errado de revisores, contornando portão
- **Recomendação:** Remover parâmetro `obrigatorios` de `scripts/fluxo-agentico.js` linha 73; sempre derivar de config

### **Bloqueio 2: Arquivo `.claude/agents/revisor.md` é antigo e não é adaptador**
- **Problema:** `.claude/agents/revisor.md` define um agente "revisor" que não existe em `workflow.json` v2
  - Declara descrição que mistura diff+teste+critério (workflow v1)
  - Não aponta para `agentic/agents/revisor.md` (porque não existe em v2)
  - Pode confundir agentes a usar lógica obsoleta
- **Prova:** `workflow.json` linha 32-39 lista 8 agentes; "revisor" não está lá (foram substituídos por qa + seguranca + contrato)
- **Recomendação:** Excluir `.claude/agents/revisor.md` ou descomentar como histórico

### **Aviso 3: `docs/fluxo-exemplo.yaml` menciona agente revisor obsoleto**
- **Problema:** Arquivo educativo em linha 22 refere-se a "agente revisor" que não existe em v2
- **Prova:** `workflow.json` não menciona "revisor"; workflow v2 usa qa + seguranca + contrato
- **Recomendação:** Atualizar exemplo ou deixar claro que é "Lab 4 - v1 histórica"

---

## Transições de Rotas Verificadas

| Rota | Etapas | Função conclusão | Estado final | Verificação |
|------|--------|------------------|-----------------|------------|
| **consulta** | qualificar → investigar → responder | `concluirConsulta()` | concluida | Teste `test/fluxo-agentico.test.js:325-337` ✅ |
| **planejamento** | qualificar → analisar-spec → planejar → aguardar-aprovacao | `concluirPlanejamento()` | concluida | Teste `test/fluxo-agentico.test.js:339-350` ✅ |
| **entrega** | 9 etapas com 3 portões humanos | `concluirEntrega()` | concluida | Teste `test/fluxo-agentico.test.js:368-397` ✅ |

---

## Decisões Válidas e Rodadas de Correção

| Revisor | Decisões | Rodada máx | Teste | Verificação |
|---------|----------|-----------|-------|------------|
| qa | aprovado, bloqueado | 2 | `test/fluxo-agentico.test.js:277-308` | ✅ 3ª bloqueio = encerra |
| seguranca | aprovado, bloqueado | 2 | (mesmo teste) | ✅ |
| contrato | aprovado, bloqueado | 2 | (mesmo teste) | ✅ |
| tela (condicional) | aprovado, bloqueado, **dispensado** | — | `test/fluxo-agentico.test.js:502-521` | ✅ |

---

## Validações de Segurança

| Validação | Esperado | Código | Teste |
|-----------|----------|--------|-------|
| ID: `^[a-z0-9][a-z0-9._-]{0,63}$` | Rejeita maiúscula, hífen inicial, `@`, >64 chars | `fluxo-agentico.js:14-21` | `test/fluxo-agentico.test.js:125-148` ✅ |
| Path traversal | `../`, `..\\` bloqueado | Validação de ID bloqueia | `test/fluxo-agentico.test.js:150-165` ✅ |
| Sobrescrita | Não sobrescreve entrega existente | `scripts/fluxo-agentico.js:52-54` | `test/fluxo-agentico.test.js:167-190` ✅ |
| URL | Apenas HTTPS | `fluxo-agentico.js:37-40` | `test/fluxo-agentico.test.js:240-256` ✅ |
| SHA/revisão | Não vazio | `fluxo-agentico.js:43-46` | `test/fluxo-agentico.test.js:259-275` ✅ |

---

## Veredito

| Critério | Status | Observação |
|----------|--------|-----------|
| Fonte única operacional (workflow.json) | ✅ | Implementado corretamente em config-agentico.js |
| Portões humanos com guarda real | ✅ | 3 portões validados com estado e versão |
| Rotas distintas sem cruzamento | ✅ | 3 rotas independentes com conclusão específica |
| Revisor condicional (Tela) | ✅ | Função `dispensado` exclusiva para Tela |
| Persistência (docs/entregas/<id>/estado.json) | ✅ | JSON completo com histórico e evidências |
| Documentação aponta para fonte única | ✅ | AGENTS.md, CLAUDE.md, adaptadores corretos |
| **CLI sem violação de contrato** | ❌ | **scripts/fluxo-agentico.js:73 aceita `obrigatorios` manualmente** |
| Sem arquivo concorrente | ⚠️ | `.claude/agents/revisor.md` antigo existe |

---

## Conclusão

**BLOQUEADO** — A implementação do núcleo (workflow.json → config-agentico.js → fluxo-agentico.js) está conforme, mas:

1. **Crítico:** CLI `scripts/fluxo-agentico.js` linha 73 viola o contrato ao aceitar `obrigatorios` como parâmetro manual. Deve sempre derivar de `workflow.json`.
2. **Aviso:** `.claude/agents/revisor.md` antigo existe e não é um adaptador válido para v2; deve ser excluído ou marcado como histórico.
3. **Educativo:** `docs/fluxo-exemplo.yaml` menciona agente "revisor" obsoleto; atualizar descrição.

Autorize correção do CLI antes de prosseguir para produção.
