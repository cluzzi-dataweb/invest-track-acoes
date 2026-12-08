-- Rollback do historico de decisoes. APLICAR SOMENTE COM AUTORIZACAO.
-- Antes: desligar DECISION_HISTORY_ENABLED na Vercel (o app volta a usar so o historico local).
-- Opcional: exportar os dados antes de remover:
--   copy (select * from public.invest_track_decision_history) to stdout with csv header;
-- Nao toca em nenhuma outra tabela.

drop trigger if exists invest_track_decision_history_immutable on public.invest_track_decision_history;
drop trigger if exists invest_track_decision_history_no_delete on public.invest_track_decision_history;
drop trigger if exists invest_track_decision_history_no_truncate on public.invest_track_decision_history;
drop function if exists public.invest_track_decision_history_immutable();
drop table if exists public.invest_track_decision_history;
