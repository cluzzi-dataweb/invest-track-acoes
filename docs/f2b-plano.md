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

- **DFP/ITR** (13 a 30 MB por zip): fora da função serverless. Processamento em streaming, só nos CNPJs acompanhados e só nas contas necessárias, gravando o recorte no Supabase (estimativa: menos de 2 MB/ano).
  - Opção A: GitHub Actions semanal. O repositório é público, portanto gratuito, mas o agendamento é desativado após 60 dias sem commits; um `workflow_dispatch` mensal reativa.
  - Opção B: o servidor local quando estiver ligado.
  - A decisão fica para a abertura da F2B.
- **Informe mensal e trimestral de FII** (1 a 2 MB): cabe no Vercel Cron semanal, que já existe.
- **IPE** (fatos relevantes, 2 MB): diário, só para os CNPJs acompanhados. Gera alerta de "novo fato relevante".

## Entregas (em ordem)

1. Tabelas `invest_track_fundamentals` (métrica, período, valor, unidade, fonte, referência, publicação, coleta) e `invest_track_fii_reports`. A migration é apresentada antes de ser aplicada.
2. Parser DFP/ITR em streaming, testado com os arquivos reais (WEGE3, ITUB4 e PETR4 já conferidos com o Yahoo na F2).
3. `lib/fundamentals.js`: métricas por classe, puras e testadas, com casos reais.
4. Motor: novas regras com sinais convergentes. Exemplos:
   - dívida alta **e** piora de caixa → risco;
   - dividendo acima do FCL por vários trimestres → dividendo em risco.
   Nenhuma regra decide por um indicador só.
5. Tela de análise: um bloco "Fundamentos" com a frase de cada dimensão, a fonte e a defasagem, mantendo o layout atual.
