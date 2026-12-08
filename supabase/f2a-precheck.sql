-- F2A: pre-checagem de conflitos (SOMENTE LEITURA). Rodar ANTES da migration 20261209.
-- Resultado esperado: NENHUMA linha. Qualquer linha = nome ja usado; nao aplicar e avisar.
select 'tabela/indice' as tipo, c.relname as nome
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public'
   and c.relname in ('invest_track_asset_map', 'invest_track_consensus_snapshot', 'invest_track_asset_map_cnpj_idx',
                     'invest_track_asset_map_pkey', 'invest_track_consensus_snapshot_pkey')
union all
select 'funcao', p.proname
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname in ('invest_track_asset_map_guard', 'invest_track_consensus_snapshot_guard')
union all
select 'trigger', t.tgname
  from pg_trigger t
 where not t.tgisinternal
   and t.tgname in ('invest_track_asset_map_guard', 'invest_track_asset_map_no_truncate',
                    'invest_track_consensus_snapshot_guard', 'invest_track_consensus_snapshot_no_truncate')
union all
select 'papel ausente', r.rolname
  from (values ('anon'), ('authenticated')) as r(rolname)
 where not exists (select 1 from pg_roles x where x.rolname = r.rolname);
