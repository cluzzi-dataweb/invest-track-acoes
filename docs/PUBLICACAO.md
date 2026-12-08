# Publicacao (F1 + F1.1 + Etapa 1, versao 20261208-6) — procedimento e rollback

Nada aqui deve ser executado sem autorizacao especifica.

## Estado em 2026-12-08 (versao 20261208-6)

- Segredos de login: tres valores aleatorios independentes (48 bytes de `crypto.randomBytes`,
  gerados direto no `vercel env add`, nunca exibidos): Production e Preview como
  "sensitive", Development separado. `/api/health` mostra `authSecretStrong` sem o valor.
- Prova da rotacao: token de conta de teste assinado com o segredo antigo -> 401
  (`/api/auth/me` e `/api/legacy-cloud/data`) no deploy novo.
- Rotas antigas `/api/storage/*` e `/api/cloud/data` -> 410 (sem uso pelo app atual).
- Producao sem banco: contas e dados -> 503 (nunca "salvo" em memoria). Health:
  `cloudDurable`, `cloudRequired`.
- Copias antes de cada versao: (1) no aparelho, por conta (local + nuvem), com botao
  "Restaurar copia automatica"; (2) no servidor, linha `snapshot:legacy:<id>:<commit>` na
  tabela da nuvem antes da 1a gravacao de cada conta em cada deploy (nao exposta por rota;
  recuperacao manual pelo painel do Supabase).

## Checklist de publicacao

1. `npm test`; Preview (push da branch) com `/api/health`, conta de teste em 2 aparelhos,
   gravacao simultanea, versao antiga (428), rotas antigas (410), token antigo (401).
2. Merge na `main` = producao (projeto ligado ao GitHub).
3. Depois: health (`cloud: supabase`, `cloudReachable`, `authSecretStrong`), versao do
   app/motor, conta de teste no banco real (gravacao, leitura, concorrencia 201/409).
4. Abas abertas antes do deploy: recarregar. Apos rotacao de segredo: entrar de novo.

## Rollback do codigo — o que de fato acontece

A versao de producao atual (2026-10-22) NAO conhece `trailingMeta`, `trailingAudit`,
`portfolioDeletions`, nem as configuracoes do motor. Ela grava a nuvem montando uma
lista fixa de campos. Portanto, depois de um rollback, a primeira sincronizacao feita
pela versao antiga APAGA esses campos na nuvem. "Ignorar campos desconhecidos" nao os
preserva.

O que sobrevive mesmo assim:
- No aparelho: as chaves novas do localStorage (validacao do trailing, auditoria,
  exclusoes, historico de decisoes) nao sao tocadas pela versao antiga.
- No backup exportado antes do deploy/rollback.
- Ao voltar para a versao nova, o aparelho reenvia o que tem localmente (merge).

Riscos reais de voltar para a versao antiga:
- Volta o bug das maximas do trailing (VALE3/WEGE3): alertas de trailing com maxima
  nao validada.
- Posicoes excluidas podem reaparecer; gravacao sem controle de versao entre aparelhos.

Recomendacao: preferir correcao para frente (novo deploy) a rollback. Se o rollback for
inevitavel: exportar backup em cada aparelho ANTES, promover o deploy anterior na
Vercel (Deployments -> invest-track-acoes-raa1hmi35 -> Promote), e evitar editar a
carteira em mais de um aparelho ate voltar para a versao nova.
