# Publicacao da versao 20261208-5 (F1 + F1.1 + Etapa 1) — procedimento e rollback

Nada aqui deve ser executado sem autorizacao especifica.

## Estado verificado em 2026-12-08 (sem expor valores)

- Producao atual: deploy de 2026-10-22 (commit ~6ad2752), projeto Vercel `invest-track-acoes`.
- `AUTH_TOKEN_SECRET` existe em Production/Preview/Development (`vercel env ls`, so nomes).
- Teste direto: token assinado com o segredo padrao do codigo foi RECUSADO em producao
  (`GET /api/auth/me` -> 401, igual ao controle com assinatura aleatoria). A producao
  nao usa o segredo padrao. O tamanho do segredo nao foi lido; apos o deploy,
  `/api/health` mostra `authSecretConfigured` (16+ caracteres) sem revelar o valor.
- Nenhum segredo no historico do git (o `.env` commitado no inicio so tinha `VITE_*`).

## Antes do deploy

1. `npm test` (todos passando).
2. Cada aparelho: "Exportar backup" (leva carteira, vendas, watchlist, alertas,
   trailing com validacao/auditoria e historico de decisoes).
3. Fechar/recarregar abas antigas do app depois do deploy: a versao antiga nao
   consegue mais gravar na nuvem (recebe 428 "recarregue a pagina"). E proposital:
   ela apagaria validacao do trailing, auditoria e exclusoes.

## Deploy

1. Commit e push da branch; deploy de Preview primeiro (`vercel`), conferir:
   - `GET /api/health`: `authAvailable: true`, `authSecretConfigured: true`,
     `decisionHistory: false` (continua desligado).
   - Entrar, conferir carteira, salvar na nuvem, abrir em outro aparelho.
2. Promover para producao (`vercel --prod` ou promote do Preview).
3. Sessoes: o segredo nao muda, entao ninguem precisa entrar de novo.

## Se `authSecretConfigured` vier `false` depois do deploy

O login continua funcionando (segredo proprio, mas curto); o historico na nuvem fica
bloqueado. Rotacao recomendada (com autorizacao):
1. Gerar segredo novo (48+ caracteres aleatorios) e trocar em Production na Vercel.
2. Redeploy. Todos os tokens antigos deixam de valer: cada aparelho pede login de novo.
   Os dados locais e da nuvem nao sao afetados (o app pergunta antes de descartar algo).

## Rollback do codigo — o que de fato acontece

A versao de producao atual (2026-10-22) NAO conhece `trailingMeta`, `trailingAudit`,
`portfolioDeletions`, nem as configuracoes do motor. Ela grava a nuvem montando uma
lista fixa de campos. Portanto, depois de um rollback, a primeira sincronizacao feita
pela versao antiga APAGA esses campos na nuvem. "Ignorar campos desconhecidos" nao os
preserva.

O que sobrevive mesmo assim:
- No aparelho: as chaves novas do localStorage (validacao do trailing, auditoria,
  exclusoes, historico de decisoes) nao sao tocadas pela versao antiga.
- No backup exportado antes do deploy/rollback.
- Ao voltar para a versao nova, o aparelho reenvia o que tem localmente (merge).

Riscos reais de voltar para a versao antiga:
- Volta o bug das maximas do trailing (VALE3/WEGE3): alertas de trailing com maxima
  nao validada.
- Posicoes excluidas podem reaparecer; gravacao sem controle de versao entre aparelhos.

Recomendacao: preferir correcao para frente (novo deploy) a rollback. Se o rollback for
inevitavel: exportar backup em cada aparelho ANTES, promover o deploy anterior na
Vercel (Deployments -> invest-track-acoes-raa1hmi35 -> Promote), e evitar editar a
carteira em mais de um aparelho ate voltar para a versao nova.
