// Eventos societarios que a CVM nao liga automaticamente ao novo codigo (CNPJ diferente,
// fundo liquidado ou cadastro com codigo errado). Cada item tem data e fonte verificavel.
// Uso: so informativo (sucessor sugerido + motivo). Nenhuma posicao e alterada sozinha;
// o usuario confirma na corretora. Revisado em 2026-12-08.
// Trocas com o MESMO CNPJ (ex.: EMBR3 -> EMBJ3, TRPL4 -> ISAE4) saem da propria CVM
// (buildEquityRegistry) e nao precisam estar aqui.
export const TICKER_EVENTS = [
  {
    ticker: 'NTCO3', kind: 'acao', date: '2025-07-01', successors: ['NATU3'],
    note: 'Natura &Co Holding incorporada pela Natura Cosmeticos em 01/07/2025; 1 NATU3 por NTCO3 (comunicado da companhia).',
    sourceUrl: 'https://ri.natura.com.br/en/?p=3890',
  },
  {
    ticker: 'MRFG3', kind: 'acao', date: '2025-09-23', successors: ['MBRF3'],
    note: 'Fusao Marfrig + BRF: as acoes passaram a negociar como MBRF3 em 23/09/2025 (o FCA da companhia informa o codigo como "ADR").',
    sourceUrl: 'https://www.infomoney.com.br/mercados/novas-acoes-da-mbrf-fusao-entre-marfrig-e-brf-estreiam-na-b3-relembre-fusao/',
  },
  {
    ticker: 'BCFF11', kind: 'fii', date: '2024-10-18', successors: ['BTHF11'],
    note: 'BTG Pactual Fundo de Fundos saiu da B3 em 18/10/2024 e foi incorporado pelo BTHF11 (cerca de 0,8 cota por cota, sujeito a imposto; confirmar no extrato). Ultimo informe CVM: 11/2024.',
    sourceUrl: 'https://riconnect.rico.com.vc/analises/bcff11-o-maior-fundo-de-fundos-imobiliarios-vai-fechar-o-que-acontece-com-os-investidores/',
  },
]
