# F2 — Diagnóstico de fontes de dados gratuitas (B3 Monitor)

Testado em 08/12/2026 com requisições reais (curl/node, User-Agent genérico, sem token, sem cadastro).
Tickers usados: PETR4, ITUB4, WEGE3 (ações) e HGLG11, KNRI11, MXRF11 (FIIs).
"Verificado" = a chamada voltou com dados. "Não verificado" = não testei, com o motivo indicado.

## 0. O que o app usa hoje (lido no código)

- `server/index.js` / `api/index.js`: chart v8 `query1.finance.yahoo.com/v8/finance/chart/{T}.SA?range&interval&events=split`.
  O `clampRange` aceita só `1mo,3mo,6mo,1y,2y,5y` e o `clampInterval` só `1d,1wk,1mo`. Hoje **não pede `div`**.
- `server/analystSource.js`: `yahoo-finance2` `quoteSummary` com os módulos `financialData` e `recommendationTrend` (a biblioteca trata crumb e cookie sozinha).
- `yahooFinance.quote` (cotações) e `yahooFinance.search`. O fallback brapi fica no front (`useBrapiFallback`).

## 1. Resultado das sondagens (resumo bruto)

| Endpoint | Resultado real |
|---|---|
| Yahoo chart v8 `range=10y&interval=1d&events=div,split` | 200, 2491 pregões (2016-12-08..2026-12-08), 275 KB. PETR4: 35 dividendos e 0 splits em 10a. `adjclose` presente. |
| Yahoo chart v8 `range=max&interval=1d` | Rebaixa para **granularidade 1mo** (324 pontos). |
| Yahoo chart v8 `period1=2000-01-01&period2=hoje&interval=1d` | 200, **6761 pregões diários desde 2000-01-03** (PETR4), 726 KB. Esta é a forma de pegar o histórico diário completo. |
| Yahoo chart, dividendos de FII | HGLG11: eventos por ano `{2017:2, 2022:9, 2023..2026:12}`. **Faltam dados de 2018 a 2021**: o histórico de rendimentos de FII no Yahoo só é confiável a partir de ~2022. |
| Yahoo quoteSummary v10 **sem crumb** | **401 "Invalid Crumb"**. Precisa de cookie + crumb (`/v1/test/getcrumb`). Funciona com crumb (o yahoo-finance2 faz isso). |
| Yahoo quoteSummary (com crumb), ações | 200. Retornam: P/L, P/VP, EV/EBITDA (nulo para ITUB4), ROE, ROA, receita, LL, dívida total, caixa, EBITDA TTM, FCF, OCF, crescimento, DRE anual (4 anos) e trimestral (4 tri), earningsHistory (4 tri, EPS real x estimado), recommendationTrend (4 meses), preço-alvo e nº de analistas (12 a 16). |
| Yahoo `balanceSheetHistory` / `cashflowStatementHistory` | **Esvaziados**: só vêm `endDate`/`netIncome`. Inúteis. |
| Yahoo `upgradeDowngradeHistory` | **0 registros** em PETR4, ITUB4 e WEGE3 (AAPL tem 971). Não há histórico de revisões de analistas para a B3. |
| Yahoo quoteSummary, FIIs | Desatualizado e incoerente: `lastFiscalYearEnd` 2023, DRE de 2014/2016, nada para MXRF11. O P/VP de HGLG11 (0,89, BVPS 158,24) diverge do VPC da CVM (165,02 em out/26). |
| Yahoo `fundamentals-timeseries` (sem crumb: 200) | annual NetIncome, TotalDebt, FCF, OCF, InvestedCapital, StockholdersEquity e CashDividendsPaid: 4 anos (2022..2025). NetDebt veio para PETR4 e **vazio para WEGE3**. `annualTotalRevenue` e `annualEBITDA` voltaram **vazios** (os nomes de tipo podem estar errados: não verificado a fundo). |
| Yahoo search news (`PETR4.SA`) | 0 notícias. |
| brapi sem token | Só os tickers de teste (PETR4, MGLU3, VALE3, ITUB4) funcionam, inclusive com módulos fundamentalistas. HGLG11, `/v2/prime-rate` e `/v2/inflation` dão **401 MISSING_TOKEN**. |
| brapi plano grátis (página /pricing) | 1.000 req/mês, 1 ativo/req, atualização a cada 30 min, **histórico de até 3 meses**, só 1d. Dividendos, fundamentos e FIIs detalhados aparecem só nos planos pagos. A página tem uma contradição: o FAQ fala em "100 requisições Pro". |
| BCB SGS 432 / 11 / 433 / 12 | 200, sem token. Janela máxima de **10 anos** por consulta em séries diárias (HTTP 406 acima disso). |
| BCB Olinda Focus (Anuais IPCA, Selic por reunião) | 200, sem token. Último boletim: 2026-12-04. |
| IBGE SIDRA t/1737 (IPCA) | 200, sem token. Último mês: out/2026. |
| CVM dados abertos (DFP, ITR, FCA, IPE, FII mensal/trimestral/anual/DFIN, cadastro) | 200, sem token, ZIP com CSV `;` em latin1. Arquivos regenerados diariamente (timestamps de 05 e 06/12/2026). |
| B3 `sistemaswebb3-listados` (JSON base64, **não oficial**) | 200. PETR: 26 proventos (dez/25..dez/26). HGLG: 17. **Cobre só ~12 meses.** |
| B3 COTAHIST anual / mensal / diário | 200. A2025 = 89 MB, A2026 = 112 MB, M112026 = 8,6 MB, D04122026 = 400 KB (ZIP). |

