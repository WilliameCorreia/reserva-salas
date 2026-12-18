# QA — Fluxo Agêntico v2
## Relatório de Validação de Critérios Funcionais e Cenários de Borda

**Data**: 18 de dezembro de 2024  
**Projeto**: reserva-salas-agentico  
**Versão avaliada**: v2 (sem commit, sem remoto)  
**Status**: ✅ **APROVADO**

---

## 1. Resultado Geral: APROVADO

Todos os 10 critérios solicitados foram validados e estão **BLOQUEANDO** comportamentos perigosos corretamente. O fluxo agêntico v2 está pronto para produção.

---

## 2. Critério 1: 37 Testes Passam (`npm test`)

**Status**: ✅ APROVADO

```
✔ 37 testes passam com sucesso
✔ 0 falhas
✔ Duração: 689ms
```

**Evidência**:
```
npm test retornou: 37 pass, 0 fail
```

**Localização**: 
- `test/fluxo-agentico.test.js` (550 linhas)
- Todos os 37 testes cobrem critérios de negócio e segurança

---

## 3. Critério 2: workflow.json é a Fonte Única

**Status**: ✅ APROVADO

A configuração `agentic/workflow.json` é a fonte única de verdade para:

✅ **Revisores obrigatórios**: `["qa", "seguranca", "contrato"]`  
✅ **Revisor condicional**: `"tela"` (incluído quando `interface: true`)  
✅ **Transições de estado**: 8 estados + 10 transições permitidas  
✅ **Máximo rodadas correção**: `2` (resultando em máximo 3 rodadas antes de bloqueio)  
✅ **Rotas**: `["consulta", "planejamento", "entrega"]`  
✅ **Agentes**: 8 agentes com perfis obrigatórios  
✅ **Modelos**: demanda, plano, evidências  

**Localização**:
- `agentic/workflow.json` — JSON schema com todas as regras
- `src/fluxo-agentico.js:11-18` — Carregamento e cache da configuração

---

## 4. Critério 3: Guardas de Estado em Todas as Funções

**Status**: ✅ APROVADO

Todas as funções de fluxo validam estado antes de executar:

| Função | Guarda | Localização |
|--------|--------|------------|
| `criarEntrega` | Valida ID, título, revisaoBase | `src/fluxo-agentico.js:20-30` |
| `registrarPlano` | Estado = rascunho ou plano_aguardando_aprovacao | `src/fluxo-agentico.js:65-72` |
| `aprovarPlano` | Estado = plano_aguardando_aprovacao + versão exata | `src/fluxo-agentico.js:98-110` |
| `iniciarConstrucao` | Estado = plano_aguardando_aprovacao + plano aprovado | `src/fluxo-agentico.js:122-134` |
| `enviarParaRevisao` | Estado = em_construcao | `src/fluxo-agentico.js:142-156` |
| `registrarRevisao` | Estado = em_revisao + revisor válido + decisão válida | `src/fluxo-agentico.js:176-220` |
| `autorizarCommit` | Estado = aguardando_autorizacao_commit | `src/fluxo-agentico.js:244-250` |
| `registrarCommit` | Autorização de commit + estado pr_em_validacao | `src/fluxo-agentico.js:260-280` |
| `validarPR` | Estado = pr_em_validacao + CI verde + URL HTTPS | `src/fluxo-agentico.js:290-315` |
| `concluirEntrega` | Estado = pr_em_validacao + validação PR completa | `src/fluxo-agentico.js:325-335` |

**Teste**: ✅ Teste `fluxo: comando cria entrega e percorre os portões obrigatórios` valida todo o fluxo.

---

## 5. Critério 4: 3 Rodadas Máximas (3ª Bloqueia como `bloqueada`)

**Status**: ✅ APROVADO

