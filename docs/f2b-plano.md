# F2B: inteligência fundamentalista (plano)

**Pré-requisito:** F2A publicada. O cadastro dá o tipo do ativo e o CNPJ, que liga cada ticker aos documentos da CVM.

## Princípios

- **Nada de pontuação arbitrária.** Cada avaliação é uma frase com os números que a sustentam, a fonte, a data de referência e a data de publicação.
- **Nenhuma decisão por um indicador só.** O motor só usa fundamentos quando há **sinais convergentes**, como já acontece com os analistas (R05/R06).
- **Ausência de dado nunca é neutra.** Vira "não avaliado", com o motivo.
- **Defasagem visível.** O app mostra a idade do dado: ITR até ~45 dias, informe de FII ~45 dias, DFP até ~90 dias.
- **Mesma fórmula em todo o app.** Toda métrica derivada (ROIC, dívida líquida/EBITDA, payout) tem uma definição única, documentada e testada (regra de não contradição).

## Metodologia por classe

| Classe | Qualidade e rentabilidade | Endividamento | Caixa e dividendos | Valuation |
|---|---|---|---|---|
| **Ações (não financeiras)** | Margens bruta, EBIT e líquida; ROE e ROIC em 12 meses | Dívida líquida/EBITDA; curto/longo prazo | FCO/lucro; FCL; payout e cobertura do dividendo pelo FCL | P/L e EV/EBITDA versus o histórico do próprio ativo e versus o setor |
| **Bancos e seguradoras** | ROE; margem financeira; custo do crédito; índice de eficiência | Basileia (quando divulgado); alavancagem | Payout e lucro recorrente | P/VP versus ROE; P/L |
| **FIIs** | Vacância e inadimplência (tijolo); carteira de CRI com indexador (papel) | Alavancagem; obrigações | Rendimento distribuído versus resultado; reserva; constância em 12 meses | P/VP; dividend yield versus CDI/IPCA+ |
| **ETFs** | Não se aplica | Não se aplica | Não se aplica | Só taxa, liquidez e índice de referência (o ETF não tem "fundamentos" próprios) |

**Plano de contas diferente.** Bancos e seguradoras não usam as linhas de receita e EBIT. A metodologia é escolhida pelo tipo do cadastro e pelo setor da CVM.

## Dimensões pedidas e de onde vêm

| Dimensão | Fonte |
|---|---|
| Crescimento e evolução | Séries de 8 a 12 trimestres (ITR) e 5 anos (DFP), sempre comparando período com período equivalente |
| Comparação setorial | Mediana dos pares do mesmo setor da CVM, com o número de pares exibido; com menos de 3 pares não há comparação |
| Revisão de expectativas | Retratos diários do consenso (F2A, já coletados): variação do alvo médio e do número de analistas em 30, 90 e 180 dias, apresentada como "coletas do app", nunca como novas recomendações |
| Adequação à carteira | Já existe (concentração). Somam-se a exposição por setor e a dependência de um único pagador de dividendos |

## Coleta (sem custo adicional)

- **DFP/ITR:** GitHub Actions (decidido; arquitetura abaixo).
- **Informe mensal e trimestral de FII** (1 a 2 MB): cabe no Vercel Cron semanal, que já existe.
- **IPE** (fatos relevantes, 2 MB): diário, só para os CNPJs acompanhados. Gera alerta de "novo fato relevante".

## Arquitetura DFP/ITR (GitHub Actions)

### Medido com os arquivos reais da CVM (máquina local)

| Arquivo | Zip | Descompactado | Linhas | Companhias | Leitura |
|---|---|---|---|---|---|
| DFP 2025 | 12,9 MB | 59 MB | 286 mil | 674 | 0,6 s |
| ITR 2026 (3 trimestres) | 29,7 MB | 176 MB | 853 mil | 654 | 1,7 s |