## 2. Ações

| Item | Fonte(s) | Disp. real | Cobertura | Atualidade | Confiab. | Limitações | Custo | Automação |
|---|---|---|---|---|---|---|---|---|
| P/L | Yahoo `summaryDetail.trailingPE`; ou calcular: preço ÷ LPA (CVM DFP/ITR) | Sim (verificado) | 3/3 | TTM, preço ~15 min | Não oficial (Yahoo) | Base de LPA opaca | Grátis | Fácil (já tem quoteSummary) |
| P/VP | Yahoo `priceToBook`; ou preço ÷ (PL CVM BPP ÷ ações em `composicao_capital`) | Sim | 3/3 | Último tri | Yahoo não oficial / CVM oficial | Diferenças de ações em tesouraria | Grátis | Fácil (Yahoo) / média (CVM) |
| EV/EBITDA | Yahoo `enterpriseToEbitda` | Parcial | PETR4, WEGE3; **nulo em ITUB4** (banco) | TTM | Não oficial | Não se aplica a bancos. EBITDA não vem pronto na CVM (é preciso somar EBIT + D&A da DFC) | Grátis | Fácil / difícil (CVM) |
| ROE | Yahoo `financialData.returnOnEquity`; ou LL ÷ PL (CVM) | Sim | 3/3 | TTM | Yahoo / CVM | — | Grátis | Fácil |
| ROIC | Calcular: EBIT (CVM DRE 3.05) × (1−t) ÷ InvestedCapital (Yahoo timeseries) ou dívida+PL (CVM) | Parcial (insumos verificados, cálculo não) | Não financeiras | Anual/tri | Derivado | Nenhuma fonte grátis traz ROIC pronto. Não faz sentido para bancos | Grátis | Média |
| Receita e lucro | Yahoo `incomeStatementHistory(Quarterly)` (4a + 4tri); **CVM DFP/ITR DRE** (2010+ / 2011+) | Sim | 3/3 (WEGE 2025: receita 40.804.110 mil, igual no Yahoo e na CVM) | ITR entregue de 21 a 41 dias após o fim do trimestre (3T26: WEGE 21/10, ITUB 03/11, PETR 10/11) | CVM oficial | Banco tem plano de contas diferente (3.01 = intermediação financeira) | Grátis | Yahoo fácil. CVM: zip grande, filtrar por CNPJ, `ORDEM_EXERC=ÚLTIMO`, `ESCALA_MOEDA` |
| Crescimento | Yahoo `revenueGrowth` / `earningsGrowth`; ou séries CVM | Sim | 3/3 | Tri | Yahoo / CVM | Yahoo dá só o YoY trimestral | Grátis | Fácil |
| Dívida líquida/EBITDA | Yahoo `totalDebt`, `totalCash`, `ebitda` (TTM); timeseries `NetDebt`; CVM BPA/BPP | Parcial | NetDebt **vazio em WEGE3**; não se aplica a ITUB4 | TTM/anual | Misto | É preciso definir uma fórmula própria e consistente | Grátis | Média |
| Fluxo de caixa | Yahoo `financialData` (FCF, OCF TTM); timeseries FCF/OCF (4a); CVM DFC_MI/MD | Sim | 3/3 (FCF nulo em ITUB4) | TTM/anual | Misto | `cashflowStatementHistory` do Yahoo está vazio | Grátis | Fácil (TTM) / média (CVM) |
| Dividendos (histórico) | Yahoo chart `events=div` (desde 2000 com period1); B3 JSON (12 meses, data-com, tipo JCP/DIV); brapi (179 itens de PETR4, mas **só ticker de teste sem token**) | Sim (Yahoo) | 3/3 | Diário | Yahoo não oficial; B3 JSON não oficial | Yahoo não distingue JCP de dividendo nem traz data de pagamento | Grátis | Fácil |
| Histórico de resultados | Yahoo `earningsHistory` (4 tri, EPS real x consenso); CVM ITR/DFP (série longa) | Sim | 3/3 | Tri | Misto | Yahoo só tem 4 trimestres | Grátis | Fácil / média |
| Setor | CVM FCA `Setor_Atividade` (ex.: WEG = "Emp. Adm. Part. - Máqs., Equip., Veíc. e Peças"); Yahoo `assetProfile.sector/industry` (inglês) | Sim | 3/3 | Anual | Oficial / não oficial | Taxonomia CVM grosseira (WEG aparece como holding) | Grátis | Fácil |