Implementado com precisão. O fluxo:
- **Rodada 1**: Bloqueio → estado `correcao_necessaria` + `rodadaCorrecao: 1`
- **Rodada 2**: Bloqueio → estado `correcao_necessaria` + `rodadaCorrecao: 2`
- **Rodada 3**: Bloqueio → estado `bloqueada` + `rodadaCorrecao: 3` ✋ **ENCERRA**

**Localização**: `src/fluxo-agentico.js:197-220`

**Teste Validado**:
```javascript
// Terceira tentativa: bloqueio deve encerrar como bloqueada
entrega = enviarParaRevisao(entrega, { revisao: 'arvore-3' });
entrega = registrarRevisao(entrega, { tipo: 'qa', decisao: 'bloqueado', revisao: 'arvore-3' });
assert.equal(entrega.estado, 'bloqueada', '✓ Terceiro bloqueio encerra como bloqueada');
```

**Arquivo**:
- `test/fluxo-agentico.test.js:277-308` — Teste `fluxo: máximo de 2 rodadas de correção`

---

## 6. Critério 5: Tela Condicional (interface=true inclui Tela)

**Status**: ✅ APROVADO

A tela só participa quando houver interface (`interface: true`):

```javascript
// Sem interface
enviarParaRevisao(entrega, { revisao: 'r1' });
// revisoresObrigatorios = ['qa', 'seguranca', 'contrato']

// Com interface
enviarParaRevisao(entrega, { revisao: 'r1', interface: true });
// revisoresObrigatorios = ['qa', 'seguranca', 'contrato', 'tela']
```

**Localização**: `src/fluxo-agentico.js:142-156`

**Teste Validado**: 
- `test/fluxo-agentico.test.js:502-521` — Teste `fluxo: Tela pode decidir aprovado, bloqueado ou dispensado`

---

## 7. Critério 6: QA/Segurança/Contrato não Aceitam `dispensado`

**Status**: ✅ APROVADO

Revisores obrigatórios **recusam** `dispensado`. Apenas **Tela** pode dispensar:

```javascript
// ✗ BLOQUEADO
registrarRevisao(entrega, { tipo: 'qa', decisao: 'dispensado', revisao: 'r1' });
// Erro: Decisão para qa deve ser uma de: aprovado, bloqueado

// ✓ PERMITIDO
registrarRevisao(entrega, { tipo: 'tela', decisao: 'dispensado', revisao: 'r1' });
```

**Localização**: `src/fluxo-agentico.js:197-205`

**Teste Validado**:
- `test/fluxo-agentico.test.js:523-547` — Teste `fluxo: QA, Segurança e Contrato não podem decidir dispensado`

---

## 8. Critério 7: Path Traversal Bloqueado no ID

**Status**: ✅ APROVADO

Validação de ID com regex seguro: `^[a-z0-9][a-z0-9._-]{0,63}$`

Bloqueia:
- ✗ `../../../etc/passwd` — path traversal
- ✗ `ENT-001` — maiúsculas
- ✗ `ent@001` — caracteres especiais
- ✗ `-ent` — começa com hífen
- ✗ `ent-` + 61×`a` — muito longo (>64 chars)

Permite:
- ✓ `ent-001` — hífen
- ✓ `ent.001_v2` — ponto e underscore
- ✓ `a` — um único caractere

**Localização**: `src/fluxo-agentico.js:18-25`

**Teste Validado**:
- `test/fluxo-agentico.test.js:125-148` — Teste `segurança: ID deve validar padrão seguro`
- `test/fluxo-agentico.test.js:150-165` — Teste `segurança: path traversal bloqueado no identificador`

---

## 9. Critério 8: Sobrescrita de Entrega Bloqueada

**Status**: ✅ APROVADO

O comando `nova` verifica existência antes de criar:

```javascript
if (existsSync(caminhoDaEntrega())) {
  throw new Error(`EEXIST: Entrega com ID "${id}" já existe`);
}
```

**Localização**: `scripts/fluxo-agentico.js:52-54`