- **Memória:** pico de 710 MB no ITR. O runner padrão tem 16 GB.
- **Restatements:** o DFP 2025 tem 765 documentos (675 na versão 1, 76 na 2 e 14 na 3). Os zips trazem **todas** as versões.
- **Datas:**
  - referência = `DT_REFER`;
  - publicação = `DT_RECEB`;
  - versão = `VERSAO`;
  - coleta = horário do processamento.
- **Escala:** `ESCALA_MOEDA` varia (MIL ou UNIDADE) e é normalizada para reais.
- **Bancos:** a conta 3.01 é "Receitas de Intermediação Financeira", outro plano de contas. A metodologia é escolhida por tipo e setor, nunca pelo número da conta.

### Fluxo

1. **Agenda:**
   - dias úteis às 07:00 BRT;
   - `workflow_dispatch` para rodar manualmente;
   - `concurrency: { group: f2b-cvm, cancel-in-progress: false }`: nunca há duas execuções simultâneas.
2. **Lista de interesse:** `GET /api/f2b/tracked` no Vercel.
   - Devolve só os CNPJs da união carteira + watchlist de todas as contas reais, sem identificar usuários.
   - Cada empresa é processada uma vez, não importa quantos usuários a acompanham.
3. **Incremental:**
   - Para cada zip (DFP de 5 anos e ITR de 2), faz requisição condicional com ETag e Last-Modified, guardados no manifesto (`invest_track_cvm_files`).
   - Se o arquivo não mudou, nada é baixado.
   - Se mudou, compara sha256 e processa só os documentos (CNPJ, tipo, referência, versão) ainda não gravados.
4. **Recorte:**
   - só os CNPJs de interesse;
   - só demonstrações consolidadas (individual quando não houver consolidado);
   - só as contas usadas pelas métricas da classe.
5. **Envio:** `POST /api/f2b/ingest`.
   - Um documento por transação: entra inteiro ou não entra.
   - Versões existentes nunca são sobrescritas; a versão nova entra como nova linha.
   - A vigente é a de maior `VERSAO`.
6. **Fechamento:**
   - o manifesto marca o arquivo como concluído só depois de todos os documentos dele;
   - o status `system:f2b` registra a execução e aparece na saúde do app.

### Segurança (menor privilégio)

- **Segredos no GitHub (só dois):**
  - `F2B_INGEST_TOKEN`: dedicado e rotacionável;
  - `F2B_API_URL`.
- **Fora do GitHub:** chave do Supabase e senha do banco.
- **O token só permite:**
  - ler a lista de CNPJs;
  - inserir em tabelas F2B.
- **O token não permite:**
  - ler carteira, contas ou e-mails;
  - alterar ou apagar.
- **No banco, independente do código:** triggers imutáveis nas tabelas F2B (como no consenso). O pior caso com o token vazado é a inserção de linhas novas marcadas com a coleta, auditáveis.
- **Logs:** só contagens e nomes de arquivo. O workflow usa `permissions: contents: read`.

### Falhas e monitoramento

- **Reprocessamento:**
  - as execuções são idempotentes;
  - um arquivo não concluído é reprocessado na execução seguinte;
  - documentos já gravados são ignorados pela chave.
- **Download incompleto:** um zip truncado ou que não abre não grava nada, e o manifesto não avança.
- **Avisos:**
  - o GitHub avisa por e-mail quando o job falha;
  - o cron semanal do Vercel confere a idade do último `system:f2b` e marca a saúde como "atrasada" após 3 dias úteis.
- **Desativação por inatividade:** o agendamento é desativado após 60 dias sem atividade no repositório. A saúde mostra o atraso, e um `workflow_dispatch` reativa.

### Estimativas

