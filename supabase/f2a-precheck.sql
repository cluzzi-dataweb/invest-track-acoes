-- F2A: pre-checagem (SOMENTE LEITURA). Rodar ANTES da migration 20261209.
-- Uma unica tabela de resultado (o SQL Editor do Supabase so mostra a ultima consulta).
-- Esperado: NENHUMA linha com grupo '1-CONFLITO'.
--   '2-aviso'    = a F2A ja foi aplicada antes; reexecutar a migration atualiza sem perder dados.
--   '3-situacao' = retrato das tabelas atuais (guardar para comparar com a verificacao).
with f2a_previa as (
  select exists (
    select 1 from pg_trigger t
      join pg_class c on c.oid = t.tgrelid
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'invest_track_asset_map'
       and t.tgname = 'invest_track_asset_map_guard' and not t.tgisinternal
  ) as sim
),
nomes_f2a as (
  select 'tabela/indice' as tipo, c.relname::text as nome
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relname in ('invest_track_asset_map', 'invest_track_consensus_snapshot', 'invest_track_asset_map_cnpj_idx',
                       'invest_track_asset_map_pkey', 'invest_track_consensus_snapshot_pkey')
  union all
  select 'funcao', p.proname::text
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname in ('invest_track_asset_map_guard', 'invest_track_consensus_snapshot_guard')
  union all
  select 'trigger', t.tgname::text
    from pg_trigger t
   where not t.tgisinternal
     and t.tgname in ('invest_track_asset_map_guard', 'invest_track_asset_map_no_truncate',
                      'invest_track_consensus_snapshot_guard', 'invest_track_consensus_snapshot_no_truncate')
)
select case when (select sim from f2a_previa) then '2-aviso' else '1-CONFLITO' end as grupo,
       x.tipo || ': ' || x.nome as objeto,
       case when (select sim from f2a_previa) then 'F2A ja aplicada antes: reexecutar a migration atualiza (add column if not exists)'
            else 'nome ja usado por outro objeto: NAO aplicar e avisar' end as situacao
  from nomes_f2a x
union all
select '1-CONFLITO', 'papel: ' || r.rolname, 'papel esperado do Supabase ausente'
  from (values ('anon'), ('authenticated'), ('service_role')) as r(rolname)
 where not exists (select 1 from pg_roles p where p.rolname = r.rolname)
union all
select '3-situacao', 'tabela: ' || c.relname,
       'linhas estimadas: ' || coalesce(s.n_live_tup, 0) || '; exclusoes desde o reset: ' || coalesce(s.n_tup_del, 0)
       || '; RLS: ' || case when c.relrowsecurity then 'ligado' else 'desligado' end
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  left join pg_stat_user_tables s on s.relid = c.oid
 where n.nspname = 'public' and c.relkind in ('r', 'p')
order by 1, 2;
