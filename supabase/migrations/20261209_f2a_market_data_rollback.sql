-- Rollback da F2A (dados de mercado). APLICAR SOMENTE COM AUTORIZACAO.
-- Antes: remover MARKET_DATA_ENABLED na Vercel (o app segue funcionando sem estas tabelas).
-- Opcional: exportar antes de remover:
--   copy (select * from public.invest_track_consensus_snapshot) to stdout with csv header;
-- Nao toca em nenhuma outra tabela (historico de decisoes, usuarios, dados da carteira,
-- tabelas de outros aplicativos do projeto).

drop trigger if exists invest_track_consensus_snapshot_guard on public.invest_track_consensus_snapshot;
drop trigger if exists invest_track_consensus_snapshot_no_truncate on public.invest_track_consensus_snapshot;
drop function if exists public.invest_track_consensus_snapshot_guard();
drop table if exists public.invest_track_consensus_snapshot;
drop trigger if exists invest_track_asset_map_guard on public.invest_track_asset_map;
drop trigger if exists invest_track_asset_map_no_truncate on public.invest_track_asset_map;
drop function if exists public.invest_track_asset_map_guard();
drop table if exists public.invest_track_asset_map;
