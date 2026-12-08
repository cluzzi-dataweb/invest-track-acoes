-- F2A: conferencia em producao (NAO ALTERA NADA). Rodar DEPOIS da carga inicial do cadastro.
-- Tudo roda num unico bloco que TERMINA COM ERRO PROPOSITAL: o Postgres desfaz qualquer efeito
-- dos testes, mesmo que uma protecao falhe. O relatorio aparece como mensagem de erro.
-- Esperado: nenhuma linha "FALHOU".
do $f2a$
declare
  rep text := '';
  expected text[] := array['85e9211e8d6351f06ff92d1b9761c5ca',
    '36a8af6f7378b880409e0522c790d13e',
    'ff7b19940bc07661843f5f70b8cf388d',
    '0312e55953a2a157b41c20adaaaf50df',
    '2befcdd2c566164544daf63516fa8dbf',
    'e5421889609b8144580528bda897c81c',
    'de4d1721f91e859aa430faecb61d27ed',
    'd2b11065e91bae8292315f6f0109e0a6',
    '345b12661cf815d918a805c7c15accbe',
    '225a7c972e03134db9e26fbbbcb163bf',
    '74383bf23602e4a2c84db8ed4694fa1c',
    '3e2fb336bc127d4615500dac471ec626',
    '4036fba5de9c44e210bad6143d7f9d16',
    'd1d6a726d11d93ed1de120608d031ca2',
    'c16e054ec7a8116a5bd54e2bd514c8be',
    '4fc210e6f5e88db4c7938f776b049052',
    'af2bbb321cb2552de5e5af192e0cc4eb',
    'd5fa2c2a1977b415cae8b23ee40ab98c',
    'c016e9bf3b5ec1765d34ea7b887ffc99',
    'c6c9f6ee22e78e2951cfc8b5943dd19f',
    'ad2b738af5c0bc46fc30eb00516f1be8',
    '2ce77dc8752dc9a9525e4f9eda0034bd',
    'b4474dc578a80306e270ab69155840f5',
    'bbec6d69dde30f786b444117257c3e5f',
    '5eb63ff559e752da7a9da97457fb2499',
    '939ad34299689799ff77b87eb8798ccf',
    '90742188af417beec38fabb432bb060f',
    '2eb92331ebb7cc0a0659cccef3e8d680',
    'e4224e4e559c027c282daaa7a0e063b7',
    'e77c4d6785fb24ca51ebd41cc7bc0b1f',
    '1944a45e76fd2f3909f30089b2a4bdf7',
    '6a346c755c12f4faa1529c24ab5ac504',
    '9fb11cc8d818986d2c7d37d52d579ba8',
    'f69ce6090829032bb65a9c13c339df66',
    '1f0d8671cef6d33edd0d24623e3542b6',
    'fa0ad1774ac2e612d536d2b686b67d9f',
    '452a0f4dbea8921e32b41e3b6df7aae4',
    '65cb4a04bc50f97cf575a660b230c024',
    '885defc3e0f70c3a7cc8018674329320',
    '44bfa7d1d4748420b5c3670911c5496e',
    'a8e012f94ed711f63e8fbddcf26d8cff',
    'ff17ba70ba47bab8fbb7481d04abf68a',
    '0b0a3cd72551132222e2fa17fd3ea543',
    'f7a398b1859b0c10d099970a64e50041',
    'a3426a0600d1527e246ac3578545c072',
    '8f0d390568b537e671f37d24076f2409',
    'bf6e2d5c7fdc183a2701f975b7424c50',
    'ae40b758ecae7a04238e788ff4602ba9',
    '3763b959274d0de1244a0ff83d628b11',
    'a47ffc3b4c9cd934d050d7eb0f9dee2a',
    '5b900152683908d40092074184cd5c51',
    '6a3d616c8d4da3fa1e631fc7915fe7be',
    '237c0e3211d2cbf1c7f833a8e6441097',
    'ed3edc202db56542f0f70fa3cd28fda9',
    '104967ad2441c33ee972a83fc24ee1cb',
    'fde10b4cfce641ac650b8ccfef06390e',
    'd7348be58f129aabac170a2738f55610',
    '11114752297207064e7c43fc1137b8b9',
    'c97645a166eca5a48eaa59ef05df2ef0',
    'ffa1b93ee390edb07df65177676dd2cc',
    '50ce80e1c04c322f90bc41ae9e7b6477',
    '18c96c3877191f61840d3d3dfd6747a4',
    '1ba0db6f5aaa3b9a648ff0333edf2922',
    'bc04533989eca58afe3a5f464d387134',
    'ca9cd8e46912da3ac4ca1967e2affeca',
    'a0c512a85094b937f577ad7d45b63074',
    '8cc43b071b7566791b8f6b2d989503c0',
    '249e7a9d87b918c56a9c637e2e37a21d',
    'cc8d4d3ebf5b06b91ae539a4c2635692']::text[];
  actual text[];
  missing text[];
  extra text[];
  tk text;
  st0 text; rd0 date; sv0 int;
  st1 text; rd1 date; sv1 int;
  n int; m numeric;
  okv boolean;
  role_name text;
  tbl text;
