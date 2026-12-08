# Backlog prioritario (registrado em 2026-12-08)

## Seguranca / sincronizacao (prioridade alta)
1. **Segredo de token fraco em todos os ambientes.** `/api/health` do Preview mostra
   `authSecretStrong: false`; a mesma variavel `AUTH_TOKEN_SECRET` vale para Development,
   Preview e Production. Rotacionar com segredo aleatorio (48+ caracteres) SO para
   Production, outro para Preview/Development. Derruba as sessoes (novo login), nao os dados.
   Aguarda autorizacao.
2. Sincronizacao segura de **vendas** (exclusoes e edicoes concorrentes).
3. Sincronizacao de **watchlist** (exclusoes hoje voltam pela uniao).
4. Sincronizacao de **alertas** (uniao por id; resolver/apagar nao propaga com seguranca).
5. Sincronizacao de **configuracoes** (hoje a nuvem prevalece no login; sem versao por campo).
6. Modelo geral de exclusoes/conflitos para todas as colecoes (mesmo padrao de
   `portfolioDeletions` + versao por item).
7. **Rotas legadas sem autenticacao**: `/api/storage/:profileId` (api/index.js e
   server/index.js) le e grava por id de perfil sem login. Revisar uso e remover ou proteger.
   Tambem `/api/cloud/data` (PUT sem versao, nao usado pelo app atual).
8. Revogar o token de "Protection Bypass for Automation" criado pelo `vercel curl` em
   2026-12-08, quando nao for mais necessario (Vercel -> Settings -> Deployment Protection).

## Motor de decisao
9. Calibracao das regras (R05/R06/R08/R13 e limites) com o historico de decisoes e os
   resultados em 7/30/90/180 dias, depois de meses de coleta.

## Historico na nuvem (Etapa 2)
10. Crescimento: 1.116 bytes por registro medidos em Postgres (tabela + indices). Ver
    estimativa e opcoes de reducao no relatorio da Etapa 2.
11. Coleta com o app fechado: rotina agendada gratuita (GitHub Actions ou Vercel Cron).

## Visual
12. Indicadores do topo truncam valores em 1440 px ("R$ 38.143,...").