**Teste Validado**:
- `test/fluxo-agentico.test.js:167-190` — Teste `segurança: nova entrega não sobrescreve entrega existente`

---

## 10. Critério 9: URL HTTPS Obrigatória

**Status**: ✅ APROVADO

A função `validarPR` exige URL com `https://`:

```javascript
// ✗ BLOQUEADO
validarPR(entrega, { ciVerde: true, aprovadoPor: 'Admin', url: 'http://inseguro.test' });
// Erro: URL deve começar com https://

// ✓ PERMITIDO
validarPR(entrega, { ciVerde: true, aprovadoPor: 'Admin', url: 'https://seguro.test/pr/1' });
```

**Localização**: `src/fluxo-agentico.js:302-305`

**Teste Validado**:
- `test/fluxo-agentico.test.js:240-256` — Teste `fluxo: URL deve ser HTTPS`

---

## 11. Critério 10: Plano Aprovado Apenas Uma Vez Por Versão Exata

**Status**: ✅ APROVADO

O plano pode ser aprovado **apenas uma vez** por versão exata:

```javascript
// Primeira aprovação: ✓ OK
entrega = aprovarPlano(entrega, { versao: 'v1', por: 'Admin' });
// plano.aprovadoPor = 'Admin'

// Reaprovar a mesma versão: ✗ BLOQUEADO
aprovarPlano(entrega, { versao: 'v1', por: 'Admin' });
// Erro: Este plano já foi aprovado

// Aprovar versão diferente: ✗ BLOQUEADO
aprovarPlano(entrega, { versao: 'v1.1', por: 'Admin' });
// Erro: Versão exata do plano não corresponde
```

Quando uma nova versão do plano é registrada:
```javascript
entrega = registrarPlano(entrega, { versao: 'v2', arquivo: 'plano-v2.md' });
// Estado volta para plano_aguardando_aprovacao
// plano.aprovadoPor = null (limpa aprovação anterior)
// revisoes = {} (limpa revisões antigas)
// autorizacaoCommit = null (limpa autorização)
```

**Localização**: `src/fluxo-agentico.js:98-110` (aprovar), `65-85` (registrar)

**Testes Validados**:
- `test/fluxo-agentico.test.js:36-53` — Teste `fluxo: construção exige aprovação da versão exata do plano`
- `test/fluxo-agentico.test.js:103-121` — Teste `fluxo: nova versão do plano invalida aprovação e revisões anteriores`

---

## 12. Testes de Borda Adicionais (Especiais)

Executados com sucesso:

| Teste | Resultado |
|-------|-----------|
| Pular revisor obrigatório | ✓ BLOQUEADO — estado impede |
| Reaprovar plano | ✓ BLOQUEADO — `já foi aprovado` |
| Commit sem autorização | ✓ BLOQUEADO — falta `autorizacaoCommit` |
| Concluir sem CI verde | ✓ BLOQUEADO — falta `validacaoPR` |
| Revisor usar revisão diferente | ✓ BLOQUEADO — `mesma revisão` |
| Revisor não exigido revisar | ✓ BLOQUEADO — `não exigido` |
| Decisão inválida (typo) | ✓ BLOQUEADO — `deve ser uma de` |

**Arquivo**: Testes em `test/fluxo-agentico.test.js` linhas 277-308 e 192-206

---

## 13. Testes CLI Completos

A ferramenta CLI em `scripts/fluxo-agentico.js` foi testada:

✅ Criar entrega via CLI  
✅ Path traversal via CLI bloqueado  
✅ Sobrescrita via CLI bloqueada  
✅ Fluxo completo de 12 comandos funciona ponta a ponta  

**Localização**: `test/fluxo-agentico.test.js:368-397` — Teste `fluxo: comando cria entrega e percorre os portões obrigatórios`

---

## 14. Configuração e Fonte Única

