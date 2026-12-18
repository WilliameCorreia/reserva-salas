# SPEC-002 · Cancelar reserva

- **Situação:** aprovada após crítica
- **Dono:** coordenação do curso
- **Pré-requisito para provar a liberação do horário:** CA-2 da SPEC-001 (conflito de horário)

## Problema
Quando uma reserva deixa de ser necessária, a sala continua ocupada na agenda e pode impedir outra turma de usar o horário. Professores precisam cancelar reservas futuras e justificar cancelamentos depois do início.

## Quem usa
Professores, cerca de 80 pessoas, em 3 salas. A identidade de quem solicita o cancelamento não é verificada nesta entrega.

## Contrato
- Rota: `DELETE /reservas/{id}`.
- Corpo opcional: `{ "justificativa": "mudança de agenda" }`.
- O identificador da URL é a única fonte da reserva-alvo; um campo `id` enviado no corpo é ignorado e não pode redirecionar o cancelamento.
- A reserva não é apagada: seu `status` muda de `"ativa"` para `"cancelada"` e ela continua em `GET /reservas`.
- Reserva cancelada deixa de bloquear o horário quando o conflito da SPEC-001 estiver implementado.
- Uma reserva começou quando `agora >= inicio`, sem tolerância.
- Justificativa válida é texto com pelo menos um caractere que não seja espaço em branco.

## Critérios de aceite
- **CA-1** · Dada uma reserva ativa que começa no futuro, em 2 horas, quando solicito `DELETE /reservas/{id}` sem justificativa, então recebo 204 sem corpo e `GET /reservas` mostra a reserva com `status: "cancelada"`.
- **CA-2** · Dada uma reserva ativa que começou há 5 minutos, quando solicito o cancelamento sem justificativa, então recebo 400 informando que a justificativa é obrigatória e a reserva continua `"ativa"`.
- **CA-3** · Dada uma reserva ativa que já começou, quando solicito o cancelamento com justificativa válida, então recebo 204 sem corpo e `GET /reservas` mostra a reserva com `status: "cancelada"`.
- **CA-4** · Dado um ID de reserva que não existe ou não é um inteiro positivo (`0`, `-1`, `abc`), quando solicito o cancelamento, então recebo 404 indicando que a reserva não foi encontrada.
- **CA-5** · Dada uma reserva já cancelada, quando solicito o cancelamento novamente, então recebo 400 indicando que ela já foi cancelada.
- **CA-6** · Dada uma reserva cancelada, quando outra pessoa solicita a mesma sala no mesmo intervalo, então a nova reserva recebe 201; uma reserva ativa no mesmo intervalo continua recebendo 409.

## Casos de borda obrigatórios nos testes da implementação
- `agora` exatamente igual ao início: a reserva já começou.
- Justificativa vazia, contendo somente espaços ou que não seja texto: inválida.
- Cancelamento bem-sucedido: resposta 204 sem corpo.
- Cancelamento recusado: o estado da reserva não muda.

## Fora de escopo
- Login, autenticação e autorização de quem pode cancelar cada reserva.
- Cancelamento pela secretaria sem justificativa, tratado em SPEC posterior.
- Notificação por e-mail.
- Cancelamento recorrente.
- Auditoria de quem cancelou e quando.
- Reembolso ou compensação.

## Decisões e riscos
- Manter a reserva com `status: "cancelada"` facilita auditoria futura, mas a auditoria completa continua fora de escopo.
- Sem autenticação, a API não consegue garantir que um professor está cancelando apenas a própria reserva; o risco foi aceito nesta entrega.
- O CA-6 depende da regra de conflito da SPEC-001 e só pode ficar verde depois do Lab 3.
- A implementação foi antecipada no commit do Lab 2, embora o exercício pedisse apenas escrever e criticar a SPEC. O desvio está registrado no diário e não altera o contrato acima.
