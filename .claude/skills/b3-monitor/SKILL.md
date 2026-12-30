---
name: b3-monitor
description: Use before changing decisions, quotes, alerts, trailing, screens, versioning or tests in the B3 Monitor app (app.js, lib/*.js, server/, api/). Holds the app's scope (personal portfolio + analyst recommendations, no expansion), the data-quality and no-contradiction rules, and the cheapest way to verify a change.
---

# B3 Monitor — regras de trabalho

## Objetivo e escopo (definitivo, aprovado em 2026-12-08)
- App PESSOAL: controlar as acoes e FIIs do usuario (carteira, compras, vendas, watchlist, Top 10, radar de oportunidades, alertas, configuracoes, sincronizacao, backups) e acompanhar as recomendacoes dos analistas.
- Foco: modernizacao visual (grafite), praticidade, apresentacao inteligente e confiabilidade. SEM expansao de funcionalidades; nada novo (tela, coleta, tabela, migration, rotina) sem autorizacao explicita. Na duvida, simplificar e reaproveitar o codigo existente.
- Carteira e o elemento principal da tela; menos cliques; atualizacao automatica; funciona no computador e no celular.
- Analistas x app: opiniao dos analistas (consenso, n de analistas, distribuicao, preco-alvo, potencial, data da CONSULTA) e sugestao do app sao coisas separadas e visualmente distintas. Data da consulta nunca e apresentada como data de publicacao (Yahoo nao informa publicacao).
- Distinguir sempre: sem cobertura (comum em FII; dizer que e limitacao da fonte, nunca inventar recomendacao) x desatualizado (ultimo valor bom, com data) x falha de comunicacao.
- Rotulo de consenso unico em todas as telas. Nao forcar comprar/manter/vender; media de 50 dias e complemento, nunca bloqueio obrigatorio da compra.
- Configuracao exibida tem de ter efeito; tecnico fica em "Avancado". Exclusoes e limpezas pedem confirmacao.
- A F2B (fundamentos CVM, centenas de empresas) esta SUSPENSA na branch `feat/f2b-fundamentos`: nao publicar, nao aplicar migration, nao coletar. Infra F2A ja publicada fica como esta.
- Preservar seguranca e integridade ja feitas (sincronizacao versionada, backups, motor unico, protecoes do historico).
- Producao so com aprovacao; antes, versao em ambiente de teste com capturas das telas principais.

## Decisao: um motor so
- Toda decisao exibida sai de `lib/engine.js` (`evaluate`). Telas (central, carteira, alertas, Top 10, watchlist, Orion, analise) leem `row.decision` ou `decisionIndexFor(rows)`. Nunca escrever `finalSignal = "COMPRAR"` ou motivo fora do motor (`test/consistency.test.js` barra).
- Precedencia (R01..R19): protecao valida > protecao pendente > qualidade dos dados > riscos > concentracao > atratividade. Media de 50 pregoes e complemento (texto e fator contra), nunca bloqueio; so RSI esticado (R13) e analistas desatualizados (R19) seguram a compra.
- Criterios de compra = campos originais do usuario (`opportunityMinUpsidePct`/`opportunityMinAnalysts`/`opportunityRequireBuy`, padrao 25/5/sim) via `engineParamsFor`; app e avaliacao diaria leem o mesmo. Configuracao exibida sem efeito e bug.
- Analistas chegam com estado explicito (`coverage`: ok/stale/none/failed) e `fetchedAt` = data da CONSULTA. API responde 200 com `available:false, failed` (404 apagava a diferenca). Ultimo valor bom vale ate `MAX_STALE_MS` (3 dias). O navegador nao consulta o Yahoo direto (bloqueado).
- Rotulo de consenso so por `consensusBadge(analyst)` (contorno, lib/consensus); sugestao do app so por `decisionBadge` (preenchido). `mapRecommendation` sem votos devolve '' (nunca MANTER).
- O texto do motivo nasce na propria regra, com os numeros que ela usou. Nada de "probabilidade", "confianca %" ou score como chance de lucro.
- Ausencia de dado nunca e neutra: vira `DADOS INSUFICIENTES`, `AGUARDAR` ou bloqueio, nunca `MANTER`/`COMPRAR` por falta de informacao.
- Queda de preco, faixa de recompra, preco abaixo do medio ou RSI baixo sao contexto, nunca motivo de compra sozinhos.
- Nota de atratividade 0-100 (`result.score`, `scoreAttractiveness` no motor; telas so exibem com `decisionWithScore`/`scoreChip`): consenso 35 (faixas da media -2..+2), potencial 30 (teto +30%; consenso manter vale no maximo +15%, venda no maximo 30 pontos; acima de +50% com conviccao < 65 no maximo +15%), confiabilidade 15 (`conviction` de lib/consensus), tendencia 10 (cotacao x SMA50; RSI >= 70 limita), volatilidade 10 (`calculateVolatility`, 60 pregoes). Tendencia/volatilidade faltando: pesos redistribuidos e avisados. Sem nota: sem cotacao, sem analistas, analistas desatualizados, cobertura abaixo do minimo, DADOS INSUFICIENTES (FII sem cobertura nunca recebe nota). Mede o ATIVO (mesma nota na carteira e fora dela): stop, trailing, concentracao e demais dados da posicao entram so na sugestao, nunca na nota; unico teto = risco do proprio ativo (consenso venda forte ou alvo <= -10%: max 49). Nota parcial (sem tendencia/volatilidade) vem marcada no chip ("parcial", borda tracejada), explicada na dica e fica depois da completa no empate da ordenacao. Nao muda decisao nem `ENGINE_VERSION` (tem `SCORE_VERSION`). Nao e probabilidade de lucro. Historico de 2026 tem saltos reais de mercado (26/10): volatilidade alta e verdadeira, nao filtrar. Dicas (nota, sugestao, consenso): um componente so (`tipAttr` + camada `#tipLayer`), montado dos campos do proprio resultado (`components`, `favorable`, `contrary`, `distribution`); nunca texto fixo nem `title` nativo nesses badges; no toque, 1o toque mostra a dica e o 2o executa a acao.

## Qualidade dos dados de mercado
- Yahoo B3 tem atraso de ~15 min: gatilho e "identificado com cotacao atrasada", confirmar na corretora. O app nao substitui ordem de stop.
- `classifyQuote`: `analysisValid` (pode decidir) != `triggerValid` (pode disparar stop/trailing/alvo). Fechamento anterior com pregao aberto nunca e preco atual.
- `fetchedAt` nao e horario do negocio. Preco medio nunca entra como cotacao.
- Calendario B3: 2026 oficial; outros anos estimados (`calendarEstimated`), mostrar como tal.
- Trailing: maxima so e usada com meta valida (`isTrailingReliable`). `createdAt` e data PRESUMIDA: nunca corrige maxima sozinho (vira revisao). Meta e audit sincronizam na nuvem.
- Peso com cotacoes faltando e limite superior (`≤`): aporte bloqueado ate confirmar.
- Cadastro (F2A ja publicado, manter sem expandir; `server/cvmAssetMap.js`): tipo por evidencia (CVM confirma, Yahoo `quoteType` so indica; sufixo "11" nunca decide). Codigo inativo so com evidencia: CNPJ informa outro codigo no FCA atual, cadastro cancelado, Categoria B, fim de listagem ou evento curado com fonte (`server/tickerEvents.js`). FCA tem erros autodeclarados (RAIZ4 com fim de negociacao em 2021; Marfrig informa "ADR" como codigo): fim antigo sem fim de listagem e ignorado. Trocas antigas exigem FCA de 5 anos (TRPL4 sumiu em 2023). FII: so 12 meses sem informe; atraso e comum. Fora do cadastro/desatualizado = sem efeito (R18 so com evidencia).
- Consenso `stale` (last-good) nunca e gravado como retrato do pregao.
- Proventos pela B3 (autorizado 2026-12-30; fonte principal): `server/b3Dividends.js`, rota `/api/market/dividends/:ticker` nos dois backends, 1 consulta por EMISSOR (4 letras) com cache 12 h; falha mantem o ultimo bom (`stale`). Endpoint interno do site (GetListedSupplementCompany, parametro JSON em base64): nao documentado, pode mudar; as vezes devolve o JSON embrulhado numa string (depende do `accept`). Classe pelo ISIN: 3/4/5/6 = A..OR/PR/PA/PB (pos. 9-10), 11 = CD (unit) ou CT (cota de FII); direito de subscricao de FII (R..M) fica fora. Mesmo provento repete em dois ISINs da classe (BBAS3): dedupe por tipo+valor+data com+pagamento. KLBN11/AXIA3 vem vazios: cai no Yahoo, avisado. Mes = DATA DE PAGAMENTO; direito = posse ate o fim da data com; liquido = JCP -15%. App busca so para ativos da carteira (6 h).
- Proventos (carteira): vem do MESMO historico diario (`events=div,split`, `parseChartHistory().dividends`), sem requisicao nova. Yahoo da so data EX e valor bruto por cota: sem data de pagamento, sem separar dividendo/JCP/rendimento de FII (dizer isso na dica). Cotas com direito = posse ate a vespera da data EX (`heldQuantityOn`: compra na data EX ou depois nao conta, venda na data EX ou depois conta); lote inicial cadastrado depois da data EX = quantidade incerta ("~", borda tracejada), nunca suposta. Yahoo nao tem acoes individuais de corretoras para B3 (`upgradeDowngradeHistory` vazio); `recommendationTrend` traz 4 meses (0m..-3m) e `calendarEvents.exDividendDate` a data EX (ultima ou proxima), ambos no mesmo quoteSummary (modulo extra nao gera requisicao nem erro, FII incluso). Tendencia do consenso (`consensusTrend`, lib/consensus): 0m x mes mais antigo, limiar 0,2 na media -2..+2 (0,15 marcava a troca de UM analista como piora); so contexto (seta + dica), nunca entra no motor/nota. `exDividendDate` vem sem horario (meia-noite UTC): usar o dia como veio; converter para Brasilia recua um dia. Mostrar so data EX futura.

## Mudancas que quebram em silencio
- Compra/venda registradas pelo usuario passam so por `openTradeDialog` -> `registerPurchaseToPortfolio` / `registerSaleFromPortfolio` (linha + e - e painel de detalhes). O id da operacao nasce ao abrir a janela e e conferido antes de gravar (duplo clique nao duplica). Taxas entram no preco medio da compra e reduzem o valor liquido da venda. Botoes de registro tem visual neutro, nunca o verde/vermelho dos selos de recomendacao.
- Versao unica: `APP_VERSION` (app.js) = `data-app-version` = todo `?v=` e import map do index.html. Lib nova: import map + shim `window.X` + `vercel.json` builds. `test/versioning.test.js` cobre.
- Arquivos com CRLF (app.js, style.css, index.html): editar normalizando para LF e gravar CRLF; patch textual falha com final de linha misto.
- Backend em dobro: `server/index.js` (dev) e `api/index.js` (Vercel) — toda rota/health muda nos dois; logica comum vai em `server/*.js` compartilhado. Excecao: `/api/cron/daily-eval` so na Vercel.
- Entradas do motor (cotacao, historico, analistas, trailing, concentracao) so em `lib/evaluation.js`: o app delega e a avaliacao diaria do servidor (`server/dailyEvaluation.js`) usa o mesmo. Mudou lib/app/index: subir `APP_VERSION` (cache misturando app novo com index antigo quebra `window.Evaluation`).
- Prova barata de refatoracao do motor: harness com mesma semente e `Date.now` fixo, codigo antigo x novo, comparar decisao/regra/dimensoes por ativo (mascarar R$ por causa da cotacao ao vivo).

## Sincronizacao e historico (F1.1)
- Envio a nuvem e ler-mesclar-gravar (`mergeBeforePush`), nunca PUT cego do estado local: aparelho parado sobrescrevia maxima/carteira mais nova. Erro no GET (exceto 404) = nao envia.
- Leitura da nuvem (login E recarregar) compara antes de aplicar: `findLocalOnlyItems` > 0 = pergunta mostrando `describeDivergence` (qtd/preco medio por ativo, so de um lado, vendas, configuracoes); "so a nuvem" guarda `b3app_local_before_cloud::<dono>` (vai no backup). Indicador da barra lateral segue `cloudStatus`/`session.expired`, nunca so "ha usuario".
- Trailing: identidade = `meta.since` (= `trailingSince` da ativacao), versao = `meta.updatedAt`. Mesma ativacao: confiavel vence suspeita; duas confiaveis = maior maxima. Ativacao diferente nunca ressuscita maxima antiga. Revalidar sem mudanca nao avanca `updatedAt`. O merge nunca confirma maxima sozinho.
- Historico de decisoes: id pelo EVENTO DE MERCADO (horario do negocio ou pregao), nunca relogio local; periodico = 1 por pregao e base (close/intraday/unavailable). Imutavel; nada recalculado.
- Pendentes de envio ficam em fila propria por conta; poda e limite de armazenamento nunca removem pendentes nem a ultima mudanca do ativo. Reenvio a cada ciclo e no evento `online`.
- Rotas por usuario: `user_id` so do token; rota compartilhada em `server/decisionRoutes.js` para os dois backends. Recurso sensivel so liga com `AUTH_TOKEN_SECRET` proprio (o padrao de dev torna tokens forjaveis).
- Historico diario (graficos/SMA) e por pregao: cache ate o fechamento seguinte, backoff em falha; buscar a cada ciclo de cotacao estoura limite.
- Ler-mesclar-gravar so e seguro com versao: PUT leva `baseUpdatedAt` e o servidor grava com `UPDATE ... WHERE updated_at = base` (`server/cloudVersioning.js`); 409 = combinar de novo; PUT sem versao = 428 (aba antiga apagaria campos que nao conhece).
- Trailing: correcao manual grava `correctedAt` (levado adiante na mesma ativacao); nada anterior a ela vale, nem maxima maior. Avaliacao nao confiavel mais nova do MESMO valor derruba a validacao antiga.
- Exclusao de posicao grava `portfolioDeletions[TICKER] = data`; so edicao posterior vence. Sem isso aparelho desatualizado ressuscita o ativo.
- Rollback nao e neutro: a versao antiga monta o payload com lista fixa de campos e APAGA da nuvem o que nao conhece. Conferir `git show <deploy>:app.js` antes de prometer preservacao.
- Segredo de token: `server/authSecret.js`; em producao (VERCEL=1/NODE_ENV=production) sem segredo proprio = login 503. Verificar producao sem ler o valor: `vercel env ls` (nomes) + token forjado com o segredo padrao em `/api/auth/me` deve dar 401.
- Publicacao: Vercel ligada ao GitHub. Push em branch = Preview automatico; push/merge na `main` = PRODUCAO. Preview tem protecao (302): usar `MSYS_NO_PATHCONV=1 vercel curl /api/health --deployment <url>` (sem a variavel o Git Bash troca `/api/...` por caminho do Windows). Preview NAO tem `SUPABASE_URL`: nuvem em memoria por instancia (GET 404 e PUT 409 entre instancias sao artefato, nao bug).
- Migrations: validar em Postgres real com PGlite (`npm i @electric-sql/pglite` no scratchpad) antes de qualquer ambiente; `$$` dentro de `node -e "..."` no bash vira o PID e quebra o corpo de funcao (aconteceu). `test/migrations.test.js` barra `$$` desbalanceado.
- A API da 3333 roda com `node --watch`: editar `server/` reinicia esse processo (nao foi encerrado por nos, mas passa a rodar o codigo novo).

## Contas, backup e producao (Etapa 1 final)
- Dados locais pertencem a UMA conta (`b3app_local_owner`): outra conta entrando isola (copia `b3app_account_stash::u:<id>`) e limpa; "Sair" salva, guarda copia e limpa. Copia automatica e export so da conta atual. Restaurar marca `updatedAt` nos ativos (senao exclusao antiga os remove de novo).
- Producao sem Supabase responde 503 em conta/dados (`server/cloudPolicy.js`); nunca memoria em producao. Servidor copia a nuvem de cada conta antes da 1a gravacao por deploy (`snapshot:legacy:<id>:<sha>`); listagens de contas filtram `legacy:`.
- Segredos: `vercel env add NOME production --sensitive --yes` com valor via pipe de `crypto.randomBytes` (nunca na tela). Preview no modo nao interativo exige branch: passar `""` (todos) e `--value` via spawn sem eco. Development nao aceita `--sensitive`. Rotacao: guardar antes um token de conta de teste e provar 401 depois. Rotacionar derruba TODAS as sessoes: o usuario ve "Entrar de novo" ate logar (dados locais intactos); avisar antes.
- `vercel curl` cria um "Protection Bypass for Automation" a cada uso: revogar ao fim via `vercel api` PATCH `/v1/projects/<id>/protection-bypass` com `{revoke:{secret,regenerate:false}}` (valor so por stdin). `vercel crons run <path>` dispara o agendamento na hora.
- Repositorio GitHub e PUBLICO: docs/skill/testes nunca com segredo, e-mail ou dado de carteira. Agendamento fica na Vercel (GitHub desativa cron de repo publico apos 60 dias sem atividade).
- Sem acesso SQL ao Supabase daqui (sem CLI/token; chave so na Vercel, nao copiar): migration = SQL Editor pelo usuario.

## Armadilhas de ferramenta
- A ferramenta Bash remove barras invertidas ate em heredoc com 'EOF': JSON/regex/Markdown com barra invertida vai por arquivo escrito com Write/Edit. `sed -i` e Edit podem trocar CRLF por LF: renormalizar e conferir com `file`.
- No dev, `fetchApiJson` tenta 3333 e depois a origem: so cai para o proximo endereco em falha de rede (resposta HTTP e a resposta). Logo apos editar `server/`, a 3333 reinicia (--watch) e as primeiras chamadas falham.
- PostgREST com `return=minimal` responde 201 SEM corpo: ler `text()` antes de interpretar. Mock de Supabase deve imitar isso (201 vazio, `json()` lancando); mock "bonzinho" escondeu um 503 em producao.
- PostgREST: `return=representation` + `select=<pk>` com ignore-duplicates devolve SO as linhas inseridas (inserido x ja existente). Paginacao por horario perde empates: usar cursor (horario, id) com `or=(col.lt."v",and(col.eq."v",id.lt."w"))` (valores entre aspas).
- Lote que precisa ser tudo-ou-nada (cadastro) vai num POST so: um POST e uma transacao; dividir em lotes deixa estado parcial. Migration ja aplicada evolui com `add column if not exists` no mesmo arquivo (reexecutar atualiza sem perder dados).
- Retrato diario (consenso): data de coleta = `fetchedAt` real do cache, aceito so se for do mesmo pregao; falha vira lacuna recoletada no proximo horario, nunca preenchida com dado antigo nem sobrescrita.
- `git add -A` pega `server/data/users*.json` do servidor local (contas de teste): ja no .gitignore; conferir `git status` antes do commit.
- Regex com barra invertida ou crases dentro de `node -e` no bash perde escapes em silencio (`/^\d{4}/` virou `/^d{4}/`). Usar Edit ou script em arquivo.

## Verificar barato
1. `npm test` (node --test, ~0,3 s). Casos de regressao com dados controlados em `test/engine.test.js` (ITUB4, TAEE11, WEGE3, VALE3, stop atrasado, fechamento anterior, concentracao parcial, sem analistas).
2. Navegador so no fim: estatico proprio (porta livre, ex. 5180) + API ja existente na 3333, Edge headless `--remote-debugging-port` com perfil temporario e pagina de semente com carteira FICTICIA no localStorage; capturar 1440x900 e 390x844 (celular). Servidor que le a semente na partida precisa reiniciar apos editar a semente. Encerrar Edge/servidor pelo caminho do perfil.
3. Layout: a regra antiga `table { min-width: 1260px }` forca rolagem; tabelas novas usam `min-width: 0`. Celular: `cards-on-mobile` + `td[data-label]` (nunca esconder coluna por posicao), colunas `minmax(0,1fr)` e `white-space: normal`, senao o cartao vaza da tela.

## Limites do usuario (permanentes)
- Sem commit, push, deploy ou alteracao no Supabase de producao sem autorizacao especifica (cada etapa autorizada vale so para ela).
- Nao encerrar processos que nao foram iniciados na sessao (ex.: servidor da 3333 de origem nao confirmada). Encerrar os proprios conferindo PID e comando.
- Nao inventar dados, nao executar operacoes financeiras, preservar carteira/historico/backups/config.
