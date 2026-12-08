# F2A: cadastro de ativos (CVM) + retrato diário do consenso

**Situação:** código pronto e testado localmente. Migration **não aplicada** em produção. Nada lê nem grava as tabelas novas sem `MARKET_DATA_ENABLED=1`.

## O que entra

| Peça | Arquivo | Faz |
|---|---|---|
| Migration | `migrations/20261209_f2a_market_data.sql` | Cria `invest_track_asset_map` e `invest_track_consensus_snapshot`, com RLS forçado e sem acesso anon/authenticated. Não altera nenhuma tabela existente. |
| Rollback | `migrations/20261209_f2a_market_data_rollback.sql` | Remove só esses objetos. |
| Pré-checagem | `f2a-precheck.sql` | Somente leitura, um resultado só. Esperado: nenhuma linha `1-CONFLITO`. |
| Verificação | `f2a-verify.sql` | Somente leitura, um resultado só (estrutura, permissões efetivas de anon/authenticated/service_role, situação das tabelas). Esperado: `ok = true` em toda linha que tem `ok`. |
| Cadastro CVM | `server/cvmAssetMap.js`, `server/tickerEvents.js` | Ticker → CNPJ, tipo e situação. Fontes: FCA de 5 anos, cadastro de companhias, informe mensal de FII e eventos curados com fonte. |
| Uso no app | `server/assetCatalog.js`, `lib/engine.js` (R18) | Busca com tipo correto (ETF ≠ FII). Código encerrado ou sem registro nunca recebe recomendação. A posição nunca é alterada sozinha. |
| Gravação | `server/marketDataStore.js` | Cadastro: semanal, `/api/cron/asset-map`. Consenso: cada execução da rotina diária, com os dados já baixados. |

## Regras de evidência do cadastro

- **`sem-registro-atual`**: o código sumiu do FCA e a mesma companhia (mesmo CNPJ) informa outros códigos. Exemplos: TRPL4 → ISAE4, EMBR3 → EMBJ3.
- **`encerrado`**:
  - companhia na Categoria B da CVM, que não pode ter ações em bolsa (ENBR3, BRML3, IGTA3); ou
  - o cadastro da CVM foi cancelado (NTCO3: incorporação em 01/07/2025); ou
  - o FCA informa o fim da negociação (CPLE6 → CPLE3); ou
  - há evento curado com fonte (MRFG3 → MBRF3, BCFF11 → BTHF11).
- **Fim da negociação antigo sem fim de listagem** é dado inconsistente e é ignorado, com nota (ex.: RAIZ4).
- **FII**: só fica `sem-registro-atual` após 12 meses sem informe mensal. Entrega atrasada só gera uma nota.
- **`ambiguo`**: mais de um CNPJ para o mesmo código. Fica sem CNPJ e não decide nada.
- **Fora do cadastro, cadastro com mais de 21 dias ou indisponível**: nenhuma decisão muda, porque ausência não é evidência.

### Proteções do cadastro

- Arquivo incompleto não grava. Mínimos: 500 companhias, 300 ações e 300 FIIs ativos.
- Um cadastro que encolheria mais de 20% não grava.
- Uma linha com data de referência mais antiga que a gravada é ignorada pelo trigger.
- O batch nunca apaga linhas. DELETE e TRUNCATE só são liberados na própria transação, com `set local invest_track.allow_market_delete = 'on'`.

## Ativação (somente com autorização)

1. SQL Editor: rodar `f2a-precheck.sql` e confirmar que não há linha `1-CONFLITO` (`2-aviso` = F2A já aplicada antes; reexecutar atualiza). Guardar as linhas `3-situacao`.
2. Rodar `migrations/20261209_f2a_market_data.sql`.
3. Rodar `f2a-verify.sql` e confirmar `ok = true` em toda linha com `ok`. As linhas `3-situacao` devem ser iguais às da pré-checagem (fora as duas tabelas novas).
4. Na Vercel, criar `MARKET_DATA_ENABLED=1` (Production) e publicar.
5. `vercel crons run /api/cron/asset-map`. Esperado: `lastStatus: ok`, cerca de 1.260 linhas, cerca de 1.050 ativos, 10 ambíguos e 200 inativos (medido com os arquivos reais da CVM em 08/12/2026).

## Checagem do Bankroll Intelligence

O código do B3 Monitor só referencia tabelas `invest_track_*`. As linhas `3-situacao` de `f2a-verify.sql` listam as demais tabelas com linhas estimadas e exclusões, só para comparar antes e depois.
