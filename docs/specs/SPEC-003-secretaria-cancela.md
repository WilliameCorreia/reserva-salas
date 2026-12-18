# SPEC-003 · Secretaria cancela qualquer reserva

- **Situação:** rascunho
- **Dono:** coordenação do curso

## Problema
Professores cancelam suas próprias reservas via SPEC-002 e precisam justificar se a aula já começou. Porém, a secretaria precisa de autoridade para cancelar **qualquer** reserva sem restrições, em emergências (aula suspensa, sala inacessível, mudança de plano no dia). Sem essa autoridade, a secretaria fica refém de horários passados e à mercê de justificativas incompletas, e a sala permanece inútil.

## Quem usa
Secretaria (cancela qualquer reserva em emergência) e professores (continuam cancelando via SPEC-002). A secretaria faz cerca de 10–20 cancelamentos por semestre; professores fazem 30–50.

## Critérios de aceite
- **CA-1** · Dado uma reserva que começa no futuro (em 2 horas), quando a secretaria solicita cancelamento sem justificativa, então a reserva é cancelada (204).
- **CA-2** · Dado uma reserva que já começou (5 minutos atrás), quando a secretaria solicita cancelamento sem justificativa, então a reserva é cancelada (204) — sem exigência de justificativa (diferença vs. professor em SPEC-002).
- **CA-3** · Dado uma reserva já cancelada, quando a secretaria solicita cancelamento novamente, então recebo 400 indicando que já foi cancelada.
- **CA-4** · Dado um ID de reserva que não existe, quando a secretaria solicita cancelamento, então recebo 404.

## Fora de escopo
- Autenticação e controle de acesso (como sabemos que é secretaria? fora para SPEC futura).
- Auditoria de quem cancelou e quando (registro de cancelamento por secretaria).
- Notificação por e-mail ao responsável da reserva (SPEC futura).
- Cancelamento em lote (múltiplas reservas de uma vez).
- Reembolso ou compensação por cancelamento.

## Riscos e perguntas
- **Pergunta:** Como distinguir secretaria de professor na requisição HTTP? (Decidido: será usado um campo `papel` no body do POST ou um header `X-Papel`; a implementação definirá. Valores: `professor` ou `secretaria`. Sugestão: usar body por consistência com `id` e `justificativa`.)
- **Pergunta:** A secretaria pode cancelar a própria reserva (se ela mesma fez uma) como secretaria ou apenas como professora? (Decidido: o campo `papel` define o comportamento naquela requisição; se `papel=secretaria`, aplica CA-2 sem justificativa mesmo que a reserva começou.)
- **Pergunta:** Qual é a autoridade de quem faz a requisição? (Decidido: fora de escopo; esta SPEC assume que o cliente já se autenticou e mandou o campo `papel` correto. A camada HTTP futura validará.)

---
Conferência antes de aprovar:
- [x] Todo critério vira um teste automático sem interpretação
- [x] Há pelo menos um caso de erro (CA-3, CA-4) e um caso de borda (CA-2)
- [x] "Fora de escopo" tem pelo menos um item
- [x] Nenhuma pergunta aberta bloqueia o primeiro critério