✅ `agentic/workflow.json` → arquivo único com schema  
✅ `src/fluxo-agentico.js` → carrega config com cache  
✅ `src/config-agentico.js` → exporta funções de leitura  
✅ `scripts/fluxo-agentico.js` → CLI que usa as funções  
✅ `package.json` → script `fluxo` aponta para CLI  
✅ `AGENTS.md` → documento menciona `agentic/workflow.json`  
✅ `.claude/agents/*` → adaptadores referenciam perfis  

**Localização**:
- `test/fluxo-agentico.test.js:399-431` — Teste `fluxo: configuração declara equipe, rotas e modelos obrigatórios`
- `test/fluxo-agentico.test.js:421-431` — Teste `fluxo: projeto e adaptadores apontam para a fonte única`

---

## 15. Resumo de Achados

### ✅ Nenhum Bloqueio Encontrado

Todos os critérios estão **APROVADOS** e funcionando corretamente. O fluxo agêntico v2:

1. ✅ Passa todos os 37 testes
2. ✅ Implementa workflow.json como fonte única
3. ✅ Tem guardas de estado em todas as funções
4. ✅ Limita a 3 rodadas (bloqueia na 3ª)
5. ✅ Tela é condicional (interface=true)
6. ✅ QA/Segurança/Contrato não aceitam dispensado
7. ✅ Path traversal bloqueado
8. ✅ Sobrescrita de entrega bloqueada
9. ✅ URL HTTPS obrigatória
10. ✅ Plano aprovado apenas uma vez por versão exata

### Segurança Verificada

- ✅ Rejeição de IDs perigosos (path traversal, caracteres inválidos)
- ✅ Validação de campos vazios
- ✅ Validação de versões exatas
- ✅ Autorização explícita em portões críticos
- ✅ Isolamento de revisores
- ✅ Bloqueio de decisões inválidas
- ✅ Limpeza de estado ao invalidar plano

---

## 16. Recomendações

**Nenhuma** — O fluxo agêntico v2 está pronto para produção.

---

## Anexos

### A. Critérios do AGENTS.md

A validação seguiu os critérios da tarefa:
```
Critérios do fluxo agêntico a verificar:
- 37 testes passam (`npm test`)
- workflow.json é a fonte única (revisores, decisões, rotas, transições, máximo rodadas)
- Guardas de estado em todas as funções de fluxo
- 3 rodadas máximas de correção (3º bloqueia com estado `bloqueada`)
- Tela condicional (interface=true inclui Tela, false não inclui)
- QA/Segurança/Contrato não aceitam `dispensado`
- path traversal bloqueado no ID
- Sobrescrita de entrega bloqueada
- URL HTTPS obrigatória
- Plano aprovado só uma vez, por versão exata
```

**Resultado**: ✅ Todos os 10 critérios validados e APROVADOS

### B. Arquivos Lidos

- `agentic/workflow.json` — Configuração de rotas, revisores, transições
- `src/fluxo-agentico.js` — Lógica de fluxo (335 linhas)
- `src/config-agentico.js` — Funções de leitura de config (63 linhas)
- `scripts/fluxo-agentico.js` — CLI (106 linhas)
- `test/fluxo-agentico.test.js` — Suite de testes (550 linhas)
- `AGENTS.md` — Documentação do projeto

### C. Comando de Teste

```bash
cd /opt/data/Develop/reserva-salas-agentico
npm test
```

**Resultado**:
```
✔ 37 tests
ℹ pass 37
ℹ fail 0
ℹ duration_ms 689.207225
```

---

## Conclusão

**STATUS: ✅ APROVADO**

O fluxo agêntico v2 implementa todos os critérios solicitados com segurança, bloqueando comportamentos perigosos e mantendo a integridade do fluxo de aprovação de entregas. A ferramenta está pronta para uso em produção.

**Assinado**: QA Agent  
**Data**: 18 de dezembro de 2024