## 3. FIIs

Fonte principal: **CVM Informe Mensal (`inf_mensal_fii_AAAA.zip`, ~1,4 MB)** e **Informe Trimestral (~2,2 MB)**.
O ticker não aparece nos arquivos. O mapeamento sai do `Codigo_ISIN` em `inf_mensal_fii_geral` (prefixo `BRHGLG`, `BRKNRI`, `BRMXRF`) para o `CNPJ_Fundo_Classe`.
Em 2026 há 1448 CNPJs, e 11165 de 13157 linhas têm ISIN.

| Item | Fonte(s) | Disp. real | Cobertura | Atualidade | Confiab. | Limitações | Custo | Automação |
|---|---|---|---|---|---|---|---|---|
| P/VP | Preço (Yahoo) ÷ `Valor_Patrimonial_Cotas` (CVM mensal). HGLG 165,02, KNRI 163,18, MXRF 9,16 em out/26 | Sim | 3/3 | Mensal, defasagem ~45 dias (ref. out/26 entregue em 13 a 17/11) | Oficial | Não use o P/VP do Yahoo para FII: está desatualizado e diverge | Grátis | Fácil (zip pequeno) |
| Dividend yield | CVM `Percentual_Dividend_Yield_Mes` (HGLG 0,694%/mês); ou rendimentos 12m (Yahoo/B3) ÷ preço | Sim | 3/3 | Mensal | Oficial | O DY da CVM é sobre o VP, não sobre o preço de mercado (a confirmar no manual) | Grátis | Fácil |
| Histórico de rendimentos | Yahoo `events=div` (**incompleto antes de 2022**); B3 JSON (12 meses, com "relatedTo" mês e data-com); CVM trimestral `Rendimentos_Declarados`; mensal `Rendimentos_Distribuir` | Parcial | 3/3 recentes | Mensal | Misto | Não há série longa limpa por cota grátis. A CVM traz valores totais (dividir por cotas) | Grátis | Média |
| Tipo/segmento | CVM `Segmento_Atuacao`, `Tipo_Gestao`, `Mandato` | Parcial | 3/3 | Mensal | Oficial, **autodeclarado** | HGLG = "Multicategoria" e **MXRF (papel) = "Logística"**: não é confiável. `Mandato` veio vazio. Melhor derivar da composição (imóveis x CRI) | Grátis | Fácil |
| Vacância | CVM trimestral `inf_trimestral_fii_imovel` `Percentual_Vacancia`/`Inadimplencia` por imóvel | Sim (tijolo) | HGLG 36 imóveis, KNRI 17; MXRF com campos vazios | Trimestral (ref. 30/09/26) | Oficial | Só vacância física declarada. Vazio para FII de papel. É preciso ponderar por `Percentual_Receitas_FII` | Grátis | Média |
| Patrimônio líquido | CVM mensal `Patrimonio_Liquido`, `Cotas_Emitidas`, `Valor_Ativo`, cotistas | Sim | 3/3 | Mensal | Oficial | — | Grátis | Fácil |
| Concentração | Trimestral: `imovel` (% receita por imóvel), `imovel_renda_acabado_inquilino` (setor do inquilino e %, **sem nome**), `ativo` (CRI/CRA/FII/ações com emissor e valor) | Sim | HGLG 258 linhas de inquilino, KNRI 67, MXRF 0 inquilinos e 98 CRI/CRA | Trimestral | Oficial | Inquilino sem nome. CRI sem rating/indexador estruturado | Grátis | Média |
| Alavancagem | Mensal `Total_Passivo`, `Obrigacoes_Securitizacao_Recebiveis`, `Obrigacoes_Aquisicao_Imoveis` ÷ `Valor_Ativo` ou PL (HGLG: passivo 1,60 bi, securitização 1,16 bi) | Sim | 3/3 | Mensal | Oficial | — | Grátis | Fácil |
| Sustentabilidade da distribuição | Trimestral `Resultado_Trimestral_Liquido_Financeiro`, `Rendimentos_Declarados`, `Percentual_Resultado_Financeiro_Liquido_Declarado` (HGLG 94%, KNRI 96,5%, MXRF 100%), `Parcela_Rendimento_Retido`, `Resultado_Financeiro_Liquido_Acumulado` | Sim | 3/3 | Trimestral | Oficial | Regime financeiro x contábil | Grátis | Média |
| Fatos relevantes de FII | CVM `dados/FII/DOC` só tem DFIN, INF_ANUAL, INF_MENSAL e INF_TRIMESTRAL: **não há IPE de FII** | Não (via CVM aberta) | — | — | — | O Fundos.NET da B3 não foi testado (não verificado) | — | — |

