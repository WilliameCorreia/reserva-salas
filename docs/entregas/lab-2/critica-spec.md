# Crítica da SPEC-002 · correção do Lab 2

- **Data da correção:** 18/12/2026
- **Objeto avaliado:** versão original da SPEC-002 registrada no commit `f6bb5e6`
- **Regra do professor:** no Lab 2, escrever e criticar a SPEC; a implementação pertence ao Lab 4.

## 1. Critérios não testáveis ou incompletos

- O cancelamento não dizia qual rota HTTP seria usada.
- “Reserva cancelada” não definia o estado observável em `GET /reservas`.
- A SPEC não provava que o horário cancelado voltava a ficar disponível.
- A regra de justificativa em branco aparecia apenas nas decisões, sem caso de borda obrigatório.
- O instante exato do início estava decidido, mas não aparecia como teste obrigatório.

## 2. Ambiguidades encontradas

1. A reserva seria apagada ou marcada como cancelada?
2. Como o cancelamento seria solicitado pela API?
3. Quem poderia cancelar uma reserva sem autenticação?
4. Uma reserva cancelada continuaria bloqueando o horário?
5. O que aconteceria exatamente quando `agora == inicio`?

## 3. Casos de borda esquecidos

- Justificativa vazia, somente com espaços ou não textual.
- ID inexistente, `0` ou não numérico.
- Cancelamento exatamente no início da reserva.
- Garantia de que uma recusa não altera o estado.
- Resposta 204 realmente sem corpo.
- Reutilização do mesmo horário depois do cancelamento.

## 4. Escopo

Permanecem fora desta entrega: autenticação, autorização por responsável, secretaria, notificações, recorrência, auditoria completa e compensação. A regra especial da secretaria pertence a uma SPEC posterior.

## 5. Nota

- **Versão original:** 6/10 — tinha problema, usuários, cinco comportamentos e fora de escopo, mas faltavam contrato HTTP e efeitos observáveis completos.
- **Versão corrigida nesta entrega documental:** 10/10 — contrato, estado, dependência e bordas estão explícitos; a autenticação é uma exclusão deliberada, registrada em “Fora de escopo”, e não bloqueia nenhum critério deste laboratório.

## Decisões aplicadas na revisão

- `DELETE /reservas/{id}` com corpo opcional contendo `justificativa`.
- A reserva permanece em `GET /reservas` com `status: "cancelada"`.
- Reserva cancelada não bloqueia novas reservas.
- `agora >= inicio` significa que a reserva começou.
- Texto vazio ou somente com espaços não é justificativa válida.
- O Lab 2 é documental; o código antecipado não é apresentado como requisito desse laboratório.
