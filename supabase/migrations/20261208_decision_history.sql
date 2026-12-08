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

-- Protecao do historico (vale para todos os papeis, inclusive a service role):
-- - UPDATE: a linha inteira e imutavel, exceto "outcome" (avaliacao futura 7/30/90/180 dias).
-- - DELETE e TRUNCATE: bloqueados. Manutencao autorizada libera so na propria transacao com
--   set local invest_track.allow_history_delete = 'on';
--   (a API do app nao tem como enviar essa liberacao). O rollback (remocao da tabela) nao e afetado.
create or replace function public.invest_track_decision_history_immutable()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if (to_jsonb(new) - 'outcome') is distinct from (to_jsonb(old) - 'outcome') then
      raise exception 'decisao registrada e imutavel: so o campo outcome pode ser atualizado';
    end if;
    return new;
  end if;
  if coalesce(current_setting('invest_track.allow_history_delete', true), '') <> 'on' then
    raise exception 'exclusao do historico de decisoes bloqueada (manutencao autorizada: set local invest_track.allow_history_delete = ''on'')';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists invest_track_decision_history_immutable on public.invest_track_decision_history;
create trigger invest_track_decision_history_immutable
  before update on public.invest_track_decision_history
  for each row execute function public.invest_track_decision_history_immutable();

drop trigger if exists invest_track_decision_history_no_delete on public.invest_track_decision_history;
create trigger invest_track_decision_history_no_delete
  before delete on public.invest_track_decision_history
  for each row execute function public.invest_track_decision_history_immutable();

drop trigger if exists invest_track_decision_history_no_truncate on public.invest_track_decision_history;
create trigger invest_track_decision_history_no_truncate
  before truncate on public.invest_track_decision_history
  for each statement execute function public.invest_track_decision_history_immutable();