| Item | Valor |
|---|---|
| Execução sem mudança | ~1 min (preparação do Node e requisições condicionais) |
| Execução com mudança | ~2 min (download de 30 MB + leitura de ~2 s + envio) |
| Carga histórica inicial (uma vez) | ~250 MB de download, ~3 a 5 min |
| Consumo mensal | ~25 a 45 min |
| Custo | Zero. O repositório **já é público** (conta pessoal, conferido em 08/12/2026). A documentação do GitHub diz que runners padrão em repositório público são gratuitos e não consomem a franquia. Se um dia ficar privado, o plano Free inclui US$ 12/mês de computação (~2.000 min Linux a US$ 0,006/min), e o uso estimado é ~2% disso. Sem cartão cadastrado, o excedente é bloqueado, nunca cobrado. Cache do Actions: 10 GB por repositório. Artefatos: 500 MB. A visibilidade não é alterada por causa de custo. |
| Armazenamento (20 a 60 empresas, 5 anos, ~300 linhas por empresa e ano) | ~5 a 15 MB no Supabase. Os 8 GB do Pro são compartilhados com o Bankroll. |
| Armazenamento (universo completo, ~650 empresas) | ~150 MB em 5 anos. Não é o ponto de partida. |
| Vercel | 1 leitura + alguns POSTs por execução, dentro do limite de 4,5 MB por requisição (lotes por empresa) |

### Ativo novo na carteira ou watchlist (coleta histórica)

- **Gatilho:** a lista de interesse traz, por CNPJ, a data em que entrou e se o histórico já foi coletado (`invest_track_f2b_coverage`: CNPJ, primeira vez, histórico até, última coleta).
- **CNPJ novo ou sem histórico:** o workflow processa os zips de 5 anos de DFP e 2 de ITR para ele, **mesmo sem mudança nos arquivos**. Os zips ficam no cache do Actions, chaveados pelo ETag, e só são baixados de novo se mudaram.
- **Disparo:** além do horário fixo, o app dispara um `workflow_dispatch` quando surge um CNPJ sem histórico, com no máximo 1 por hora. Assim, um ativo adicionado de manhã tem histórico no mesmo dia.
- **Enquanto o histórico não chega:** o app mostra "fundamentos em coleta", nunca zero.

### Preparado para todas as empresas da B3 (radar)

- **O recorte é parâmetro, não arquitetura:** lista de interesse (padrão) ou universo inteiro (`F2B_SCOPE=universo`). Tabelas, chaves e validação são as mesmas.
- **Universo completo:** ~650 empresas, ~150 MB em 5 anos de contas principais. A leitura medida é de ~2 s por arquivo; o gargalo é o envio. Lotes por empresa, com retomada pelo manifesto (cada execução continua de onde parou).
- **Radar sem custo de banco:** pré-calcular por empresa só as métricas finais, com uma linha por empresa e trimestre (~30 mil linhas, ~5 MB). As contas brutas ficam limitadas à lista de interesse.
- **Liberação:** só com a sua autorização, depois da validação com a carteira e a watchlist.

### Endpoint de ingestão (validação, limites, auditoria)

- **Autenticação:**
  - `Authorization: Bearer F2B_INGEST_TOKEN`, comparado em tempo constante;
  - o token tem no mínimo 32 caracteres e é diferente do `CRON_SECRET`.
- **Assinatura do lote:** HMAC-SHA256 do corpo com segredo próprio, mais carimbo de tempo com no máximo 5 minutos de diferença. Lote repetido (mesmo id) é ignorado, o que protege contra reenvio e adulteração em trânsito.
- **Validação de cada documento antes de gravar** (o lote inteiro é recusado se falhar):
  - CNPJ com dígitos verificadores válidos e presente no cadastro da CVM (F2A);
  - tipo DFP ou ITR; versão inteira ≥ 1;
  - `DT_REFER` no fim de um trimestre;
  - `DT_RECEB` ≥ `DT_REFER` e nunca no futuro;
  - período de início e fim coerente com o tipo;
  - escala informada e normalizada;
  - códigos de conta no formato da CVM;
  - valores finitos e dentro de limites absolutos;
  - balanço fechando (ativo = passivo + PL, com tolerância de arredondamento);
  - URL do documento da CVM e sha256 do arquivo de origem informados.
- **Prova de origem:** o lote informa o arquivo da CVM (URL, ETag e sha256), e o endpoint confere com o manifesto. Arquivo que o manifesto não conhece não é aceito.
- **Limites:**
  - até 4 MB por requisição;
  - até 200 documentos por lote;
  - até 60 requisições por hora por token;
  - acima disso, resposta 429 e registro.
