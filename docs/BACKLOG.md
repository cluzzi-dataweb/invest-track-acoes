# Backlog prioritario (registrado em 2026-12-08)

## Seguranca / sincronizacao (prioridade alta)
2. Sincronizacao segura de **vendas** (exclusoes e edicoes concorrentes).
3. Sincronizacao de **watchlist** (exclusoes hoje voltam pela uniao).
4. Sincronizacao de **alertas** (uniao por id; resolver/apagar nao propaga com seguranca).
5. Sincronizacao de **configuracoes** (hoje a nuvem prevalece no login; sem versao por campo).
6. Modelo geral de exclusoes/conflitos para todas as colecoes (mesmo padrao de
   `portfolioDeletions` + versao por item).

## Motor de decisao
9. Calibracao das regras (R05/R06/R08/R13 e limites) com o historico de decisoes e os
   resultados em 7/30/90/180 dias, depois de meses de coleta.

## Historico na nuvem (Etapa 2)
10. Crescimento: 1.116 bytes por registro medidos em Postgres (tabela + indices). Ver
    estimativa e opcoes de reducao no relatorio da Etapa 2.

## Dados de mercado (F2)
12. Busca de ativos (`/api/search`, dev e Vercel) classifica ETF e MUTUALFUND como "fii" (BOVA11 vira FII).
    Trocar por `server/assetType.js` + `invest_track_asset_map` depois da migration F2A.
13. Tickers padrao ausentes do cadastro CVM 2026 (MRFG3, NTCO3, EMBR3, GNDI3, TRPL4, BCFF11):
    provavel renomeacao/incorporacao; confirmar antes de trocar a lista.
14. F2B: fundamentos CVM DFP/ITR (13 a 30 MB por zip) fora da funcao serverless.


## Resolvido em 2026-12-08 (versao 20261208-7)
- Historico na nuvem ativo; avaliacao diaria pelo Vercel Cron (21:30 e 23:30 UTC, dias uteis).
- Token de bypass da Vercel revogado apos cada uso.

## Resolvido em 2026-12-08 (versao 20261208-6)
- Segredo de login rotacionado (3 ambientes independentes); token antigo recusado.
- Rotas sem login/sem versao desativadas (410).
- Indicadores do topo sem corte (390-1920 px).
- Dados locais e backups isolados por conta no navegador.

## Limpeza futura
- Linhas `snapshot:legacy:*` (uma por conta por deploy): definir retencao (ex.: manter
  as 5 mais recentes) quando o volume justificar. Nao apagar sem autorizacao.
- `src/` (app TypeScript antigo, nao publicado) ainda referencia `/api/cloud/data`.
