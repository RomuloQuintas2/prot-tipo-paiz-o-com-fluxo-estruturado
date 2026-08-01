# Paizão — Briefing do Produto (v1)

## 1. Insight central

O gatilho emocional não é romance, é **gratidão e memória**. Quem compra é o(a) filho(a); quem recebe é o pai. A comunicação deve soar como "obrigado por tudo que você fez por mim", nunca como "te amo" no sentido romântico do LoveYuu.

## 2. Produto

- **Nome:** Paizão
- **Proposta de valor:** "Uma página com a história de vocês dois, a idade que você tem como filho(a) dele, e tudo que você quer agradecer — pronta em 5 minutos, entregue com QR Code."
- **Comprador:** sempre o filho ou filha (não o próprio pai).
- **Formato de entrega:** igual ao LoveYuu — página web personalizada + QR Code enviado por e-mail.

## 3. Escopo do MVP — Dois planos (espelhando o modelo do LoveYuu)

Vídeo foi **removido do escopo** (nos dois planos) para manter o site mais leve e rápido.

| Item | Plano 1 ano | Plano Para Sempre |
|---|---|---|
| Duração | 1 ano | Vitalício |
| Contador principal | Dias desde o nascimento do filho(a) — "há X dias, X anos você é meu pai" | Idem |
| Fotos | 1 foto | 3 fotos |
| Mensagem | Texto livre de agradecimento | Texto livre de agradecimento |
| Mídia sonora | Sem música | 1 música via link do YouTube |
| Vídeo | — | — |
| Colaboração familiar | Fora do escopo do MVP (v2) | Fora do escopo do MVP (v2) |
| Preço de referência (base LoveYuu) | ~R$19 | ~R$39 |

Observação de produto: no editor, o campo de mídia sonora do Plano Para Sempre é **apenas um campo de link do YouTube** (sem upload de áudio gravado) — reduz erros de envio, mantém o padrão já validado no LoveYuu e simplifica o desenvolvimento.

## 4. Marca e infraestrutura

- **Marca:** Paizão — produto e domínio **totalmente independentes** do LoveYuu. Nenhuma menção visível à marca-mãe para o usuário final.
- **Infraestrutura técnica:** reaproveitar integralmente a stack já validada do LoveYuu — gerador de QR Code, checkout/pagamento, editor de criação, envio automático por e-mail, hospedagem da página final. Zero reinvenção de engenharia, só nova camada de produto/copy/UI.

## 5. Fluxo de compra

1. Home com proposta de valor + contagem regressiva até 9 de agosto de 2026.
2. Escolha do plano: **1 ano** (1 foto, sem mídia sonora) ou **Para Sempre** (3 fotos + música OU áudio gravado, à escolha).
3. Formulário: nome do pai, nome do filho(a), data de nascimento do filho(a), mensagem, foto(s) conforme o plano, link de música do YouTube (se Plano Para Sempre).
4. Preview da página em tempo real.
5. Pagamento.
6. Entrega da página + QR Code por e-mail.

## 6. Go-to-market

- **Sem landing page dentro do LoveYuu** — lançamento como produto/domínio próprio.
- **Campanha paga curta e direta** (Meta Ads / TikTok Ads), com mensagem de urgência ("presente de última hora para o Dia dos Pais").
- Contagem regressiva visível no site reforça a urgência de compra.
- Ângulo de conteúdo orgânico: reação do pai ao escanear o QR Code — funciona de forma parecida ao viral do LoveYuu, mas com alcance potencialmente maior (público de "ter pai" é mais amplo que "estar namorando").

## 7. Fora do escopo do MVP (roadmap futuro)

- Colaboração da família (múltiplos parentes adicionando fotos/mensagens antes da entrega).
- Vídeo (removido para manter o site leve — pode ser reavaliado depois se a performance permitir).
- Upsell de produto físico (ex: quadro/caneca com QR Code).
- Recorrência (lembrete automático no próximo Dia dos Pais).

## 8. Próximos passos

1. **Claude Design** — protótipo visual: home (com countdown), formulário de criação, preview, tela de resultado/QR Code.
2. **Claude Code** — implementação reaproveitando a stack do LoveYuu, com domínio e branding independentes do Paizão.
