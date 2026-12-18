# Checklist de Validação - SPEC-004

## ✅ Conformidade com `_modelo-spec.md`

### Estrutura
- [x] **Título** com número e verbo: "SPEC-004 · Duração máxima de 4 horas"
- [x] **Situação** e **Dono**: linha 3–4 (rascunho, coordenação do curso)
- [x] **Problema** (2–4 frases, não fala de solução): linhas 6–7
  - Descreve o problema real (reservas muito longas, monopolização)
  - Não descreve a solução (não diz "adicione uma validação")
- [x] **Quem usa** (perfis, quantidade, frequência): linhas 9–10
  - ~80 professores + secretaria, frequência a cada reserva
- [x] **Critérios de aceite** (formato Dado/Quando/Então): linhas 12–16
  - 4 critérios numerados
  - CA-1: caso base (2h, dentro do limite)
  - CA-2: **borda** (exatamente 4h, explicitamente decidida)
  - CA-3: erro (4h01min, acima do limite, mensagem clara)
  - CA-4: erro (8h, muito acima)
- [x] **Fora de escopo** (mínimo 1 item, máximo realista): linhas 18–23
  - 5 itens listados, protegem o escopo
- [x] **Riscos e perguntas** (decisões não tomadas): linhas 25–46
  - Decisão da borda **explicitamente justificada** (CA-2)
  - Fuso horário (já resolvido em SPEC-001)
  - Precisão (milissegundos vs. ponto flutuante)
  - Interação com SPEC-002/SPEC-003
- [x] **Checklist de aprovação** (linha 49–53): presente, todos os itens ✓

---

## ✅ Critério convertível para teste

Cada CA é **sem interpretação**, exato e testável:

| CA | Teste | Status |
|---|---|---|
| CA-1 | Pode escrever: `assert.equal(criarReserva([...], {inicio: '14:00', fim: '16:00'}, agora).status, 201)` | ✓ |
| CA-2 | Pode escrever: `assert.equal(criarReserva([...], {inicio: '14:00', fim: '18:00'}, agora).status, 201)` | ✓ |
| CA-3 | Pode escrever: `assert.equal(criarReserva([...], {inicio: '14:00', fim: '18:01'}, agora).status, 400)` | ✓ |
| CA-4 | Pode escrever: `assert.equal(criarReserva([...], {inicio: '08:00', fim: '16:00'}, agora).status, 400)` | ✓ |

---

## ✅ Borda bem definida

**CA-2: Exatamente 4 horas**
- ✅ Explicitamente marcado como "borda aceita"
- ✅ Justificativa clara: "mais de 4" = `> 4`, não `>= 4`
- ✅ Implementação especificada: `(fim - inicio) > 14400000` milissegundos
- ✅ Pedagogicamente nítida: há espaço para 4h cheias, mas nem mais 1 minuto

---

## ✅ Nenhuma pergunta aberta bloqueia o primeiro critério

- CA-1 (reserva de 2h) não depende de nenhuma decisão pendente
- Pode ser implementado imediatamente após aprovação

---

## ✅ Formato segue SPEC-001, SPEC-002, SPEC-003

Leia `docs/specs/SPEC-001-reservar-sala.md` para comparação:
- Situação + Dono ✓
- Problema em linguagem clara ✓
- Quem usa ✓
- Critérios Dado/Quando/Então ✓
- Fora de escopo ✓
- Riscos e perguntas ✓
- Checklist ✓

---

## 📊 Resumo

| Aspecto | Status | Observação |
|---|---|---|
| Estrutura | ✅ Conforme | 7 seções, checklist presente |
| Critérios | ✅ Testáveis | 4 casos, 1 borda explícita, 2 erros |
| Escopo | ✅ Protegido | 5 itens em "Fora de escopo" |
| Borda | ✅ Decidida | CA-2 aceita (201), justificativa clara |
| Bloqueadores | ✅ Nenhum | Pode implementar imediatamente |

---

**Conclusão:** SPEC-004 está pronta para apresentação e aprovação.
