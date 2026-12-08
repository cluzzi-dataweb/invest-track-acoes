-- F2A: verificacao apos a migration (SOMENTE LEITURA). Esperado: ok = true em todas as linhas.
-- As ultimas consultas so listam (nao alteram) as demais tabelas do projeto.
select 'duas tabelas novas com RLS ligado e forcado' as verificacao,
       count(*) = 2 and bool_and(c.relrowsecurity and c.relforcerowsecurity) as ok
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and c.relname in ('invest_track_asset_map', 'invest_track_consensus_snapshot')
union all
select 'anon/authenticated sem nenhum privilegio', count(*) = 0
  from information_schema.role_table_grants
 where grantee in ('anon', 'authenticated')
   and table_name in ('invest_track_asset_map', 'invest_track_consensus_snapshot')
union all
select 'nenhuma policy (so o backend acessa)', count(*) = 0
  from pg_policies
 where schemaname = 'public' and tablename in ('invest_track_asset_map', 'invest_track_consensus_snapshot')
union all
select '4 triggers de protecao', count(*) = 4
  from pg_trigger t
 where not t.tgisinternal
   and t.tgname in ('invest_track_asset_map_guard', 'invest_track_asset_map_no_truncate',
                    'invest_track_consensus_snapshot_guard', 'invest_track_consensus_snapshot_no_truncate')
union all
select 'funcoes com search_path fixo', count(*) = 2
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname in ('invest_track_asset_map_guard', 'invest_track_consensus_snapshot_guard')
   and array_to_string(p.proconfig, ',') like '%search_path=%'
union all
select 'coluna source_version (versao do documento CVM)', count(*) = 1
  from information_schema.columns
 where table_schema = 'public' and table_name = 'invest_track_asset_map' and column_name = 'source_version'
union all
select 'tabelas novas vazias (antes do primeiro batch)',
       (select count(*) from public.invest_track_asset_map) = 0
       and (select count(*) from public.invest_track_consensus_snapshot) = 0;

-- Objetos do B3 Monitor (esperado: so invest_track_*; as duas novas entram aqui).
select table_name from information_schema.tables
 where table_schema = 'public' and table_name like 'invest_track%' order by 1;

-- Demais tabelas do projeto (ex.: Bankroll Intelligence): so leitura de estatisticas.
-- Comparar com a mesma consulta feita antes da migration: nada deve mudar.
select relname as tabela, n_live_tup as linhas_estimadas, n_tup_del as exclusoes_desde_reset
  from pg_stat_user_tables
 where schemaname = 'public' and relname not like 'invest_track%'
 order by relname;