## 4. Mercado

| Item | Fonte(s) | Disp. real | Cobertura | Atualidade | Confiab. | Limitações | Custo | Automação |
|---|---|---|---|---|---|---|---|---|
| Preço/volume/tendência/volatilidade | Yahoo chart v8 | Sim | Todos | ~15 min de atraso | Não oficial | `range=max` vira mensal: para diário longo use `period1/period2` (6761 pregões desde 2000). O app limita a 5y | Grátis | Fácil (já existe) |
| Splits/grupamentos | Yahoo `events=split` (PETR4: 2 desde 2000; HGLG11: 1) | Sim | Todos | Diário | Não oficial | O app já usa | Grátis | Fácil |
| Histórico oficial de preços | B3 COTAHIST (posicional, 245 bytes/linha) | Sim | Todos | D+1 | Oficial | Anual 89 a 112 MB (zip). Diário 400 KB. Sem ajuste por proventos | Grátis | Média (parser fixed-width) |
| Revisões de preço-alvo ao longo do tempo | Yahoo `financialData.target*` (só valor atual) + `recommendationTrend` (4 meses de distribuição) | **Não** (histórico) | `upgradeDowngradeHistory` vazio na B3 | — | Não oficial | A única saída é **gravar snapshots diários próprios** | Grátis | Fácil (snapshot) |
| Selic meta / diária / CDI | BCB SGS 432 / 11 / 12 | Sim | — | Diário | Oficial | Séries diárias limitadas a 10 anos por chamada | Grátis | Fácil |
| IPCA | BCB SGS 433; IBGE SIDRA t/1737 v/63,2266 | Sim | — | Mensal (último: out/26) | Oficial | — | Grátis | Fácil |
| Expectativas (Focus) | BCB Olinda `ExpectativasMercadoAnuais`, `ExpectativasMercadoSelic` (OData) | Sim | IPCA, Selic, PIB, câmbio | Semanal (boletim de 04/12/26) | Oficial | Filtros OData obrigatórios para não baixar tudo | Grátis | Fácil |
| Indicadores setoriais | Agregar entre os pares (CVM FCA setor + Yahoo múltiplos) | Parcial | — | — | Derivado | Não há fonte grátis pronta | Grátis | Média |
| Fatos relevantes / comunicados (ações) | CVM IPE `ipe_cia_aberta_AAAA.zip` (~2 MB, 42.885 linhas em 2026, 2387 "Fato Relevante") com `Assunto`, `Data_Entrega`, `Link_Download` (PDF no RAD) | Sim | PETR4: 25 FRs em 2026, último em 23/11 | Arquivo diário (dados até 05/12) | Oficial | Só metadado e link: o conteúdo é PDF. D+1 | Grátis | Fácil |
| Notícias | Yahoo search `newsCount` | Não | PETR4: 0 | — | — | — | — | — |

## 5. brapi.dev (plano grátis)

- Sem token, só PETR4, MGLU3, VALE3 e ITUB4. Qualquer outro ticker dá 401. Com token grátis (exige cadastro, não feito): 1.000 req/mês, 1 ativo/req, 3 meses de histórico, atualização a cada 30 min.
- Pela página de preços, fundamentos, dividendos e FII detalhado ficam nos planos pagos. Não verifiquei com token.
- Conclusão: com carteira e watchlist a 1 req/ativo, 1.000/mês acabam rápido. Serve só como fallback de cotação, que é o uso atual.

