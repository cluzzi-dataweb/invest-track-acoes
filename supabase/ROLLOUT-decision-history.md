# Historico de decisoes na nuvem — ativacao e rollback

Status: **desligado em producao**. Nada deste roteiro deve ser executado sem autorizacao explicita.

Sem a flag, o app funciona igual: o historico fica no aparelho (por conta) e a rota
`/api/decisions` responde 503 `{enabled:false}` sem tocar no banco.

## Estado em 2026-12-08 (versao 20261208-7)

- Pre-requisitos cumpridos: segredo proprio e forte em producao (`authSecretStrong: true`),
  Supabase acessivel, backups automaticos por conta (aparelho) e por deploy (servidor).
- Migration validada em Postgres real (PGlite): aplica e reaplica, deduplica, decisao
  imutavel, anon/authenticated sem acesso, RLS sem policy, rollback.
- Avaliacao diaria pronta (Vercel Cron 18:30 e 20:30 de Brasilia, dias uteis); fica
  "desligado" ate a flag. Status em `/api/health` -> `dailyEval` (inclui `historyRows` e
  `historyEstimatedMb`).
- Falta: aplicar a migration em producao. Sem acesso SQL pelo agente (a chave fica so na
  Vercel). Caminho: SQL Editor do Supabase -> colar `supabase/migrations/20261208_decision_history.sql`
  -> Run. Antes, ver o espaco: `select pg_size_pretty(pg_database_size(current_database()));`
  (plano gratis: 500 MB). Depois: flag `DECISION_HISTORY_ENABLED=1` em Production + redeploy.

## 0. Pre-requisitos (verificar antes de tudo)

1. `AUTH_TOKEN_SECRET` definido na Vercel com 16+ caracteres e diferente do padrao de dev.
   - Conferir: `GET /api/health` deve mostrar `"authSecretConfigured": true`.
   - Se estiver `false`, os tokens de login hoje sao forjaveis (segredo padrao no codigo).
     Corrigir isso e prioridade independente do historico. **Atencao:** trocar o segredo
     invalida as sessoes atuais — todos precisam entrar de novo (dados nao se perdem).
2. `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` ja configurados (os mesmos do sync atual).
3. Backup: exportar a carteira pelo botao "Exportar backup" em cada aparelho.

## 1. Migration (ambiente de teste primeiro)

1. Abrir o SQL Editor do projeto Supabase de TESTE.
2. Rodar `supabase/migrations/20261208_decision_history.sql` (idempotente: `if not exists`).
3. Conferir:
   ```sql
   select relrowsecurity from pg_class where relname = 'invest_track_decision_history'; -- true
   select grantee, privilege_type from information_schema.role_table_grants
    where table_name = 'invest_track_decision_history';                                  -- sem anon/authenticated
   select count(*) from pg_policies where tablename = 'invest_track_decision_history';  -- 0
   ```
   RLS ligado e nenhuma policy = o navegador (chave anon) nao le nem grava. So o backend,
   com a service role, acessa — e o backend sempre filtra pelo `user_id` do token.
4. Testar a imutabilidade: um `update ... set decision='VENDER'` deve falhar pelo trigger.

## 2. Ativacao em teste

1. Definir `DECISION_HISTORY_ENABLED=1` no ambiente de teste (Preview da Vercel ou `.env` local).
2. `GET /api/health` -> `decisionHistory: true`.
3. Entrar com duas contas diferentes em dois navegadores; abrir a carteira.
   - Cada conta ve so o proprio historico (`GET /api/decisions`).
   - Recarregar: nenhum registro duplicado (mesmo `entry_id`).
   - Desligar a rede, esperar um ciclo, religar: os pendentes sobem sozinhos (evento `online`).

## 3. Producao (somente com autorizacao especifica)

Repetir 1 e 2 no projeto de producao. Acompanhar nas primeiras sessoes:
- Logs da Vercel: respostas 503 em `/api/decisions` (indisponibilidade do banco; o app guarda e reenvia).
- Crescimento: ~6 mil linhas/ano para 17 ativos (~10 MB/ano com indices). Plano gratuito: 500 MB.

## 4. Rollback

Em ordem, parando no primeiro passo que resolver:
1. **Desligar a flag** (`DECISION_HISTORY_ENABLED` removido ou `0`) e redeploy. Efeito imediato:
   rota volta a 503, app usa so o historico local, nada e apagado. Registros pendentes
   continuam guardados no aparelho.
2. Exportar, se quiser guardar: `copy (select * from public.invest_track_decision_history) to stdout with csv header;`
3. Remover a tabela: `supabase/migrations/20261208_decision_history_rollback.sql`.
   Nao toca em `invest_track_*` de carteira/sync.

Rollback do codigo do app e independente e NAO e neutro: a versao anterior apaga da
nuvem campos que nao conhece. Ver docs/PUBLICACAO.md.
