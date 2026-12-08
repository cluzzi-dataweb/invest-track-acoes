-- F2A: verificacao apos a migration (SOMENTE LEITURA). Uma unica tabela de resultado.
-- Esperado: ok = true em todas as linhas que tem ok. Linhas com ok vazio so informam
-- (comparar as '3-situacao' com a pre-checagem: nada fora das tabelas novas deve mudar).
with novas as (
  select c.oid, c.relname, c.relrowsecurity, c.relforcerowsecurity
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname in ('invest_track_asset_map', 'invest_track_consensus_snapshot')
),
privs as (
  select r.rolname, t.relname, p.priv,
         has_table_privilege(r.rolname, t.oid, p.priv) as tem
    from (values ('anon'), ('authenticated'), ('service_role')) as r(rolname)
    cross join novas t
    cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) as p(priv)
   where exists (select 1 from pg_roles x where x.rolname = r.rolname)
),
colunas as (
  select r.rolname, bool_or(has_any_column_privilege(r.rolname, t.oid, 'SELECT, INSERT, UPDATE, REFERENCES')) as tem
    from (values ('anon'), ('authenticated')) as r(rolname)
    cross join novas t
   where exists (select 1 from pg_roles x where x.rolname = r.rolname)
   group by r.rolname
),
precisa(relname, priv) as (
  values ('invest_track_asset_map', 'SELECT'), ('invest_track_asset_map', 'INSERT'), ('invest_track_asset_map', 'UPDATE'),
         ('invest_track_consensus_snapshot', 'SELECT'), ('invest_track_consensus_snapshot', 'INSERT')
)
select '1-estrutura' as grupo, 'duas tabelas novas com RLS ligado e forcado' as verificacao,
       count(*) = 2 and bool_and(relrowsecurity and relforcerowsecurity) as ok, count(*)::text || ' tabela(s)' as detalhe
  from novas
union all
select '1-estrutura', 'nenhuma policy (so o backend acessa)', count(*) = 0, count(*)::text || ' policy(s)'
  from pg_policies
 where schemaname = 'public' and tablename in ('invest_track_asset_map', 'invest_track_consensus_snapshot')
union all
select '1-estrutura', '4 triggers de protecao', count(*) = 4, string_agg(t.tgname::text, ', ' order by t.tgname)
  from pg_trigger t join novas n on n.oid = t.tgrelid
 where not t.tgisinternal
   and t.tgname in ('invest_track_asset_map_guard', 'invest_track_asset_map_no_truncate',
                    'invest_track_consensus_snapshot_guard', 'invest_track_consensus_snapshot_no_truncate')
union all
select '1-estrutura', 'funcoes com search_path fixo', count(*) = 2, string_agg(p.proname::text, ', ')
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname in ('invest_track_asset_map_guard', 'invest_track_consensus_snapshot_guard')
   and array_to_string(p.proconfig, ',') like '%search_path=%'
union all
select '1-estrutura', 'coluna source_version (versao do documento CVM)', count(*) = 1, coalesce(max(data_type::text), 'ausente')
  from information_schema.columns
 where table_schema = 'public' and table_name = 'invest_track_asset_map' and column_name = 'source_version'
union all
select '1-estrutura', 'tabelas novas vazias (antes da primeira carga)',
       (select count(*) from public.invest_track_asset_map) = 0 and (select count(*) from public.invest_track_consensus_snapshot) = 0,
       (select count(*) from public.invest_track_asset_map)::text || ' cadastro / '
       || (select count(*) from public.invest_track_consensus_snapshot)::text || ' consenso'
union all
select '2-permissoes', r.rolname || ': nenhum privilegio efetivo nas tabelas novas',
       not coalesce(bool_or(p.tem), false) and not coalesce((select c.tem from colunas c where c.rolname = r.rolname), false),
       coalesce(string_agg(p.relname || '.' || p.priv, ', ') filter (where p.tem), 'nenhum')
  from (values ('anon'), ('authenticated')) as r(rolname)
  left join privs p on p.rolname = r.rolname
 group by r.rolname
union all
select '2-permissoes', 'service_role: le e grava o que o backend usa',
       count(*) = 5 and bool_and(coalesce(p.tem, false)),
       coalesce(string_agg(n.relname || '.' || n.priv, ', ') filter (where not coalesce(p.tem, false)), 'tudo presente')
  from precisa n
  left join privs p on p.rolname = 'service_role' and p.relname = n.relname and p.priv = n.priv
union all
select '2-permissoes', 'service_role ignora RLS (bypassrls)', coalesce(bool_and(rolbypassrls), false),
       case when count(*) = 0 then 'papel ausente' else 'rolbypassrls=' || bool_and(rolbypassrls)::text end
  from pg_roles where rolname = 'service_role'
union all
select '2-permissoes', 'service_role: alterar/apagar consenso barrado pelo trigger (privilegio nao basta)',
       (select count(*) from pg_trigger t join novas n on n.oid = t.tgrelid
         where n.relname = 'invest_track_consensus_snapshot' and not t.tgisinternal) = 2,
       'privilegios UPDATE/DELETE/TRUNCATE: ' || coalesce((select string_agg(priv, ', ') from privs
         where rolname = 'service_role' and relname = 'invest_track_consensus_snapshot' and priv in ('UPDATE', 'DELETE', 'TRUNCATE') and tem), 'nenhum')
union all
select '3-situacao', 'tabela: ' || c.relname, null,
       'linhas estimadas: ' || coalesce(s.n_live_tup, 0) || '; exclusoes desde o reset: ' || coalesce(s.n_tup_del, 0)
       || '; RLS: ' || case when c.relrowsecurity then 'ligado' else 'desligado' end
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  left join pg_stat_user_tables s on s.relid = c.oid
 where n.nspname = 'public' and c.relkind in ('r', 'p')
order by 1, 2;