begin
  -- 1) Estrutura identica a migration do repositorio (impressao digital por objeto).
  with items as (
    select 'col:' || table_name || '.' || column_name || ':' || data_type || ':' || is_nullable || ':' || coalesce(column_default, '') as item
      from information_schema.columns
     where table_schema = 'public' and table_name in ('invest_track_asset_map', 'invest_track_consensus_snapshot')
    union all
    select 'con:' || c.relname || ':' || pg_get_constraintdef(k.oid)
      from pg_constraint k join pg_class c on c.oid = k.conrelid join pg_namespace s on s.oid = c.relnamespace
     where s.nspname = 'public' and c.relname in ('invest_track_asset_map', 'invest_track_consensus_snapshot')
    union all
    select 'idx:' || indexdef from pg_indexes
     where schemaname = 'public' and tablename in ('invest_track_asset_map', 'invest_track_consensus_snapshot')
    union all
    select 'trg:' || pg_get_triggerdef(t.oid)
      from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace s on s.oid = c.relnamespace
     where s.nspname = 'public' and c.relname in ('invest_track_asset_map', 'invest_track_consensus_snapshot') and not t.tgisinternal
    union all
    select 'fn:' || p.proname || ':' || md5(btrim(regexp_replace(p.prosrc, '\s+', ' ', 'g'))) || ':' || coalesce(array_to_string(p.proconfig, ','), '') || ':' || p.prosecdef::text
      from pg_proc p join pg_namespace s on s.oid = p.pronamespace
     where s.nspname = 'public' and p.proname in ('invest_track_asset_map_guard', 'invest_track_consensus_snapshot_guard')
    union all
    select 'rls:' || c.relname || ':' || c.relrowsecurity::text || ':' || c.relforcerowsecurity::text
      from pg_class c join pg_namespace s on s.oid = c.relnamespace
     where s.nspname = 'public' and c.relname in ('invest_track_asset_map', 'invest_track_consensus_snapshot')
    union all
    select 'pol:' || tablename || ':' || policyname from pg_policies
     where schemaname = 'public' and tablename in ('invest_track_asset_map', 'invest_track_consensus_snapshot')
  )
  select array_agg(item order by item) into actual from items;
  select coalesce(array_agg(e), '{}') into missing from unnest(expected) e where e <> all (select md5(a) from unnest(actual) a);
  select coalesce(array_agg(a), '{}') into extra from unnest(actual) a where md5(a) <> all (expected);
  rep := rep || case when cardinality(missing) = 0 and cardinality(extra) = 0 then 'OK     ' else 'FALHOU ' end
         || 'estrutura identica a migration (' || cardinality(actual) || ' objetos conferidos)' || chr(10);
  if cardinality(extra) > 0 then
    rep := rep || '         diferente: ' || left(array_to_string(extra, ' | '), 1500) || chr(10);
  end if;
  if cardinality(missing) > 0 then
    rep := rep || '         ausentes: ' || cardinality(missing) || chr(10);
  end if;

  -- 2) anon e authenticated: acesso direto barrado (leitura e escrita, nas duas tabelas).
  foreach role_name in array array['anon', 'authenticated'] loop
    foreach tbl in array array['invest_track_asset_map', 'invest_track_consensus_snapshot'] loop
      begin
        execute format('set local role %I', role_name);
        begin
          execute format('select count(*) from public.%I', tbl) into n;
          okv := false;
        exception when insufficient_privilege then okv := true;
        end;
        begin
          execute format('insert into public.%I default values', tbl);
          okv := false;
        exception when insufficient_privilege then null;
                  when others then okv := false;
        end;
        reset role;
        rep := rep || case when okv then 'OK     ' else 'FALHOU ' end || role_name || ': sem leitura nem escrita em ' || tbl || chr(10);
      exception when others then
        reset role;
        rep := rep || 'FALHOU ' || role_name || ' em ' || tbl || ': ' || sqlerrm || chr(10);
      end;
    end loop;
  end loop;

  -- 3) Protecoes efetivas, testadas como o backend (service_role).
  begin
    set local role service_role;
  exception when others then
    rep := rep || 'FALHOU nao foi possivel assumir service_role: ' || sqlerrm || chr(10);
  end;

  select ticker, status, reference_date, source_version into tk, st0, rd0, sv0
    from public.invest_track_asset_map where reference_date is not null and status = 'ativo' order by ticker limit 1;
  if tk is null then
    rep := rep || 'FALHOU cadastro vazio: rodar depois da carga inicial' || chr(10);
  else
    begin
      execute format('delete from public.invest_track_asset_map where ticker = %L', tk);
      rep := rep || 'FALHOU cadastro: DELETE de linha real NAO foi bloqueado (desfeito pelo erro final)' || chr(10);
    exception when others then
      rep := rep || case when sqlerrm like '%bloqueada%' then 'OK     ' else 'FALHOU ' end || 'cadastro: DELETE de linha real bloqueado (' || tk || ')' || chr(10);
    end;
    begin
      truncate public.invest_track_asset_map;
      rep := rep || 'FALHOU cadastro: TRUNCATE NAO foi bloqueado (desfeito pelo erro final)' || chr(10);
    exception when others then
      rep := rep || case when sqlerrm like '%bloqueada%' or sqlstate = '42501' then 'OK     ' else 'FALHOU ' end || 'cadastro: TRUNCATE bloqueado' || chr(10);
    end;
    update public.invest_track_asset_map set reference_date = reference_date - 400, status = 'sem-registro-atual' where ticker = tk;
    select status, reference_date into st1, rd1 from public.invest_track_asset_map where ticker = tk;
    rep := rep || case when st1 = st0 and rd1 = rd0 then 'OK     ' else 'FALHOU ' end || 'cadastro: documento mais antigo ignorado (situacao e data intactas)' || chr(10);
    update public.invest_track_asset_map set source_version = coalesce(source_version, 0) + 10 where ticker = tk;
    update public.invest_track_asset_map set source_version = coalesce(sv0, 0) + 9, status = 'sem-registro-atual' where ticker = tk;
    select status, source_version into st1, sv1 from public.invest_track_asset_map where ticker = tk;
    rep := rep || case when st1 = st0 and sv1 = coalesce(sv0, 0) + 10 then 'OK     ' else 'FALHOU ' end || 'cadastro: mesma data com versao menor ignorada; versao maior aplicada' || chr(10);
  end if;

  begin
    insert into public.invest_track_consensus_snapshot (ticker, session_key, target_mean, analysts, source, fetched_at)
      values ('ZZTESTE9', current_date, 10, 1, 'yahoo', now());
    insert into public.invest_track_consensus_snapshot (ticker, session_key, target_mean, analysts, source, fetched_at)
      values ('ZZTESTE9', current_date, 99, 1, 'yahoo', now()) on conflict (ticker, session_key) do nothing;
    select count(*), max(target_mean) into n, m from public.invest_track_consensus_snapshot where ticker = 'ZZTESTE9';
    rep := rep || case when n = 1 and m = 10 then 'OK     ' else 'FALHOU ' end || 'consenso: um retrato por ativo e pregao; reenvio nao sobrescreve' || chr(10);
    begin
      update public.invest_track_consensus_snapshot set target_mean = 1 where ticker = 'ZZTESTE9';
      rep := rep || 'FALHOU consenso: UPDATE NAO foi bloqueado' || chr(10);
    exception when others then
      rep := rep || case when sqlerrm like '%imutavel%' then 'OK     ' else 'FALHOU ' end || 'consenso: UPDATE bloqueado' || chr(10);
    end;
    begin
      delete from public.invest_track_consensus_snapshot where ticker = 'ZZTESTE9';
      rep := rep || 'FALHOU consenso: DELETE NAO foi bloqueado' || chr(10);
    exception when others then
      rep := rep || case when sqlerrm like '%imutavel%' then 'OK     ' else 'FALHOU ' end || 'consenso: DELETE bloqueado' || chr(10);
    end;
    begin
      truncate public.invest_track_consensus_snapshot;
      rep := rep || 'FALHOU consenso: TRUNCATE NAO foi bloqueado' || chr(10);
    exception when others then
      rep := rep || case when sqlerrm like '%imutavel%' or sqlstate = '42501' then 'OK     ' else 'FALHOU ' end || 'consenso: TRUNCATE bloqueado' || chr(10);
    end;
  exception when others then
    rep := rep || 'FALHOU consenso: ' || sqlerrm || chr(10);
  end;

  -- 4) Retrato atual (o que o backend gravou neste banco).
  select count(*) into n from public.invest_track_asset_map;
  rep := rep || 'INFO   cadastro: ' || n || ' linhas; ' || coalesce((select string_agg(k || '=' || c, ', ' order by k) from (
            select asset_type || '/' || status as k, count(*) as c from public.invest_track_asset_map group by 1) x), '-')
         || '; ultima coleta ' || coalesce((select max(fetched_at)::text from public.invest_track_asset_map), '-') || chr(10);
  select count(*) into n from public.invest_track_consensus_snapshot where ticker <> 'ZZTESTE9';
  rep := rep || 'INFO   consenso: ' || n || ' retratos; ultimo pregao ' || coalesce((select max(session_key)::text from public.invest_track_consensus_snapshot where ticker <> 'ZZTESTE9'), '-') || chr(10);
  reset role;
  rep := rep || 'INFO   demais tabelas (linhas estimadas / exclusoes desde o reset): ' || coalesce((select string_agg(relname || ' ' || n_live_tup || '/' || n_tup_del, ', ' order by relname)
            from pg_stat_user_tables where schemaname = 'public' and relname not like 'invest_track%'), '-') || chr(10);

  raise exception using message = chr(10) || 'RELATORIO F2A (erro proposital: NADA FOI ALTERADO)' || chr(10) || rep;
end
$f2a$;
