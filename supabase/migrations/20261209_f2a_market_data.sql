-- F2A: dados de mercado compartilhados (nao sao dados de usuario). APLICAR SOMENTE COM AUTORIZACAO.
-- Cria duas tabelas novas e duas funcoes; nao altera nenhuma tabela existente.
-- Rollback: 20261209_f2a_market_data_rollback.sql. Codigo: server/marketDataStore.js.
-- Ativacao no app: MARKET_DATA_ENABLED=1 (sem a variavel nada e lido nem gravado).
--
-- Acesso: so o backend (service role). RLS ligado e forcado, sem policies; anon e
-- authenticated sem nenhum privilegio.
--
-- Datas (nunca misturadas):
--   reference_date = data de referencia do documento na CVM (ou do evento societario);
--   published_at   = entrega do documento a CVM, quando o arquivo informa;
--   fetched_at     = momento da coleta pelo app.

-- 1) Cadastro de ativos: ticker -> emissor/tipo/situacao (CVM FCA + cadastro de companhias +
--    informe mensal de FII + eventos curados com fonte). Atualizado semanalmente por upsert.
create table if not exists public.invest_track_asset_map (
  ticker         text        primary key check (ticker ~ '^[A-Z][A-Z0-9]{3}[0-9]{1,2}$'),
  asset_type     text        not null check (asset_type in ('acao', 'unit', 'bdr', 'fii', 'etf', 'desconhecido')),
  cnpj           text                 check (cnpj is null or cnpj ~ '^[0-9]{14}$'),
  issuer_name    text                 check (issuer_name is null or char_length(issuer_name) <= 200),
  -- ativo | encerrado (negociacao/registro encerrado) | sem-registro-atual (codigo sumiu do
  -- documento atual com evidencia) | ambiguo (mais de um CNPJ: fica sem CNPJ).
  status         text        not null check (status in ('ativo', 'encerrado', 'sem-registro-atual', 'ambiguo')),
  successors     text[]      not null default '{}' check (cardinality(successors) <= 5),
  note           text                 check (note is null or char_length(note) <= 500),
  source         text        not null check (source in ('cvm-fca', 'cvm-fii-mensal', 'curadoria')),
  reference_date date,
  published_at   date,
  fetched_at     timestamptz not null,
  updated_at     timestamptz not null default now(),
  check (status <> 'ambiguo' or cnpj is null)
);
create index if not exists invest_track_asset_map_cnpj_idx on public.invest_track_asset_map (cnpj);
-- Versao do documento na CVM (reapresentacao). Com a mesma data de referencia, versao menor
-- nunca sobrescreve a maior. "add column if not exists": este arquivo tambem atualiza uma
-- aplicacao anterior dele mesmo, sem perder dados.
alter table public.invest_track_asset_map add column if not exists source_version integer
  check (source_version is null or source_version > 0);

-- 2) Retrato diario do consenso dos analistas (um por ticker e pregao), coletado pela rotina
--    diaria. E a foto do consenso no dia da coleta, NAO uma recomendacao publicada naquele dia
--    (a fonte nao informa a data de publicacao). Base para a revisao do preco-alvo no tempo.
create table if not exists public.invest_track_consensus_snapshot (
  ticker         text        not null check (ticker ~ '^[A-Z0-9]{1,16}$'),
  session_key    date        not null,
  target_mean    numeric     not null check (target_mean > 0),
  target_low     numeric              check (target_low is null or target_low > 0),
  target_high    numeric              check (target_high is null or target_high > 0),
  analysts       integer     not null check (analysts between 1 and 200),
  recommendation text                 check (recommendation is null or char_length(recommendation) <= 30),
  distribution   jsonb       not null default '{}'::jsonb,
  source         text        not null check (source in ('yahoo')),
  fetched_at     timestamptz not null,
  created_at     timestamptz not null default now(),
  primary key (ticker, session_key)
);

alter table public.invest_track_asset_map enable row level security;
alter table public.invest_track_asset_map force row level security;
revoke all on table public.invest_track_asset_map from anon, authenticated;
alter table public.invest_track_consensus_snapshot enable row level security;
alter table public.invest_track_consensus_snapshot force row level security;
revoke all on table public.invest_track_consensus_snapshot from anon, authenticated;

-- Cadastro: atualizacao com data de referencia mais antiga e ignorada (arquivo velho nunca
-- sobrescreve o novo). DELETE e TRUNCATE bloqueados; manutencao autorizada libera so na
-- propria transacao: set local invest_track.allow_market_delete = 'on';
create or replace function public.invest_track_asset_map_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    -- Arquivo mais antigo (data menor) ou reapresentacao anterior (mesma data, versao menor): ignorado.
    if old.reference_date is not null and (
         new.reference_date is null
         or new.reference_date < old.reference_date
         or (new.reference_date = old.reference_date and coalesce(new.source_version, 0) < coalesce(old.source_version, 0))
       ) then
      return null;
    end if;
    new.updated_at := now();
    return new;
  end if;
  if coalesce(current_setting('invest_track.allow_market_delete', true), '') <> 'on' then
    raise exception 'exclusao do cadastro de ativos bloqueada (manutencao autorizada: set local invest_track.allow_market_delete = ''on'')';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists invest_track_asset_map_guard on public.invest_track_asset_map;
create trigger invest_track_asset_map_guard
  before update or delete on public.invest_track_asset_map
  for each row execute function public.invest_track_asset_map_guard();

drop trigger if exists invest_track_asset_map_no_truncate on public.invest_track_asset_map;
create trigger invest_track_asset_map_no_truncate
  before truncate on public.invest_track_asset_map
  for each statement execute function public.invest_track_asset_map_guard();

-- Consenso: UPDATE, DELETE e TRUNCATE bloqueados para todos os papeis (mesma liberacao).
create or replace function public.invest_track_consensus_snapshot_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if coalesce(current_setting('invest_track.allow_market_delete', true), '') <> 'on' then
    raise exception 'retrato de consenso e imutavel (manutencao autorizada: set local invest_track.allow_market_delete = ''on'')';
  end if;
  if tg_op = 'TRUNCATE' then
    return null;
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists invest_track_consensus_snapshot_guard on public.invest_track_consensus_snapshot;
create trigger invest_track_consensus_snapshot_guard
  before update or delete on public.invest_track_consensus_snapshot
  for each row execute function public.invest_track_consensus_snapshot_guard();

drop trigger if exists invest_track_consensus_snapshot_no_truncate on public.invest_track_consensus_snapshot;
create trigger invest_track_consensus_snapshot_no_truncate
  before truncate on public.invest_track_consensus_snapshot
  for each statement execute function public.invest_track_consensus_snapshot_guard();
