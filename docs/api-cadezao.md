# API do Cadezão (recebida do Quadrante)

O Quadrante entrega aqui cada resposta do **Cadezão – Avaliação individual do servo** logo depois que o servo envia.
Quando a entrega dá certo, o Quadrante apaga o texto e fica só com a marca de que o servo respondeu.

## Configuração

- Governança: variável `CADEZAO_API_TOKEN` com 32 caracteres ou mais (`openssl rand -hex 32`). Sem ela, a API responde 401.
- Quadrante: *Configurações › Cadezão*, com o endereço da Governança (ex.: `https://governanca.exemplo.org`) e o mesmo token.
  O Quadrante testa enviando um corpo vazio, que tem de voltar 400 (endereço e token certos, sem gravar nada).

## Chamada

```
POST /api/cadezao
Authorization: Bearer <CADEZAO_API_TOKEN>
Content-Type: application/json

{
  "origemId": "servo-3864",
  "missao": "25º Acampamento de Carnaval",
  "setor": "COZINHA",
  "servoNome": "Maria Aparecida de Souza",
  "servoCelular": "48999990000",
  "respondidaEm": "2026-12-29T12:00:00.000Z",
  "respostas": [
    { "pergunta": "1. Preparação espiritual — Como você se preparou…?", "resposta": "…" }
  ]
}
```

- `origemId` identifica a resposta no Quadrante (uma por servo e missão): reenviar a mesma **não duplica**.
- Respostas: 200 `{"ok":true}`; 400 dados inválidos (`{"erro":"…"}`); 401 token errado ou API sem token; 500 falha ao gravar.

## Quem lê

A tela **Cadezão** mostra as avaliações só ao Presidente, ao Coordenador da Associação (`coord_associacao`) e ao
superadmin. A tabela `gov.cadezao_resposta` não tem gatilho de auditoria, para o texto não ir para o log.