- **Auditoria:** `invest_track_f2b_ingest_log` (somente inserção) registra cada lote: horário, arquivo, contagens aceitas e recusadas, motivo e id do run do GitHub. O app mostra o resumo na saúde.
- **No banco:** triggers imutáveis e nenhuma permissão para `anon` ou `authenticated` (como no consenso).

### Versões e avaliações retroativas (sem informação do futuro)

- **Cada documento é uma linha imutável por versão** (CNPJ, tipo, referência, versão), com `published_at = DT_RECEB` e `fetched_at`. Reapresentação vira nova versão, e a anterior permanece.
- **Consulta "como era em D":** só documentos com `published_at <= D`. Entre eles, vale a maior versão publicada até D. Uma reapresentação publicada depois de D nunca altera a avaliação de D.
- **Preço e consenso do mesmo instante:** a cotação é a do dia D, e o consenso é o retrato coletado até D (F2A). Nada coletado depois entra.
- **Testes obrigatórios:** casos reais de reapresentação (versões 2 e 3 do DFP 2025) e um teste que falha se qualquer consulta retroativa ler um documento publicado depois da data avaliada.
- **Defasagem visível:** o documento de dezembro só existe para o motor a partir da sua publicação (DT_RECEB), não da data de referência.

### Continuidade das rotinas automáticas

- **Painel de saúde único** (já existe para a avaliação diária), com o último sucesso, o atraso e o motivo de cada rotina:

  | Rotina | Prazo |
  |---|---|
  | Avaliação diária | 3 horários por pregão |
  | Cadastro CVM | semanal |
  | DFP/ITR | dias úteis |
  | Retrato de consenso | por pregão |

- **Atraso:**
  - avaliação diária: pregão devido sem execução final;
  - cadastro: mais de 8 dias;
  - DFP/ITR: mais de 3 dias úteis;
  - consenso: lacunas por 2 pregões seguidos.
- **Cruzamento:** o cron do Vercel confere o GitHub e vice-versa. O workflow lê `/api/health`, e o cron lê o `system:f2b`. Se um parar, o outro registra.
- **Aviso:** a saúde aparece no app (texto da API) e o GitHub manda e-mail na falha do job. Nada de serviço pago de monitoramento.
- **60 dias:** perto do limite de inatividade do GitHub, a saúde mostra "agendamento do GitHub pode ser desativado". Um disparo manual reativa.

## Inteligência de recomendação (paralelo)

- **Quatro eixos separados, nunca somados num número:**
  - qualidade (fundamentos);
  - preço (valuation versus histórico e setor);
  - momento (já existe);
  - adequação à carteira (já existe).
- **Perguntas respondidas, cada uma com a frase, os números e as datas:**
  - o que melhorou e o que piorou no último documento versus o equivalente anterior;
  - riscos crescentes;
  - se o preço está atrativo;
  - melhor destino para o próximo aporte;
  - se é preciso revisar a posição.
- **Motor único:** as regras fundamentalistas rodam em modo sombra.
  - São registradas lado a lado, sem mudar a decisão exibida.
  - Só entram na decisão após comparação com o histórico e autorização.

## Entregas (em ordem)

1. Tabelas `invest_track_fundamentals` (métrica, período, valor, unidade, fonte, referência, publicação, coleta) e `invest_track_fii_reports`. A migration é apresentada antes de ser aplicada.
2. Parser DFP/ITR em streaming, testado com os arquivos reais (WEGE3, ITUB4 e PETR4 já conferidos com o Yahoo na F2).
3. `lib/fundamentals.js`: métricas por classe, puras e testadas, com casos reais.
4. Motor: novas regras com sinais convergentes. Exemplos:
   - dívida alta **e** piora de caixa → risco;
   - dividendo acima do FCL por vários trimestres → dividendo em risco.
   Nenhuma regra decide por um indicador só.
5. Tela de análise: um bloco "Fundamentos" com a frase de cada dimensão, a fonte e a defasagem, mantendo o layout atual.
