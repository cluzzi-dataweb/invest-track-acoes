-- Historico de decisoes do motor (F1/F1.1). APLICAR SOMENTE COM AUTORIZACAO.
-- Nao altera nenhuma tabela existente. Rollback: 20261208_decision_history_rollback.sql.
-- Procedimento completo: supabase/ROLLOUT-decision-history.md.
--
-- Isolamento: o app usa autenticacao propria; so o backend (service role) acessa
-- esta tabela e sempre filtra por user_id vindo do token verificado. RLS fica
-- LIGADO e SEM policies, e os papeis anon/authenticated nao tem nenhum privilegio:
-- qualquer acesso direto pelo navegador e negado.
-- ATENCAO: a service role IGNORA RLS (bypassrls). O isolamento entre usuarios e
-- garantido pelo backend (user_id sempre do token; ver server/decisionRoutes.js e
-- test/decisionRoutes.test.js). RLS aqui protege contra acesso com a chave anon.

create table if not exists public.invest_track_decision_history (
  user_id           text        not null,
  entry_id          text        not null check (char_length(entry_id) between 1 and 160),
  -- 'change' = mudanca de recomendacao; 'periodic' = avaliacao do pregao.
  kind              text        not null default 'change' check (kind in ('change', 'periodic')),
  -- Evento de mercado que originou o registro (horario do negocio ou pregao): dedup entre aparelhos.
  event_key         text                 check (event_key is null or char_length(event_key) <= 80),
  session_key       date,
  price_basis       text                 check (price_basis is null or price_basis in ('close', 'intraday', 'unavailable')),
  params_id         text                 check (params_id is null or char_length(params_id) <= 40),
  ticker            text        not null check (ticker ~ '^[A-Z0-9]{1,16}$'),
  decided_at        timestamptz not null,
  context           text        not null check (context in ('position', 'watch')),
  engine_version    text        not null check (char_length(engine_version) between 1 and 20),
  rule_id           text        not null check (char_length(rule_id) between 1 and 60),
  decision          text        not null check (decision in ('COMPRAR', 'MANTER', 'AGUARDAR', 'REDUZIR', 'VENDER', 'DADOS INSUFICIENTES')),
  previous_decision text                 check (previous_decision is null or previous_decision in ('COMPRAR', 'MANTER', 'AGUARDAR', 'REDUZIR', 'VENDER', 'DADOS INSUFICIENTES')),
  headline          text        not null check (char_length(headline) <= 500),
  change_reason     text                 check (change_reason is null or char_length(change_reason) <= 500),
  snapshot          jsonb       not null default '{}'::jsonb,
  -- Avaliacao futura (7/30/90/180 dias). Preenchida depois, sem tocar na decisao.
  outcome           jsonb       not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  primary key (user_id, entry_id)
);

create index if not exists invest_track_decision_history_user_time_idx
  on public.invest_track_decision_history (user_id, decided_at desc);
create index if not exists invest_track_decision_history_user_ticker_session_idx
  on public.invest_track_decision_history (user_id, ticker, session_key);

alter table public.invest_track_decision_history enable row level security;
alter table public.invest_track_decision_history force row level security;
revoke all on table public.invest_track_decision_history from anon, authenticated;

-- Decisao registrada e imutavel: so "outcome" pode mudar depois.
create or replace function public.invest_track_decision_history_immutable()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.user_id is distinct from old.user_id
     or new.entry_id is distinct from old.entry_id
     or new.ticker is distinct from old.ticker
     or new.decided_at is distinct from old.decided_at
     or new.engine_version is distinct from old.engine_version
     or new.rule_id is distinct from old.rule_id
     or new.decision is distinct from old.decision
     or new.kind is distinct from old.kind
     or new.event_key is distinct from old.event_key
     or new.session_key is distinct from old.session_key
     or new.price_basis is distinct from old.price_basis
     or new.params_id is distinct from old.params_id
     or new.snapshot is distinct from old.snapshot then
    raise exception 'decisao registrada e imutavel';
  end if;
  return new;
end;
$$;

drop trigger if exists invest_track_decision_history_immutable on public.invest_track_decision_history;
create trigger invest_track_decision_history_immutable
  before update on public.invest_track_decision_history
  for each row execute function public.invest_track_decision_history_immutable();
