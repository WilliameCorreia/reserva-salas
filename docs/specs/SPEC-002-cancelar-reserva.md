# SPEC-002 · Cancelar reserva

- **Situação:** rascunho
- **Dono:** coordenação do curso

## Problema
Professores e secretaria precisam cancelar reservas quando há mudança de planos ou conflito. Sem cancelamento, a sala fica inutilizável no horário mesmo que ninguém use.

## Quem usa
Professores (cancelam suas próprias reservas) e secretaria (pode precisar cancelar em emergência). Mesmo público do SPEC-001: cerca de 80 professores, 3 salas.

## Critérios de aceite
- **CA-1** · Dado uma reserva que começa no futuro (em 2 horas), quando solicito cancelamento sem justificativa, então a reserva é cancelada (204).
- **CA-2** · Dado uma reserva que já começou (5 minutos atrás), quando solicito cancelamento sem justificativa, então recebo 400 indicando que justificativa é obrigatória.
- **CA-3** · Dado uma reserva que já começou, quando solicito cancelamento com justificativa válida (string não vazia, sem espaços em branco apenas), então a reserva é cancelada (204).
- **CA-4** · Dado um ID de reserva que não existe, quando solicito cancelamento, então recebo 404.
- **CA-5** · Dado uma reserva já cancelada, quando solicito cancelamento novamente, então recebo 400 indicando que já foi cancelada.

## Fora de escopo
- Notificação por e-mail ao responsável (SPEC futura).
- Login e autenticação (quem pode cancelar qual reserva).
- Cancelamento recorrente (aplica a toda a série).
- Auditoria (registro de quem cancelou e quando).
- Reembolso ou compensação (gestão de créditos de reserva).

## Riscos e perguntas
- **Pergunta:** A reserva cancelada é deletada do banco ou marcada como `cancelada`? (Decidido: será marcada com status `cancelada` para auditoria futura, mas o CA-4 e CA-5 usam a mesma função, então a lógica é: se existe e está cancelada, retorna 400 com "já foi cancelada").
- **Pergunta:** Qual é a tolerância de minutos para considerar que uma reserva "já começou"? (Decidido: se `agora >= inicio`, a reserva começou. Sem tolerância.)
- **Pergunta:** Justificativa vazia ou só espaços em branco é válida? (Decidido: não. Deve haver pelo menos um caractere não-branco.)
