# F2A: dados de mercado compartilhados (mapa de ativos + consenso diário)

**Situação:** código pronto e testado localmente. Migration **não aplicada** em produção. Nada grava sem `MARKET_DATA_ENABLED=1`.

## O que entra

| Peça | Arquivo | Faz |
|---|---|---|
| Migration | `migrations/20261209_f2a_market_data.sql` | Cria `invest_track_asset_map` e `invest_track_consensus_snapshot` (RLS forçado, sem acesso anon/authenticated). Não altera tabela existente. |
| Rollback | `migrations/20261209_f2a_market_data_rollback.sql` | Remove só esses objetos. O histórico de decisões é preservado (testado). |
| Mapa CVM | `server/cvmAssetMap.js` | Ticker → CNPJ/tipo a partir de FCA `valor_mobiliario` e do informe mensal de FII. Usa a maior versão. Um ticker com mais de um CNPJ fica `ambiguo`, sem CNPJ (nunca no chute). |
| Tipo do ativo | `server/assetType.js` | Decide pela CVM (confirmado) e pelo `quoteType` do Yahoo (indicativo). O sufixo "11" sozinho nunca decide. |
| Gravação | `server/marketDataStore.js` | Grava o consenso de cada pregão na execução final do cron diário, sem requisição extra. Atualiza o mapa toda segunda às 10:00 UTC (`/api/cron/asset-map`, ~2 MB da CVM). |

## Ativação (somente com autorização)

1. Rodar `migrations/20261209_f2a_market_data.sql` no SQL Editor do projeto.
2. Rodar a verificação:
   ```sql
   select relname, relrowsecurity, relforcerowsecurity from pg_class
    where relname in ('invest_track_asset_map','invest_track_consensus_snapshot');          -- 2 linhas, true/true
   select count(*) from information_schema.role_table_grants
    where grantee in ('anon','authenticated')
      and table_name in ('invest_track_asset_map','invest_track_consensus_snapshot');       -- 0
   select trigger_name from information_schema.triggers
    where event_object_table = 'invest_track_consensus_snapshot';                           -- guard (update, delete) + no_truncate
   ```
3. Na Vercel, criar `MARKET_DATA_ENABLED=1` (Production) e publicar.
4. Disparar uma vez com `vercel crons run /api/cron/asset-map`. Esperado: `lastStatus: ok`, cerca de 1.070 linhas e cerca de 10 ambíguas. O consenso entra sozinho na próxima execução final (20:30 BRT).

## Checagem do Bankroll Intelligence (só leitura)

O código do B3 Monitor só referencia tabelas `invest_track_*` (`invest_track_users`, `invest_track_cloud_data`, `invest_track_decision_history` e as duas da F2A).

```sql
-- objetos do B3 Monitor (esperado: só invest_track_*)
select table_name from information_schema.tables
 where table_schema = 'public' and table_name like 'invest_track%' order by 1;
select event_object_table, trigger_name from information_schema.triggers
 where trigger_schema = 'public' and trigger_name like 'invest_track%' order by 1, 2;
-- demais tabelas: linhas e exclusões desde o último reset de estatísticas
select relname, n_live_tup, n_tup_del, last_autoanalyze from pg_stat_user_tables
 where schemaname = 'public' and relname not like 'invest_track%' order by relname;
select pg_size_pretty(pg_database_size(current_database()));
```
