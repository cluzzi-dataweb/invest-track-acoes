# Backlog prioritario (registrado em 2026-12-08)

## Seguranca / sincronizacao (prioridade alta)
2. Sincronizacao segura de **vendas** (exclusoes e edicoes concorrentes).
3. Sincronizacao de **watchlist** (exclusoes hoje voltam pela uniao).
4. Sincronizacao de **alertas** (uniao por id; resolver/apagar nao propaga com seguranca).
5. Sincronizacao de **configuracoes** (hoje a nuvem prevalece no login; sem versao por campo).
6. Modelo geral de exclusoes/conflitos para todas as colecoes (mesmo padrao de
   `portfolioDeletions` + versao por item).

## Motor de decisao
9. Calibracao das regras (R05/R06/R08/R13 e limites) com o historico de decisoes e os
   resultados em 7/30/90/180 dias, depois de meses de coleta.

## Historico na nuvem (Etapa 2)
10. Crescimento: 1.116 bytes por registro medidos em Postgres (tabela + indices). Ver
    estimativa e opcoes de reducao no relatorio da Etapa 2.

## Dados de mercado (F2)
14. F2B: inteligencia fundamentalista (plano em docs/f2b-plano.md). Fundamentos CVM DFP/ITR
    (13 a 30 MB por zip) fora da funcao serverless.
15. Codigos ativos que a companhia informa em outro formato no FCA (ex.: MBRF3 aparece como "ADR",
    CSNA3, BPAC11, CMIN3): ficam fora do cadastro (sem efeito na decisao). Revisar se a F2B precisar do CNPJ.
16. Relacao de troca (ex.: BCFF11 -> BTHF11 0,8; BRFS3 -> MBRF3 0,8521) nao e aplicada a posicao:
    o usuario atualiza manualmente. Avaliar assistente de migracao de posicao com confirmacao.

## Resolvido em 2026-12-09 (versao 20261209-1, aguardando publicacao)
- Busca classifica tipo por evidencia (ETF nao vira FII), dev e Vercel.
- Lista de sugestoes offline sem codigos encerrados (MRFG3, NTCO3, EMBR3, GNDI3, TRPL4, BCFF11, ELET3/6,
  CPLE6, BRFS3, GOLL4, AZUL4, ARZZ3, SOMA3, PETZ3, CRFB3, ODPV3).
- Historico: paginacao sem perda com horarios iguais; inseridos x ja existentes; janela de 120 dias.
- Rotina diaria: contas de teste fora; pendentes primeiro; recuperacao as 22:30; monitoramento.

## Resolvido em 2026-12-08 (versao 20261208-7)
- Historico na nuvem ativo; avaliacao diaria pelo Vercel Cron (21:30 e 23:30 UTC, dias uteis).
- Token de bypass da Vercel revogado apos cada uso.

## Resolvido em 2026-12-08 (versao 20261208-6)
- Segredo de login rotacionado (3 ambientes independentes); token antigo recusado.
- Rotas sem login/sem versao desativadas (410).
- Indicadores do topo sem corte (390-1920 px).
- Dados locais e backups isolados por conta no navegador.

## Limpeza futura
- Linhas `snapshot:legacy:*` (uma por conta por deploy): definir retencao (ex.: manter
  as 5 mais recentes) quando o volume justificar. Nao apagar sem autorizacao.
- `src/` (app TypeScript antigo, nao publicado) ainda referencia `/api/cloud/data`.