## 6. Não recomendados

Fundamentus, Status Invest, Funds Explorer, Investidor10 e similares: só por scraping de HTML.
Os termos de uso proíbem ou não autorizam, o HTML muda sem aviso, há bloqueio anti-bot, e os dados são derivados das mesmas fontes CVM/B3. Não foram acessados.

## Arquitetura sugerida

1. **On-demand** (Vercel e Express, com cache):
   - Yahoo chart (preço, eventos `div,split`, `period1/period2` para histórico longo). Cache de 15 min (intraday) a 24 h (histórico).
   - Yahoo quoteSummary (`summaryDetail`, `defaultKeyStatistics`, `financialData`, `recommendationTrend`, `earningsHistory`, `incomeStatementHistory*`). Uma chamada por ticker, cache de 24 h, mantendo o last-good que já existe no `analystSource`.
   - BCB SGS e Focus: cache de 24 h, ou 7 dias no Focus.
2. **Batch agendado** (fora da função serverless: Express local com cron, ou GitHub Action) gravando só o recorte necessário no Supabase:
   - **CVM FII mensal + trimestral**: diário ou semanal; zips de 1 a 2 MB, ~10 MB descompactado. Até caberia na Vercel, mas é melhor no batch.
   - **CVM DFP/ITR**: zip de 12 a 13 MB (DFP) e 28 a 31 MB (ITR), ~290 MB de CSV descompactado por ano no DFP. **Inviável em serverless de 10 s.** Processar em stream, filtrar por CNPJ da carteira/watchlist e contas-chave (DRE 3.01, 3.05, 3.11; BPA 1.01.01; BPP 2.01.04, 2.02.01, 2.03; DFC). Rodar semanalmente nas épocas de ITR.
   - **CVM IPE**: diário (2 MB). Gera alertas de novo "Fato Relevante" para os CNPJs acompanhados.
   - **Snapshots de consenso** (alvo médio/mín/máx, nº de analistas, distribuição): diários por ticker. É a única forma de ter "revisão de preço-alvo ao longo do tempo". Pode aproveitar o `decisionHistoryStore`.
3. **Mapeamento ticker ↔ CNPJ**, em uma tabela `asset_map` no Supabase, atualizada mensalmente:
   - Ações: CVM FCA `valor_mobiliario.Codigo_Negociacao` → `CNPJ_Companhia` (verificado para PETR4, ITUB4 e WEGE3; 537 códigos em 2026).
   - FIIs: `inf_mensal_fii_geral.Codigo_ISIN` (prefixo de 4 letras + "CTF") → `CNPJ_Fundo_Classe`. Validar manualmente os casos ambíguos (ISINs de recibo/direito, ex.: `BRHGLGR26M17`).
4. **Precedência:** CVM (oficial) > Yahoo para fundamentos/FII; Yahoo para preço e eventos; B3 JSON só como complemento (JCP x dividendo, data-com dos últimos 12 meses). Sempre gravar `source`, `asOf` e `fetchedAt` por campo, e exibir a defasagem (CVM FII ~45 dias; ITR até ~40 dias).

## Riscos

- **Yahoo é não oficial**: o crumb/cookie já é obrigatório no quoteSummary (401 sem ele), módulos foram esvaziados (balanço/DFC), e não há SLA. Pode haver bloqueio por IP de datacenter (Vercel), o que não foi testado daqui.
- **Dados de FII no Yahoo são ruins** (fundamentos de 2016 a 2023, rendimentos faltando de 2018 a 2021). Não usar para decisão.
- **B3 JSON (`sistemaswebb3-listados`)** é API interna do site: não documentada, só ~12 meses, pode mudar ou bloquear.
- **CVM**: arquivos grandes, latin1, `;`, reapresentações (`Versao`/`VERSAO`: pegar a maior), escala `MIL`/`UNIDADE`, plano de contas de bancos e seguradoras diferente; campos autodeclarados (segmento do FII) inconsistentes; defasagem mensal ou trimestral.
- **brapi grátis** é limitado demais (3 meses, 1.000 req, só 4 tickers sem token). Mudanças de plano são frequentes.
- **BCB SGS**: janela de 10 anos em séries diárias; a série 432 devolve a data vigente futura (ex.: 09/12/2026).
- Métricas como ROIC, Dív.Líq/EBITDA e "sustentabilidade" são **derivadas**. A fórmula precisa ficar documentada e ser a mesma em todo o app (regra de não contradição).
