// Versao do app: deve bater com index.html (data-app-version, import map e ?v=).
// test/versioning.test.js garante a consistencia.
const APP_VERSION = "20261230-4";

const STORAGE_KEYS = {
  portfolio: "b3app_portfolio",
  portfolioBackup: "b3app_portfolio_backup",
  portfolioLastGood: "b3app_portfolio_last_good",
  salesHistory: "b3app_sales_history",
  watchlist: "b3app_watchlist",
  alerts: "b3app_alerts",
  settings: "b3app_settings",
  authToken: "b3app_auth_token",
  trailingHighs: "b3app_trailing_highs",
  trailingMeta: "b3app_trailing_meta",
  trailingAudit: "b3app_trailing_audit",
  dismissedTickers: "b3app_dismissed_tickers",
  portfolioDeletions: "b3app_portfolio_deletions",
  appVersionSeen: "b3app_app_version_seen",
  // Copia automatica antes de cada versao, por conta (sufixo ::u:<id> ou ::anon).
  upgradeBackup: "b3app_upgrade_backup",
  // Conta dona dos dados deste navegador e copias guardadas de outras contas (::u:<id>).
  localOwner: "b3app_local_owner",
  accountStash: "b3app_account_stash",
  localBeforeCloud: "b3app_local_before_cloud",
  notifyPromptShown: "b3app_notify_prompt_shown",
  legacyCloudAvailable: "b3app_legacy_cloud_available",
  // Historico de decisoes e fila de envio: separados por conta (sufixo ::u:<id> ou ::anon).
  decisionHistory: "b3app_decision_history",
  decisionPending: "b3app_decision_pending",
  decisionBackfill: "b3app_decision_backfill",
  lastVisit: "b3app_last_visit"
};

const SELL_SIGNAL_TYPES = {
  TARGET: "preco-alvo atingido",
  TRAILING: "trailing stop acionado",
  STOP_LOSS: "stop loss acionado",
  TREND: "perda de tendencia",
  RSI: "RSI extremo",
  VOLUME_DROP: "queda com volume",
  ANALYST_NEAR_TARGET: "ativo proximo do alvo dos analistas"
};

const B3_FALLBACK = [
  { ticker: "PETR4", name: "Petrobras" },
  { ticker: "PETR3", name: "Petrobras ON" },
  { ticker: "VALE3", name: "Vale" },
  { ticker: "ITUB4", name: "Itau Unibanco" },
  { ticker: "ITUB3", name: "Itau Unibanco ON" },
  { ticker: "BBDC4", name: "Bradesco" },
  { ticker: "BBDC3", name: "Bradesco ON" },
  { ticker: "BBAS3", name: "Banco do Brasil" },
  { ticker: "ABEV3", name: "Ambev" },
  { ticker: "WEGE3", name: "WEG" },
  { ticker: "RENT3", name: "Localiza Hertz" },
  { ticker: "SUZB3", name: "Suzano" },
  { ticker: "PRIO3", name: "PRIO" },
  { ticker: "JBSS3", name: "JBS" },
  { ticker: "RAIL3", name: "Rumo" },
  { ticker: "GGBR4", name: "Gerdau" },
  { ticker: "GGBR3", name: "Gerdau ON" },
  { ticker: "CMIG4", name: "Cemig" },
  { ticker: "CMIG3", name: "Cemig ON" },
  { ticker: "AXIA3", name: "Axia Energia (ex-Eletrobras)" },
  { ticker: "EQTL3", name: "Equatorial Energia" },
  { ticker: "LREN3", name: "Lojas Renner" },
  { ticker: "RDOR3", name: "Rede D Or Sao Luiz" },
  { ticker: "B3SA3", name: "B3" },
  { ticker: "VBBR3", name: "Vibra Energia" },
  { ticker: "CPLE3", name: "Copel" },
  { ticker: "VIVT3", name: "Vivo Telefonica" },
  { ticker: "TOTS3", name: "Totvs" },
  { ticker: "HYPE3", name: "Hypera Pharma" },
  { ticker: "SBSP3", name: "Sabesp" },
  { ticker: "CSAN3", name: "Cosan" },
  { ticker: "RADL3", name: "Raia Drogasil" },
  { ticker: "FLRY3", name: "Fleury" },
  { ticker: "CSNA3", name: "CSN" },
  { ticker: "USIM5", name: "Usiminas" },
  { ticker: "SLCE3", name: "SLC Agricola" },
  { ticker: "AGRO3", name: "BrasilAgro" },
  { ticker: "MBRF3", name: "MBRF Global Foods (Marfrig + BRF)" },
  { ticker: "BEEF3", name: "Minerva Foods" },
  { ticker: "MOVI3", name: "Movida" },
  { ticker: "MGLU3", name: "Magazine Luiza" },
  { ticker: "NATU3", name: "Natura" },
  { ticker: "EMBJ3", name: "Embraer" },
  { ticker: "KLBN11", name: "Klabin" },
  { ticker: "HAPV3", name: "Hapvida" },
  { ticker: "EGIE3", name: "Engie Brasil" },
  { ticker: "TAEE11", name: "Taesa" },
  { ticker: "ISAE4", name: "ISA Energia Brasil" },
  { ticker: "ENGI11", name: "Energisa" },
  { ticker: "CYRE3", name: "Cyrela" },
  { ticker: "EZTC3", name: "EZTEC" },
  { ticker: "MRVE3", name: "MRV Engenharia" },
  { ticker: "GFSA3", name: "Gafisa" },
  { ticker: "LWSA3", name: "Locaweb" },
  { ticker: "INTB3", name: "Intelbras" },
  { ticker: "MXRF11", name: "Maxi Renda FII" },
  { ticker: "HGLG11", name: "CSHG Logistica FII" },
  { ticker: "KNRI11", name: "Kinea Renda Imobiliaria FII" },
  { ticker: "XPML11", name: "XP Malls FII" },
  { ticker: "BBSE3", name: "BB Seguridade" },
  { ticker: "ITSA4", name: "Itausa" },
  { ticker: "ITSA3", name: "Itausa ON" },
  { ticker: "SANB11", name: "Santander Brasil" },
  { ticker: "BPAC11", name: "BTG Pactual" },
  { ticker: "SMTO3", name: "Sao Martinho" },
  { ticker: "POMO4", name: "Marcopolo" },
  { ticker: "CMIN3", name: "CSN Mineracao" },
  { ticker: "RECV3", name: "PetroReconcavo" },
  { ticker: "COGN3", name: "Cogna Educacao" },
  { ticker: "YDUQ3", name: "Yduqs Participacoes" },
  { ticker: "MULT3", name: "Multiplan" },
  { ticker: "IGTI11", name: "Iguatemi" },
  { ticker: "TEND3", name: "Construtora Tenda" },
  { ticker: "DIRR3", name: "Direcional Engenharia" },
  { ticker: "MYPK3", name: "Iochpe-Maxion" },
  { ticker: "ALPA4", name: "Alpargatas" },
  { ticker: "ALPA3", name: "Alpargatas ON" },
  { ticker: "AZUL3", name: "Azul Linhas Aereas" },
  { ticker: "AZZA3", name: "Azzas 2154 (Arezzo + Soma)" },
  { ticker: "VIVA3", name: "Vivara" },
  { ticker: "TUPY3", name: "Tupy" },
  { ticker: "FRAS3", name: "Frasle Mobility" },
  { ticker: "RAIZ4", name: "Raizen" },
  { ticker: "SIMH3", name: "Simpar" },
  { ticker: "VAMO3", name: "Vamos" },
  { ticker: "ASAI3", name: "Assai Atacadista" },
  { ticker: "IRBR3", name: "IRB Brasil Resseguros" },
  { ticker: "QUAL3", name: "Qualicorp" },
  { ticker: "SAUD3", name: "Odontoprev" },
  { ticker: "DASA3", name: "Diagnosticos da America" },
  { ticker: "GRND3", name: "Grendene" },
  { ticker: "AURE3", name: "Auren Energia" },
  { ticker: "CPFE3", name: "CPFL Energia" },
  { ticker: "ENEV3", name: "Eneva" },
  { ticker: "ENBR3", name: "EDP Brasil" },
  { ticker: "BRAP4", name: "Bradespar" },
  { ticker: "JHSF3", name: "JHSF Participacoes" },
  { ticker: "EVEN3", name: "Even Construtora" },
  { ticker: "HBOR3", name: "Helbor" },
  { ticker: "TRIS3", name: "Trisul" },
  { ticker: "PLPL3", name: "Plano e Plano" }
];

function getDefaultApiBaseUrl() {
  const host = window.location.hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1";
  return isLocal ? "http://localhost:3333" : "";
}

function isLocalHostname(hostname) {
  const host = String(hostname || "").toLowerCase();
  return host === "localhost" || host === "127.0.0.1";
}

function sanitizeApiBaseUrl(input) {
  const raw = String(input || "").trim();

  if (!raw) {
    return "";
  }

  try {
    const url = new URL(raw);
    const pageIsLocal = isLocalHostname(window.location.hostname);
    const apiIsLocal = isLocalHostname(url.hostname);

    // If app is running on a public domain, discard stale localhost API settings.
    if (!pageIsLocal && apiIsLocal) {
      return "";
    }

    // Avoid mixed-content failures when app runs on HTTPS.
    if (window.location.protocol === "https:" && url.protocol === "http:" && !apiIsLocal) {
      return "";
    }

    return raw.replace(/\/$/, "");
  } catch {
    return "";
  }
}

let _renderPending = false;

function isUserTyping() {
  const el = document.activeElement;
  return !!el && ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

const state = {
  portfolio: [],
  salesHistory: [],
  watchlist: [],
  alerts: [],
  settings: {
    apiBaseUrl: getDefaultApiBaseUrl(),
    autoRefreshMs: 60000,
    backendTop10Endpoint: "/api/market/top10-analysts",
    backendAnalystEndpoint: "/api/market/analyst",
    useBrapiFallback: false,
    cloudAutoSync: true,
    notifySellTarget: true,
    opportunityMinUpsidePct: 25,
    opportunityMinAnalysts: 5,
    opportunityRequireBuy: true,
    radarMinScore: 60,
    maxWeightToBuy: 25,
    rebalanceWeight: 35,
    // Criterios de atratividade do motor (null = padrao recomendado; limites em lib/engine.js).
    engineMinAnalysts: null,
    engineAttractiveUpsidePct: null,
    localModeAnalystMessage: "dados de analistas indisponiveis no modo local"
  },
  trailingHighs: {},
  // Validacao local da maxima do trailing (lib/trailing.js) e trilha de correcoes.
  trailingMeta: {},
  trailingAudit: [],
  // Historico de decisoes do motor (lib/decisionHistory.js) e visita anterior.
  decisionHistory: [],
  decisionPending: [],
  decisionHistoryScope: null,
  decisionHistoryWarning: "",
  previousVisitAt: null,
  dismissedTickers: {},
  portfolioDeletions: {},
  quoteCache: new Map(),
  historicalCache: new Map(),
  // Proventos pela B3 (pagamento, tipo), por ticker da carteira: { data, at }.
  b3DividendCache: new Map(),
  analystCache: new Map(),
  apiHealth: {
    status: "unknown",
    message: ""
  },
  marketSearchCache: new Map(),
  // F2A: situacao no cadastro (CVM) por ticker; lido de /api/assets/info a cada 6 h.
  assetInfo: { at: 0, key: "", map: new Map() },
  top10: [],
  top10Message: "",
  activeTab: "portfolio",
  refreshTimer: null,
  recoveryTimer: null,
  recoveryDelayMs: 10000,
  brapiDisabledUntil: 0,
  isUpdating: false,
  lastUpdatedAt: null,
  lastUpdateErrorAt: null,
  lastUpdateErrorMessage: "",
  externalNoiseWarning: "",
  externalNoiseDetectedAt: null,
  isApplyingCloudSnapshot: false,
  session: {
    token: null,
    user: null,
    cloudStatus: "local",
    lastCloudSyncAt: null,
    cloudSyncTimer: null,
    // Sessao recusada pelo servidor (token vencido ou segredo trocado): precisa entrar de novo.
    expired: false,
    // Token guardado, mas o servidor nao respondeu ao conferir a sessao.
    restoreFailed: false
  }
};

const dom = {
  app: document.getElementById("app")
};

// Ausente (null, undefined, '') usa o fallback: Number(null) e Number('') seriam 0.
function toNumber(value, fallback = 0) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "string" && value.trim() === "") return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeTicker(ticker) {
  return String(ticker || "").trim().toUpperCase().replace(/\.SA$/, "");
}

function toYahooTicker(ticker) {
  const clean = normalizeTicker(ticker);
  return clean.endsWith(".SA") ? clean : `${clean}.SA`;
}

function parseJsonSafe(raw, fallback) {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function savePortfolio() {
  const serialized = JSON.stringify(state.portfolio);
  localStorage.setItem(STORAGE_KEYS.portfolio, serialized);
  localStorage.setItem(STORAGE_KEYS.portfolioBackup, serialized);

  // Keep a resilient recovery snapshot only when portfolio has data.
  if (Array.isArray(state.portfolio) && state.portfolio.length > 0) {
    localStorage.setItem(STORAGE_KEYS.portfolioLastGood, serialized);
  }

  scheduleLegacyCloudSync();
}

function loadPortfolio() {
  const parsed = parseJsonSafe(localStorage.getItem(STORAGE_KEYS.portfolio) || "[]", []);
  const main = Array.isArray(parsed) ? parsed : [];

  if (main.length > 0) {
    state.portfolio = main;
    return;
  }

  const backup = parseJsonSafe(localStorage.getItem(STORAGE_KEYS.portfolioBackup) || "[]", []);
  if (Array.isArray(backup) && backup.length > 0) {
    state.portfolio = backup;
    return;
  }

  const lastGood = parseJsonSafe(localStorage.getItem(STORAGE_KEYS.portfolioLastGood) || "[]", []);
  state.portfolio = Array.isArray(lastGood) ? lastGood : [];
}

function saveWatchlist() {
  localStorage.setItem(STORAGE_KEYS.watchlist, JSON.stringify(state.watchlist));
  scheduleLegacyCloudSync();
}

function saveSalesHistory() {
  localStorage.setItem(STORAGE_KEYS.salesHistory, JSON.stringify(state.salesHistory));
  scheduleLegacyCloudSync();
}

function loadSalesHistory() {
  const parsed = parseJsonSafe(localStorage.getItem(STORAGE_KEYS.salesHistory) || "[]", []);
  state.salesHistory = Array.isArray(parsed) ? parsed : [];
}

function loadWatchlist() {
  const parsed = parseJsonSafe(localStorage.getItem(STORAGE_KEYS.watchlist) || "[]", []);
  state.watchlist = Array.isArray(parsed) ? parsed : [];
}

function saveAlerts() {
  localStorage.setItem(STORAGE_KEYS.alerts, JSON.stringify(state.alerts));
  scheduleLegacyCloudSync();
}

function loadAlerts() {
  const parsed = parseJsonSafe(localStorage.getItem(STORAGE_KEYS.alerts) || "[]", []);
  const list = Array.isArray(parsed) ? parsed : [];
  // Migracao do formato antigo: so acrescenta campos (lib/alerts.js).
  state.alerts = window.Alerts ? window.Alerts.normalizeAlerts(list) : list;
}

function saveSettings() {
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(state.settings));
  scheduleLegacyCloudSync();
}

function loadSettings() {
  const parsed = parseJsonSafe(localStorage.getItem(STORAGE_KEYS.settings) || "{}", {});
  state.settings = {
    ...state.settings,
    ...parsed
  };

  state.settings.apiBaseUrl = sanitizeApiBaseUrl(state.settings.apiBaseUrl);
}

function saveAuthToken(token) {
  if (token) {
    localStorage.setItem(STORAGE_KEYS.authToken, token);
    state.session.token = token;
    return;
  }

  localStorage.removeItem(STORAGE_KEYS.authToken);
  state.session.token = null;
}

function loadAuthToken() {
  state.session.token = localStorage.getItem(STORAGE_KEYS.authToken) || null;
}

function clearAuthSession() {
  saveAuthToken("");
  state.session.user = null;
  state.session.cloudStatus = "local";
  state.session.lastCloudSyncAt = null;
}

function setLegacyCloudAvailability(value) {
  if (value) {
    localStorage.setItem(STORAGE_KEYS.legacyCloudAvailable, "1");
    return;
  }

  localStorage.removeItem(STORAGE_KEYS.legacyCloudAvailable);
}

function hasLegacyCloudAvailabilityHint() {
  return localStorage.getItem(STORAGE_KEYS.legacyCloudAvailable) === "1";
}

function getApiBase() {
  return sanitizeApiBaseUrl(state.settings.apiBaseUrl);
}

function isAbsoluteHttpUrl(value) {
  const raw = String(value || "").trim();
  return raw.startsWith("http://") || raw.startsWith("https://");
}

function normalizeApiPath(path) {
  const raw = String(path || "").trim();
  if (!raw) {
    return "/";
  }

  return raw.startsWith("/") ? raw : `/${raw}`;
}

function shouldUseLocalApiFallback() {
  const host = String(window.location.hostname || "").toLowerCase();
  const protocol = String(window.location.protocol || "").toLowerCase();

  if (protocol === "file:") {
    return true;
  }

  if (!host) {
    return true;
  }

  if (isLocalHostname(host)) {
    return false;
  }

  return host.includes("vscode") || host.includes("webview");
}

function getApiBaseCandidates() {
  const configured = getApiBase();
  const candidates = [];

  if (configured) {
    candidates.push(configured);
  }

  if (shouldUseLocalApiFallback() && !candidates.includes("http://localhost:3333")) {
    candidates.push("http://localhost:3333");
  }

  if (!candidates.includes("")) {
    candidates.push("");
  }

  return candidates;
}

async function fetchApiJson(path, options = {}) {
  if (isAbsoluteHttpUrl(path)) {
    return fetchJson(path, options);
  }

  const normalizedPath = normalizeApiPath(path);
  const candidates = getApiBaseCandidates();
  let lastError = null;

  for (const base of candidates) {
    try {
      return await fetchJson(`${base}${normalizedPath}`, options);
    } catch (error) {
      // Resposta HTTP (401/404/409...) e a resposta da API: nao tenta outro endereco
      // (o seguinte devolveria outra coisa e esconderia o erro real).
      if (/^\d{3}\b/.test(String(error?.message || ""))) throw error;
      lastError = error;
    }
  }

  throw lastError || new Error("falha ao acessar api");
}

function getCloudStatusText() {
  const accountText = state.session.user
    ? `conta ${state.session.user.email}`
    : state.session.expired ? "sessao vencida: entre de novo em Configuracoes > Conta" : "sem conta conectada";
  if (state.apiHealth.cloudReachable === false) {
    return `${accountText} | nuvem indisponivel (seus dados locais seguem salvos)`;
  }
  const syncText = state.session.lastCloudSyncAt
    ? `${state.session.cloudStatus} em ${fmtDate(state.session.lastCloudSyncAt)}`
    : state.session.cloudStatus;

  return `${accountText} | nuvem ${syncText}`;
}

// Aviso so quando ha algo a fazer; rotina em dia nao ocupa espaco.
function dailyEvalNotice() {
  const d = state.apiHealth.dailyEval;
  if (!d || !state.apiHealth.decisionHistory) return "";
  const h = d.health?.state;
  if (h === "atrasado") return ` | analise diaria atrasada${d.health.missedSessions ? ` (${d.health.missedSessions} pregao(oes))` : ""}`;
  if (h === "sem-registros") return " | analise diaria sem registros no ultimo pregao";
  if (d.lastStatus === "erro" || d.lastStatus === "parcial") return ` | analise diaria ${d.lastStatus === "erro" ? "com erro" : "incompleta"}: nova tentativa automatica`;
  return "";
}

function getApiStatusText() {
  if (state.apiHealth.status === "ok") {
    return `api online${dailyEvalNotice()}`;
  }

  if (state.apiHealth.status === "error") {
    const detail = state.apiHealth.message ? ` (${state.apiHealth.message})` : "";
    return `api offline${detail}`;
  }

  return "api verificando";
}

function markExternalNoise(message) {
  const nextMessage = String(message || "").trim();
  if (!nextMessage) {
    return;
  }

  if (state.externalNoiseWarning === nextMessage) {
    return;
  }

  state.externalNoiseWarning = nextMessage;
  state.externalNoiseDetectedAt = new Date().toISOString();
  updateStatusLine();
}

function isBrapiQuoteUrl(url) {
  if (!url) {
    return false;
  }

  try {
    const parsed = new URL(String(url), window.location.origin);
    return parsed.hostname.toLowerCase().endsWith("brapi.dev") && parsed.pathname.toLowerCase().startsWith("/api/quote/");
  } catch {
    return String(url).toLowerCase().includes("brapi.dev/api/quote/");
  }
}

function createBlockedBrapiResponse() {
  if (typeof Response === "function") {
    return new Response(JSON.stringify({
      results: [],
      blockedBy: "b3app-external-noise-shield"
    }), {
      status: 200,
      headers: {
        "Content-Type": "application/json"
      }
    });
  }

  return {
    ok: true,
    status: 200,
    statusText: "OK",
    async json() {
      return { results: [] };
    },
    async text() {
      return "{\"results\":[]}";
    }
  };
}

function initExternalNoiseShield() {
  if (window.__b3appNoiseShieldInstalled) {
    return;
  }

  window.__b3appNoiseShieldInstalled = true;
  const warning = "requisicoes ao brapi.dev detectadas no navegador (provavel extensao/script externo); o app nao usa brapi e segue normal";

  if (typeof window.fetch === "function") {
    const originalFetch = window.fetch.bind(window);
    window.fetch = function patchedFetch(input, init) {
      const target = typeof input === "string"
        ? input
        : (typeof input?.url === "string" ? input.url : "");

      if (isBrapiQuoteUrl(target)) {
        markExternalNoise(warning);
        return Promise.resolve(createBlockedBrapiResponse());
      }

      return originalFetch(input, init);
    };
  }
}

function initExternalNoiseMonitor() {
  const BRAPI_HINT = "brapi.dev/api/quote";
  const warning = "requisicoes ao brapi.dev detectadas no navegador (provavel extensao/script externo); o app nao usa brapi e segue normal";

  function inspectResourceUrl(url) {
    const raw = String(url || "").toLowerCase();
    if (raw.includes(BRAPI_HINT)) {
      markExternalNoise(warning);
    }
  }

  window.addEventListener("error", (event) => {
    const target = event?.target;
    const src = target && typeof target.src === "string" ? target.src : "";
    if (src) {
      inspectResourceUrl(src);
    }

    const message = String(event?.message || "");
    inspectResourceUrl(message);
  }, true);

  window.addEventListener("unhandledrejection", (event) => {
    const reasonText = String(event?.reason?.message || event?.reason || "");
    inspectResourceUrl(reasonText);
  });

  // DevTools can show extension-origin requests not controlled by this app; inspect resource timing entries.
  const checker = setInterval(() => {
    try {
      const resources = performance.getEntriesByType("resource");
      for (const entry of resources) {
        inspectResourceUrl(entry?.name || "");
      }
    } catch {
      // ignore timing API issues
    }
  }, 5000);

  setTimeout(() => clearInterval(checker), 120000);
}

function buildLegacyCloudPayload() {
  return {
    portfolio: state.portfolio,
    salesHistory: state.salesHistory,
    watchlist: state.watchlist,
    alerts: state.alerts,
    trailingHighs: state.trailingHighs,
    // Validacao e correcoes do trailing viajam junto: mesma decisao em todos os dispositivos.
    trailingMeta: state.trailingMeta,
    trailingAudit: state.trailingAudit,
    portfolioDeletions: state.portfolioDeletions,
    dismissedTickers: state.dismissedTickers,
    settings: {
      autoRefreshMs: state.settings.autoRefreshMs,
      backendTop10Endpoint: state.settings.backendTop10Endpoint,
      backendAnalystEndpoint: state.settings.backendAnalystEndpoint,
      cloudAutoSync: !!state.settings.cloudAutoSync,
      notifySellTarget: !!state.settings.notifySellTarget,
      opportunityMinUpsidePct: state.settings.opportunityMinUpsidePct,
      opportunityMinAnalysts: state.settings.opportunityMinAnalysts,
      opportunityRequireBuy: !!state.settings.opportunityRequireBuy,
      radarMinScore: Math.max(0, Math.min(100, toNumber(state.settings.radarMinScore, 60))),
      maxWeightToBuy: state.settings.maxWeightToBuy,
      rebalanceWeight: state.settings.rebalanceWeight,
      engineMinAnalysts: state.settings.engineMinAnalysts ?? null,
      engineAttractiveUpsidePct: state.settings.engineAttractiveUpsidePct ?? null,
    }
  };
}

function legacyPayloadHasData(data) {
  if (!data || typeof data !== "object") {
    return false;
  }

  return (
    (Array.isArray(data.portfolio) && data.portfolio.length > 0) ||
    (Array.isArray(data.salesHistory) && data.salesHistory.length > 0) ||
    (Array.isArray(data.watchlist) && data.watchlist.length > 0) ||
    (Array.isArray(data.alerts) && data.alerts.length > 0)
  );
}

function localHasData() {
  return (
    (Array.isArray(state.portfolio) && state.portfolio.length > 0) ||
    (Array.isArray(state.salesHistory) && state.salesHistory.length > 0) ||
    (Array.isArray(state.watchlist) && state.watchlist.length > 0) ||
    (Array.isArray(state.alerts) && state.alerts.length > 0)
  );
}

function applyLegacyCloudPayload(payload) {
  const data = payload && typeof payload === "object" ? payload : {};
  const currentApiBaseUrl = state.settings.apiBaseUrl;

  state.isApplyingCloudSnapshot = true;
  state.portfolio = Array.isArray(data.portfolio) ? data.portfolio : [];
  state.salesHistory = Array.isArray(data.salesHistory) ? data.salesHistory : [];
  state.watchlist = Array.isArray(data.watchlist) ? data.watchlist : [];
  state.alerts = Array.isArray(data.alerts) ? data.alerts : [];
  state.trailingHighs = data.trailingHighs && typeof data.trailingHighs === "object" ? data.trailingHighs : {};
  // Payload antigo (sem meta) nao apaga a validacao local; maxima sem meta volta a ser validada.
  if (data.trailingMeta && typeof data.trailingMeta === "object" && !Array.isArray(data.trailingMeta)) state.trailingMeta = data.trailingMeta;
  if (Array.isArray(data.trailingAudit)) state.trailingAudit = data.trailingAudit.slice(0, 100);
  // Exclusoes nunca se perdem ao aplicar a nuvem (uniao pela data mais recente).
  if (window.CloudSync?.mergeDeletions) {
    state.portfolioDeletions = window.CloudSync.mergeDeletions(state.portfolioDeletions, data.portfolioDeletions);
    savePortfolioDeletions();
  }
  state.dismissedTickers = data.dismissedTickers && typeof data.dismissedTickers === "object" ? data.dismissedTickers : {};
  state.settings = {
    ...state.settings,
    ...(data.settings && typeof data.settings === "object" ? data.settings : {}),
    apiBaseUrl: currentApiBaseUrl,
  };
  state.isApplyingCloudSnapshot = false;

  savePortfolio();
  saveSalesHistory();
  saveWatchlist();
  saveAlerts();
  saveTrailingHighs();
  saveDismissedTickers();
  saveSettings();
  syncPortfolioAlerts();
}

async function authJson(path, options = {}) {
  const headers = {
    ...(options.headers || {}),
  };

  if (state.session.token) {
    headers.Authorization = `Bearer ${state.session.token}`;
  }

  return fetchApiJson(path, {
    ...options,
    headers,
  });
}

async function registerCloudAccount(email, password) {
  const payload = await authJson("/api/auth/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email, password })
  });

  saveAuthToken(payload.token);
  state.session.user = payload.user;
  state.session.cloudStatus = "conectada";
  state.session.lastCloudSyncAt = null;
  claimLocalDataFor(payload.user);
  return payload;
}

async function loginCloudAccount(email, password) {
  const payload = await authJson("/api/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email, password })
  });

  saveAuthToken(payload.token);
  state.session.user = payload.user;
  state.session.cloudStatus = "conectada";
  state.session.lastCloudSyncAt = null;
  state.session.expired = false;
  state.session.restoreFailed = false;
  claimLocalDataFor(payload.user);
  return payload;
}

async function restoreCloudSession() {
  if (!state.session.token) {
    state.session.cloudStatus = "local";
    return false;
  }

  try {
    const payload = await authJson("/api/auth/me", { method: "GET" });
    state.session.user = payload.user;
    state.session.cloudStatus = "conectada";
    state.session.expired = false;
    state.session.restoreFailed = false;
    claimLocalDataFor(payload.user);
    return true;
  } catch (error) {
    const is401 = String(error?.message || "").startsWith("401");
    if (is401) {
      // Antes isto deixava o app em "So local" sem explicar: a sessao venceu.
      // Os dados locais continuam intactos (so o token sai).
      clearAuthSession();
      state.session.expired = true;
    } else {
      state.session.cloudStatus = "local";
      state.session.restoreFailed = true;
    }
    return false;
  }
}

function friendlyCloudError(error, fallback = "") {
  const raw = String(error?.message || error || fallback);
  if (window.CloudSync && typeof window.CloudSync.describeCloudError === "function") {
    return window.CloudSync.describeCloudError(raw) || fallback;
  }
  return raw;
}

// Returns "loaded" (cloud data applied), "merged" (cloud + local-only items applied —
// caller should push it up), "empty" (no usable backup — safe to push local up) or
// "error" (network/auth failure — must NOT push local over the cloud).
// options.resolveConflict(localOnly) => "merge" | "cloud" is asked when this browser
// holds items the cloud snapshot lacks; without it the cloud snapshot wins.
// Copia automatica antes de uma versao nova mexer nos dados: o estado local na primeira
// abertura da versao e a nuvem na primeira leitura. Fica no aparelho e vai junto no
// "Exportar backup". Uma copia por versao (a mais recente substitui a anterior).
function localOwner() {
  return localStorage.getItem(STORAGE_KEYS.localOwner) || null;
}

function ownerScope() {
  return localOwner() || "anon";
}

function upgradeBackupKey(scope = ownerScope()) {
  return `${STORAGE_KEYS.upgradeBackup}::${scope}`;
}

function readUpgradeBackup(scope = ownerScope()) {
  return parseJsonSafe(localStorage.getItem(upgradeBackupKey(scope)) || "null", null);
}

function moveStoredKey(from, to) {
  const value = localStorage.getItem(from);
  if (value === null) return;
  if (localStorage.getItem(to) === null) localStorage.setItem(to, value);
  localStorage.removeItem(from);
}

function snapshotBeforeUpgrade() {
  try {
    // Copia gravada sem conta (versao 20261208-5): passa para o dono atual dos dados.
    moveStoredKey(STORAGE_KEYS.upgradeBackup, upgradeBackupKey());
    const seen = localStorage.getItem(STORAGE_KEYS.appVersionSeen);
    if (seen === APP_VERSION) return;
    const backup = {
      appVersion: APP_VERSION,
      previousVersion: seen || null,
      at: new Date(Date.now()).toISOString(),
      local: buildLegacyCloudPayload(),
      cloud: null,
      cloudUpdatedAt: null
    };
    localStorage.setItem(upgradeBackupKey(), JSON.stringify(backup));
    localStorage.setItem(STORAGE_KEYS.appVersionSeen, APP_VERSION);
  } catch {
    // Sem espaco: a versao nao e marcada como vista e a copia e tentada de novo.
  }
}

function captureUpgradeCloud(cloudData, updatedAt) {
  try {
    const backup = readUpgradeBackup();
    if (!backup || backup.appVersion !== APP_VERSION || backup.cloud || !cloudData || typeof cloudData !== "object") return;
    backup.cloud = cloudData;
    backup.cloudUpdatedAt = updatedAt ?? null;
    localStorage.setItem(upgradeBackupKey(), JSON.stringify(backup));
  } catch {
    // Sem espaco: segue sem a copia da nuvem (a nuvem continua la).
  }
}

// Esvazia a area de trabalho (carteira, vendas, watchlist, alertas, trailing) sem
// disparar sincronizacao. Configuracoes ficam (nao sao dados financeiros).
function clearLocalWorkingData() {
  state.isApplyingCloudSnapshot = true;
  try {
    state.portfolio = [];
    state.salesHistory = [];
    state.watchlist = [];
    state.alerts = [];
    state.trailingHighs = {};
    state.trailingMeta = {};
    state.trailingAudit = [];
    state.portfolioDeletions = {};
    state.dismissedTickers = {};
    savePortfolio();
    saveSalesHistory();
    saveWatchlist();
    saveAlerts();
    saveTrailingHighs();
    saveDismissedTickers();
    savePortfolioDeletions();
    localStorage.removeItem(STORAGE_KEYS.portfolioLastGood);
    localStorage.setItem(STORAGE_KEYS.portfolioBackup, "[]");
  } finally {
    state.isApplyingCloudSnapshot = false;
  }
}

// Guarda os dados atuais como copia SO da conta dona (volta quando ela entrar de novo).
function stashLocalDataFor(scope) {
  if (!scope || !localHasData()) return;
  localStorage.setItem(`${STORAGE_KEYS.accountStash}::${scope}`, JSON.stringify({ at: new Date().toISOString(), data: buildLegacyCloudPayload() }));
}

function takeStashFor(scope) {
  const key = `${STORAGE_KEYS.accountStash}::${scope}`;
  const stash = parseJsonSafe(localStorage.getItem(key) || "null", null);
  localStorage.removeItem(key);
  return stash?.data && typeof stash.data === "object" ? stash.data : null;
}

// Chamado ao entrar/criar conta/restaurar sessao: o navegador passa a guardar os dados
// desta conta. Dados de outra conta nunca sao enviados, mesclados nem exportados por ela.
function claimLocalDataFor(user) {
  const scope = user?.id ? `u:${String(user.id)}` : null;
  const owner = localOwner();
  const action = window.Backup?.ownershipAction ? window.Backup.ownershipAction(owner, scope) : (owner === scope ? "keep" : "adopt");
  if (action === "keep") return;
  if (action === "isolate") {
    try {
      stashLocalDataFor(owner);
    } catch {
      // Sem espaco para guardar a copia da outra conta: nao apaga nada e nao entra.
      clearAuthSession();
      throw new Error("Este navegador tem dados de outra conta e nao ha espaco para guardar uma copia deles. Entre na outra conta e use \"Sair\" antes.");
    }
    clearLocalWorkingData();
  } else {
    // Dados sem dono (anonimos ou de antes desta versao) passam a ser desta conta.
    moveStoredKey(upgradeBackupKey("anon"), upgradeBackupKey(scope));
  }
  localStorage.setItem(STORAGE_KEYS.localOwner, scope);
  const own = takeStashFor(scope);
  if (own) {
    const C = window.CloudSync;
    applyLegacyCloudPayload(localHasData() && C?.mergePayloads ? C.mergePayloads(buildLegacyCloudPayload(), own) : own);
  }
}

// Sair: tenta salvar na nuvem, guarda uma copia so desta conta e limpa a area de trabalho.
async function logoutAndIsolate() {
  const owner = localOwner();
  if (state.session.user && state.session.token && localHasData() && state.session.cloudStatus !== "sincronizada") {
    const saved = await syncLegacyCloudData(false);
    if (!saved && !window.confirm("Nao foi possivel salvar na nuvem agora. Uma copia fica guardada neste navegador e volta quando voce entrar de novo. Sair mesmo assim?")) {
      return false;
    }
  }
  if (owner) {
    try {
      stashLocalDataFor(owner);
    } catch {
      window.alert("Sem espaco para guardar a copia local. Exporte um backup antes de sair.");
      return false;
    }
    clearLocalWorkingData();
    localStorage.removeItem(STORAGE_KEYS.localOwner);
  }
  clearAuthSession();
  return true;
}

// Restaura a copia automatica de antes da versao atual (desta conta).
async function restoreUpgradeBackup() {
  const backup = readUpgradeBackup();
  const pick = window.Backup?.pickUpgradeRestore ? window.Backup.pickUpgradeRestore(backup) : null;
  if (!pick) {
    window.alert("Nao ha copia automatica com dados para esta conta neste navegador.");
    return;
  }
  const count = Array.isArray(pick.data.portfolio) ? pick.data.portfolio.length : 0;
  const when = backup.at ? fmtDate(backup.at) : "-";
  const ok = window.confirm(`Restaurar a copia automatica (${pick.source}) feita em ${when}, antes da versao ${backup.appVersion}? ${count} ativo(s). Itens adicionados depois continuam na carteira.`);
  if (!ok) return;
  await restorePayload(pick.data);
}

// Aplica dados restaurados (arquivo ou copia automatica) e salva na nuvem se houver login.
async function restorePayload(data) {
  const restored = window.Backup?.markRestored ? window.Backup.markRestored(data, new Date().toISOString()) : data;
  // Ativos restaurados ficam mais novos que exclusoes antigas: nao sao removidos de novo.
  applyLegacyCloudPayload(restored);
  render();
  updateStatusLine();
  if (state.session.user && state.session.token) {
    await syncLegacyCloudData(true);
  } else {
    window.alert("Dados restaurados neste navegador. Entre na sua conta para salvar na nuvem.");
  }
}

async function loadLegacyCloudData(options = {}) {
  if (!state.session.user || !state.session.token) {
    state.session.cloudStatus = "local";
    return "error";
  }

  // Always consult the server. The previous local "hint" gate skipped this fetch
  // after the browser storage was cleared, which lost the cloud backup on re-login.
  try {
    const payload = await authJson("/api/legacy-cloud/data", { method: "GET" });
    const cloudData = payload?.data;
    captureUpgradeCloud(cloudData, payload?.updatedAt);

    // Cloud backup exists but is empty while we still hold local data: keep local
    // and let it re-sync up, so an empty snapshot never wipes the local portfolio.
    if (!legacyPayloadHasData(cloudData) && localHasData()) {
      setLegacyCloudAvailability(true);
      state.session.cloudStatus = "sem backup";
      return "empty";
    }

    // Compara SEMPRE antes de trocar os dados (inclusive ao recarregar a pagina): o que
    // so existe ou e mais novo aqui nunca e substituido pela nuvem sem perguntar.
    const cloudSync = window.CloudSync;
    if (cloudSync && typeof cloudSync.findLocalOnlyItems === "function" && typeof cloudSync.mergePayloads === "function") {
      const localPayload = buildLegacyCloudPayload();
      const localOnly = cloudSync.findLocalOnlyItems(localPayload, cloudData);
      if (localOnly.total > 0) {
        const details = typeof cloudSync.describeDivergence === "function" ? cloudSync.describeDivergence(localPayload, cloudData) : null;
        const resolve = typeof options.resolveConflict === "function" ? options.resolveConflict : (lo, d) => (confirmLocalOnlyMerge(lo, d) ? "merge" : "cloud");
        if (resolve(localOnly, details) === "merge") {
          applyLegacyCloudPayload(cloudSync.mergePayloads(localPayload, cloudData));
          setLegacyCloudAvailability(true);
          state.session.cloudStatus = "pendente";
          return "merged";
        }
        // Escolheu so a nuvem: o estado local fica guardado (vai junto no "Exportar backup").
        saveLocalBeforeCloud(localPayload);
      }
    }

    applyLegacyCloudPayload(cloudData);
    setLegacyCloudAvailability(true);
    state.session.cloudStatus = "sincronizada";
    state.session.lastCloudSyncAt = payload.updatedAt || new Date().toISOString();
    return "loaded";
  } catch (error) {
    if (String(error?.message || "").includes("404")) {
      setLegacyCloudAvailability(false);
      state.session.cloudStatus = "sem backup";
      return "empty";
    }

    state.session.cloudStatus = "erro";
    return "error";
  }
}

// Antes de enviar: le a nuvem e combina posicoes e trailing (lib/cloudSync.js
// mergeBeforePush), para um aparelho desatualizado nao apagar o que outro gravou.
// Retorna a versao (updatedAt) lida da nuvem: o envio so grava se ninguem gravou depois.
// null = nuvem vazia (o envio so cria se continuar vazia).
async function mergeCloudBeforePush() {
  const C = window.CloudSync;
  if (!C || typeof C.mergeBeforePush !== "function") return undefined;
  let cloudData = null;
  let version = null;
  try {
    const payload = await authJson("/api/legacy-cloud/data", { method: "GET" });
    cloudData = payload?.data;
    version = payload?.updatedAt ?? null;
    captureUpgradeCloud(cloudData, version);
  } catch (error) {
    if (/^404\b/.test(String(error?.message || ""))) return null; // nuvem vazia: envia o local
    throw error; // sem leitura, nao sobrescreve a nuvem as cegas
  }
  if (!cloudData || typeof cloudData !== "object") return version;
  const merged = C.mergeBeforePush(buildLegacyCloudPayload(), cloudData, state.session.lastCloudSyncAt);
  state.isApplyingCloudSnapshot = true;
  try {
    state.portfolio = merged.portfolio;
    state.trailingHighs = merged.trailingHighs;
    state.trailingMeta = merged.trailingMeta;
    state.trailingAudit = merged.trailingAudit;
    state.portfolioDeletions = merged.portfolioDeletions || state.portfolioDeletions;
    savePortfolioDeletions();
    savePortfolio();
    saveTrailingHighs();
  } finally {
    state.isApplyingCloudSnapshot = false;
  }
  return version;
}

// Le, combina e grava so se a nuvem nao mudou no meio (409 = outro aparelho gravou:
// combina de novo). Nunca grava as cegas.
async function pushLegacyCloudVersioned() {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const baseUpdatedAt = await mergeCloudBeforePush();
    try {
      return await authJson("/api/legacy-cloud/data", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: buildLegacyCloudPayload(), baseUpdatedAt: baseUpdatedAt ?? null })
      });
    } catch (error) {
      if (!/^409\b/.test(String(error?.message || "")) || attempt === 2) throw error;
    }
  }
  throw new Error("conflito de sincronizacao");
}

// Um envio por vez neste aparelho: chamadas durante um envio aguardam e geram no
// maximo UM envio seguinte (com o estado mais novo). Evita conflitos consigo mesmo e
// requisicoes repetidas.
let _cloudSyncRun = null;
let _cloudSyncAgain = false;
let _cloudSyncAgainMessage = false;
function syncLegacyCloudData(showMessage = false) {
  if (_cloudSyncRun) {
    _cloudSyncAgain = true;
    _cloudSyncAgainMessage = _cloudSyncAgainMessage || showMessage;
    return _cloudSyncRun.then(() => _cloudSyncFollowUp || true);
  }
  _cloudSyncRun = runLegacyCloudSync(showMessage).finally(() => {
    _cloudSyncRun = null;
    if (_cloudSyncAgain) {
      const msg = _cloudSyncAgainMessage;
      _cloudSyncAgain = false;
      _cloudSyncAgainMessage = false;
      _cloudSyncFollowUp = syncLegacyCloudData(msg).finally(() => { _cloudSyncFollowUp = null; });
    }
  });
  return _cloudSyncRun;
}
let _cloudSyncFollowUp = null;

async function runLegacyCloudSync(showMessage = false) {
  if (!state.session.user || !state.session.token) {
    if (showMessage) {
      window.alert("Entre com sua conta para salvar na nuvem.");
    }
    return false;
  }

  try {
    state.session.cloudStatus = "sincronizando";
    updateStatusLine();
    const payload = await pushLegacyCloudVersioned();
    setLegacyCloudAvailability(true);
    state.session.cloudStatus = "sincronizada";
    state.session.lastCloudSyncAt = payload.updatedAt || new Date().toISOString();
    render();
    updateStatusLine();
    if (showMessage) {
      window.alert("Dados salvos na nuvem com sucesso.");
    }
    return true;
  } catch (error) {
    if (/^401/.test(String(error?.message || ""))) {
      clearAuthSession();
      state.session.expired = true;
    } else {
      state.session.cloudStatus = "erro";
    }
    render();
    updateStatusLine();
    if (showMessage) {
      window.alert(state.session.expired
        ? "Sua sessao venceu. Entre de novo em Configuracoes > Conta; seus dados locais continuam salvos neste navegador."
        : `Falha ao salvar dados na nuvem. ${friendlyCloudError(error)}`.trim());
    }
    return false;
  }
}

function exportPortfolioBackup() {
  if (!window.Backup || typeof window.Backup.buildBackup !== "function") {
    window.alert("Nao foi possivel preparar o backup agora. Recarregue a pagina e tente de novo.");
    return;
  }
  // Backup leva tambem o historico de decisoes desta conta (protege contra limpeza do navegador).
  const payload = {
    ...buildLegacyCloudPayload(),
    decisionHistory: state.decisionHistory,
    upgradeBackup: readUpgradeBackup(),
    localBeforeCloud: readLocalBeforeCloud()
  };
  const backup = window.Backup.buildBackup(payload, new Date().toISOString());
  const stamp = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `carteira-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function importPortfolioBackup(file) {
  if (!file) return;
  if (!window.Backup || typeof window.Backup.parseBackup !== "function") {
    window.alert("Nao foi possivel importar agora. Recarregue a pagina e tente de novo.");
    return;
  }
  let text = "";
  try {
    text = await file.text();
  } catch {
    window.alert("Nao foi possivel ler o arquivo.");
    return;
  }
  const result = window.Backup.parseBackup(text);
  if (!result.ok) {
    window.alert(`Backup invalido: ${result.error}`);
    return;
  }
  const count = Array.isArray(result.data.portfolio) ? result.data.portfolio.length : 0;
  const confirmed = window.confirm(`Isto vai substituir sua carteira atual por ${count} ativo(s) do backup. Continuar?`);
  if (!confirmed) return;

  if (Array.isArray(result.data.decisionHistory) && window.DecisionHistory) {
    ensureHistoryScope();
    // Uniao por id: registros sao imutaveis, nada local e substituido.
    state.decisionHistory = window.DecisionHistory.mergeHistories(state.decisionHistory, result.data.decisionHistory, new Set(state.decisionPending));
    saveDecisionHistory();
  }
  await restorePayload(result.data);
}

function saveLocalBeforeCloud(payload) {
  try {
    localStorage.setItem(`${STORAGE_KEYS.localBeforeCloud}::${ownerScope()}`, JSON.stringify({ at: new Date().toISOString(), data: payload }));
  } catch {
    // Sem espaco: a copia de versao (upgrade backup) continua disponivel.
  }
}

function readLocalBeforeCloud() {
  return parseJsonSafe(localStorage.getItem(`${STORAGE_KEYS.localBeforeCloud}::${ownerScope()}`) || "null", null);
}

function divergenceLines(d) {
  if (!d) return [];
  const out = [];
  const q = (p) => `${fmtNumber(p.quantity, Number.isInteger(p.quantity) ? 0 : 2)} a ${fmtCurrency(p.avgPrice)}`;
  for (const c of d.changed.slice(0, 8)) out.push(`${c.ticker}: aqui ${q(c.local)} | nuvem ${q(c.cloud)} (mais recente: ${c.newer})`);
  if (d.changed.length > 8) out.push(`... e mais ${d.changed.length - 8} posicao(oes) diferentes`);
  if (d.onlyCloud.length) out.push(`So na nuvem: ${d.onlyCloud.slice(0, 8).join(", ")}${d.onlyCloud.length > 8 ? "..." : ""}`);
  if (d.salesOnlyCloud) out.push(`${d.salesOnlyCloud} venda(s) so na nuvem`);
  if (d.settings.length) out.push(`Configuracoes diferentes: ${d.settings.join(", ")} (fica o valor da nuvem; o daqui vai para a copia de seguranca)`);
  return out;
}

function confirmLocalOnlyMerge(localOnly, details = null) {
  const parts = [];
  if (localOnly.portfolio.length > 0) {
    parts.push(`${localOnly.portfolio.length} ativo(s) na carteira: ${localOnly.portfolio.slice(0, 8).join(", ")}${localOnly.portfolio.length > 8 ? "..." : ""}`);
  }
  if (localOnly.salesHistory > 0) {
    parts.push(`${localOnly.salesHistory} venda(s) no historico`);
  }
  if (localOnly.watchlist.length > 0) {
    parts.push(`${localOnly.watchlist.length} item(ns) na watchlist`);
  }

  const diffLines = divergenceLines(details);
  return window.confirm(
    "Este navegador tem dados que NAO estao na sua nuvem:\n\n- " + parts.join("\n- ") +
    (diffLines.length ? "\n\nComparacao com a nuvem:\n- " + diffLines.join("\n- ") : "") +
    "\n\nOK = juntar com a carteira da nuvem (recomendado; em cada ativo fica a versao mais recente e nenhuma venda se perde)" +
    "\nCancelar = usar so os dados da nuvem (os dados deste navegador ficam guardados como copia e vao no Exportar backup)"
  );
}

function scheduleLegacyCloudSync() {
  if (state.isApplyingCloudSnapshot || !state.settings.cloudAutoSync || !state.session.user || !state.session.token) {
    return;
  }

  if (window.Backup && typeof window.Backup.isPayloadEmpty === "function" &&
      window.Backup.isPayloadEmpty(buildLegacyCloudPayload())) {
    if (state.session.cloudSyncTimer) {
      clearTimeout(state.session.cloudSyncTimer);
      state.session.cloudSyncTimer = null;
    }
    return; // nunca empurra um backup vazio automaticamente (protecao anti-perda)
  }

  if (state.session.cloudSyncTimer) {
    clearTimeout(state.session.cloudSyncTimer);
  }

  state.session.cloudStatus = "pendente";
  updateStatusLine();
  state.session.cloudSyncTimer = setTimeout(() => {
    syncLegacyCloudData(false);
  }, 1000);
}

function saveTrailingHighs() {
  localStorage.setItem(STORAGE_KEYS.trailingHighs, JSON.stringify(state.trailingHighs));
  localStorage.setItem(STORAGE_KEYS.trailingMeta, JSON.stringify(state.trailingMeta));
  localStorage.setItem(STORAGE_KEYS.trailingAudit, JSON.stringify(state.trailingAudit));
  scheduleLegacyCloudSync();
}

function loadTrailingHighs() {
  const parsed = parseJsonSafe(localStorage.getItem(STORAGE_KEYS.trailingHighs) || "{}", {});
  state.trailingHighs = parsed && typeof parsed === "object" ? parsed : {};
  const meta = parseJsonSafe(localStorage.getItem(STORAGE_KEYS.trailingMeta) || "{}", {});
  state.trailingMeta = meta && typeof meta === "object" && !Array.isArray(meta) ? meta : {};
  const audit = parseJsonSafe(localStorage.getItem(STORAGE_KEYS.trailingAudit) || "[]", []);
  state.trailingAudit = Array.isArray(audit) ? audit : [];
}

function saveDismissedTickers() {
  localStorage.setItem(STORAGE_KEYS.dismissedTickers, JSON.stringify(state.dismissedTickers));
  scheduleLegacyCloudSync();
}

function loadDismissedTickers() {
  const parsed = parseJsonSafe(localStorage.getItem(STORAGE_KEYS.dismissedTickers) || "{}", {});
  state.dismissedTickers = parsed && typeof parsed === "object" ? parsed : {};
  const deletions = parseJsonSafe(localStorage.getItem(STORAGE_KEYS.portfolioDeletions) || "{}", {});
  state.portfolioDeletions = deletions && typeof deletions === "object" && !Array.isArray(deletions) ? deletions : {};
}

// Exclusao com data: outro aparelho (ou a nuvem) nao traz a posicao de volta.
function recordPortfolioDeletion(ticker) {
  const clean = normalizeTicker(ticker);
  if (!clean) return;
  const C = window.CloudSync;
  const next = { ...state.portfolioDeletions, [clean]: new Date(Date.now()).toISOString() };
  state.portfolioDeletions = C?.mergeDeletions ? C.mergeDeletions(next) : next;
  savePortfolioDeletions();
}

function savePortfolioDeletions() {
  try {
    localStorage.setItem(STORAGE_KEYS.portfolioDeletions, JSON.stringify(state.portfolioDeletions));
  } catch {
    // Sem espaco: a exclusao local continua valendo; a nuvem recebe no proximo envio.
  }
}

function uid() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function fmtCurrency(value) {
  if (!Number.isFinite(value)) return "-";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 2
  }).format(value);
}

function fmtNumber(value, digits = 2) {
  if (!Number.isFinite(value)) return "-";
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(value);
}

function fmtPct(value) {
  if (!Number.isFinite(value)) return "-";
  const text = `${fmtNumber(value, 2)}%`;
  return value > 0 ? `+${text}` : text;
}

function fmtDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short"
  }).format(d);
}

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function debounce(fn, delayMs) {
  let timer = null;
  return (...args) => {
    if (timer) {
      clearTimeout(timer);
    }

    timer = setTimeout(() => {
      fn(...args);
    }, delayMs);
  };
}

function createAppLayout() {
  dom.app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand">
          <span class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/></svg>
          </span>
          <span class="brand-title">B3 Monitor</span>
        </div>

        <div class="side-status" id="sideStatus"></div>

        <nav class="side-nav">
          <div class="side-group">Carteira</div>
          <button class="tab-btn active" data-tab="portfolio" data-title="Minha carteira">
            <span class="nav-ico" aria-hidden="true">&#9638;</span>Minha carteira<span class="nav-count" data-count="portfolio"></span>
          </button>
          <button class="tab-btn" data-tab="sales" data-title="Vendas realizadas">
            <span class="nav-ico" aria-hidden="true">&#8644;</span>Vendas
          </button>

          <div class="side-group">Mercado</div>
          <button class="tab-btn" data-tab="top10" data-title="Top 10 dos analistas">
            <span class="nav-ico" aria-hidden="true">&#9733;</span>Top 10 analistas
          </button>
          <button class="tab-btn" data-tab="watchlist" data-title="Watchlist">
            <span class="nav-ico" aria-hidden="true">&#9673;</span>Watchlist
          </button>
          <button class="tab-btn" data-tab="alerts" data-title="Alertas">
            <span class="nav-ico" aria-hidden="true">&#9888;</span>Alertas<span class="nav-count" data-count="alerts"></span>
          </button>

          <div class="side-group">Conta</div>
          <button class="tab-btn" data-tab="settings" data-title="Configuracoes">
            <span class="nav-ico" aria-hidden="true">&#9881;</span>Configuracoes
          </button>
        </nav>

      </aside>

      <div class="main">
        <header class="topbar">
          <h1 class="page-title" id="pageTitle">Minha carteira</h1>
          <div class="status-line" id="statusLine">Pronto para atualizar dados</div>
        </header>

        <div class="content">
          <section class="kpi-strip" id="summaryCards"></section>

          <section class="panel active" id="panel-portfolio"></section>
          <section class="panel" id="panel-sales"></section>
          <section class="panel" id="panel-top10"></section>
          <section class="panel" id="panel-alerts"></section>
          <section class="panel" id="panel-watchlist"></section>
          <section class="panel" id="panel-settings"></section>
          <p class="app-foot">Cotacoes e analistas: Yahoo Finance, cotacoes com ~15 min de atraso (confirme o preco na corretora). O B3 Monitor nao executa operacoes, nao substitui as ordens de stop da corretora e nao e recomendacao de investimento.</p>
        </div>
      </div>
    </div>
  `;
}

// Indicadores: delegam a lib/marketData.js (historico limpo, RSI de Wilder,
// volume sem o pregao corrente). Sem o modulo carregado, nao ha indicador.
function calculateSMA(data, period) {
  const M = window.MarketData;
  return M ? M.calculateSMA(data, period) : null;
}

function calculateRSI(data, period = 14) {
  const M = window.MarketData;
  return M ? M.calculateRSI(data, period) : null;
}

// Retrato dos dados de mercado de um ticker: qualidade da cotacao + indicadores.
// Nao altera estado.
function getMarketSnapshot(ticker) {
  const clean = normalizeTicker(ticker);
  const M = window.MarketData;
  const cacheEntry = state.quoteCache.get(clean);
  const histEntry = state.historicalCache.get(clean);
  const historical = histEntry?.data || [];
  const splits = Array.isArray(histEntry?.splits) ? histEntry.splits : [];
  // Sem fetchedAt: a hora da BUSCA nao prova a hora do negocio.
  const quote = cacheEntry?.data || null;
  if (window.Evaluation) return window.Evaluation.marketSnapshot({ quote, history: historical, splits }, Date.now());
  if (!M) {
    return { quoteState: { status: "unavailable", label: "Indisponivel", price: NaN, actionable: false, analysisValid: false, triggerValid: false }, historical, splits, historyState: { status: "empty", usable: false, completed: [] }, technicalFresh: false, sma50: null, rsi: null, dayDropPct: NaN, latestVolume: NaN, avgVolume: NaN };
  }
  const now = Date.now();
  const quoteState = M.classifyQuote(quote, now);
  // Historico medido em pregoes; indicadores so sobre pregoes concluidos.
  const historyState = M.historyStatus(historical, now);
  const completed = historyState.completed || [];
  const volume = M.volumeStats(historical);
  return {
    quoteState,
    historical,
    splits,
    historyState,
    technicalFresh: historyState.usable === true,
    sma50: historyState.usable ? M.calculateSMA(completed, 50) : null,
    rsi: historyState.usable ? M.calculateRSI(completed, 14) : null,
    volatilityPct: historyState.usable && M.calculateVolatility ? M.calculateVolatility(completed, 60) : null,
    dayDropPct: M.dayChangePct(historical),
    latestVolume: volume.latestVolume,
    avgVolume: volume.avgVolume
  };
}

// Sem cotacao de mercado, valor atual e resultado ficam indefinidos (nunca o preco medio).
function calculatePnL(asset, currentPrice) {
  const invested = toNumber(asset.quantity) * toNumber(asset.avgPrice);
  const hasPrice = Number.isFinite(currentPrice) && currentPrice > 0;
  const current = hasPrice ? toNumber(asset.quantity) * currentPrice : NaN;
  const pnl = hasPrice ? current - invested : NaN;
  const pnlPct = hasPrice && invested > 0 ? (pnl / invested) * 100 : NaN;
  return { invested, current, pnl, pnlPct };
}

function calculateUpside(currentPrice, targetPrice) {
  const c = toNumber(currentPrice, NaN);
  const t = toNumber(targetPrice, NaN);
  if (!Number.isFinite(c) || c <= 0 || !Number.isFinite(t) || t <= 0) return null;
  return ((t - c) / c) * 100;
}

// Gatilhos da posicao. Puro (lib/signals.js): le a maxima do trailing, nao a grava.
// A maxima so e atualizada em updateAllData, com preco confiavel.
function detectAllPositionSignals(asset, context) {
  const S = window.Signals;
  if (!S) return [];
  const ticker = normalizeTicker(asset.ticker);
  return S.detectPositionSignals(asset, {
    ...context,
    priceActionable: context.priceActionable !== false,
    technicalFresh: context.technicalFresh === true,
    trailingHigh: reliableTrailingHigh(ticker)
  });
}

// Ativacao COMPROVADA: so trailingSince (gravado ao ligar o trailing). A inclusao do
// ativo (createdAt) e apenas presumida: serve de janela, mas nunca autoriza correcao
// automatica da maxima (poderia antecipar a saida).
function trailingSinceFor(asset) {
  if (asset?.trailingSince) return { since: asset.trailingSince, exact: true };
  return { since: asset?.createdAt || null, exact: false };
}

function isTrailingHighReliable(ticker) {
  const T = window.Trailing;
  if (!T) return false;
  return T.isTrailingReliable(state.trailingMeta[ticker], state.trailingHighs[ticker]);
}

// Maxima usada pelos gatilhos: NaN quando nao e confiavel (trailing nao dispara).
function reliableTrailingHigh(ticker) {
  return isTrailingHighReliable(ticker) ? toNumber(state.trailingHighs[ticker], NaN) : NaN;
}

function recordTrailingAudit(entry) {
  const at = new Date().toISOString();
  // id estavel: a trilha e unida entre dispositivos sem duplicar.
  state.trailingAudit.unshift({ ...entry, id: `${entry.ticker}|${at}|${entry.status}`, at });
  state.trailingAudit = state.trailingAudit.slice(0, 100);
}

// Valida (e corrige so com evidencia) a maxima guardada. Retorna true se mudou algo.
function validateTrailingForAsset(asset, market) {
  const T = window.Trailing;
  const ticker = normalizeTicker(asset.ticker);
  if (!T || !(toNumber(asset.trailingStop, NaN) > 0)) return false;
  const stored = state.trailingHighs[ticker];
  const meta = state.trailingMeta[ticker];
  if (meta && T.isTrailingReliable(meta, stored)) return false;

  const activation = trailingSinceFor(asset);
  const r = T.validateTrailingHigh({
    storedHigh: stored,
    avgPrice: asset.avgPrice,
    history: market.historical,
    splits: market.splits,
    since: activation.since,
    sinceExact: activation.exact,
    nowMs: Date.now()
  });
  if (r.status === "none") return false;
  const nowIso = new Date().toISOString();
  if (r.changed) {
    recordTrailingAudit({ ticker, from: Number.isFinite(toNumber(stored, NaN)) ? toNumber(stored, NaN) : null, to: r.high, status: r.status, reason: r.reason });
    state.trailingHighs[ticker] = r.high;
  }
  const prevMeta = state.trailingMeta[ticker];
  const nextValue = Number.isFinite(r.high) ? r.high : null;
  // updatedAt so muda quando o estado muda: revalidar sem mudanca nao "rejuvenesce"
  // uma validacao antiga (ela nao pode vencer uma correcao mais nova de outro aparelho).
  const sameState = prevMeta && prevMeta.status === r.status && prevMeta.value === nextValue;
  state.trailingMeta[ticker] = {
    status: r.status,
    value: nextValue,
    since: asset.trailingSince || null,
    updatedAt: sameState ? (prevMeta.updatedAt || prevMeta.checkedAt || nowIso) : nowIso,
    checkedAt: nowIso,
    reason: r.reason,
    suggestedHigh: Number.isFinite(r.suggestedHigh) ? r.suggestedHigh : null,
    // Correcao manual da mesma ativacao continua marcando o corte (ver cloudSync).
    correctedAt: prevMeta && (prevMeta.since ?? null) === (asset.trailingSince || null) ? (prevMeta.correctedAt ?? null) : null,
    // Origem da validacao e se a data de ativacao e comprovada ou presumida.
    origin: r.changed ? "correcao-historico" : "historico",
    activation: activation.exact ? "comprovada" : "presumida"
  };
  return true;
}

// Revisoes que so o usuario resolve (historico nao permite concluir).
function getTrailingReviews() {
  return state.portfolio
    .filter((asset) => toNumber(asset.trailingStop, NaN) > 0)
    .map((asset) => {
      const ticker = normalizeTicker(asset.ticker);
      const meta = state.trailingMeta[ticker];
      return { ticker, asset, meta, stored: toNumber(state.trailingHighs[ticker], NaN) };
    })
    // Toda maxima guardada que o motor nao considera confiavel vira revisao visivel
    // (inclusive sem validacao ainda ou alterada em outro aparelho): nunca pendencia oculta.
    .filter((item) => Number.isFinite(item.stored) && !isTrailingHighReliable(item.ticker));
}

function resolveTrailingReview(ticker, action) {
  const clean = normalizeTicker(ticker);
  const asset = state.portfolio.find((a) => normalizeTicker(a.ticker) === clean);
  const meta = state.trailingMeta[clean];
  const stored = toNumber(state.trailingHighs[clean], NaN);
  if (action === "use-history" && Number.isFinite(toNumber(meta?.suggestedHigh, NaN))) {
    const next = toNumber(meta.suggestedHigh, NaN);
    recordTrailingAudit({ ticker: clean, from: stored, to: next, status: "manual", reason: "usuario escolheu a maxima do historico" });
    state.trailingHighs[clean] = next;
    const at = new Date().toISOString();
    state.trailingMeta[clean] = { status: "manual", value: next, since: asset?.trailingSince || null, updatedAt: at, checkedAt: at, correctedAt: at, reason: "maxima do historico confirmada por voce", origin: "usuario" };
  } else if (action === "keep" && Number.isFinite(stored)) {
    recordTrailingAudit({ ticker: clean, from: stored, to: stored, status: "manual", reason: "usuario manteve a maxima guardada" });
    const at = new Date().toISOString();
    state.trailingMeta[clean] = { status: "manual", value: stored, since: asset?.trailingSince || null, updatedAt: at, checkedAt: at, correctedAt: at, reason: "maxima mantida por voce", origin: "usuario" };
  } else if (action === "restart") {
    recordTrailingAudit({ ticker: clean, from: Number.isFinite(stored) ? stored : null, to: null, status: "manual", reason: "usuario reiniciou o trailing pelo preco atual" });
    delete state.trailingHighs[clean];
    delete state.trailingMeta[clean];
    // Recomecar = nova ativacao: a maxima antiga nao volta por sincronizacao de outro aparelho.
    if (asset) {
      asset.trailingSince = new Date().toISOString();
      asset.updatedAt = asset.trailingSince;
      savePortfolio();
    }
  } else {
    return;
  }
  saveTrailingHighs();
  render();
}


function normalizeAnalystRecommendation(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return null;

  const normalized = raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\-_]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized || normalized === "-" || normalized.includes("indispon")) {
    return null;
  }

  if (
    normalized === "strong buy" ||
    normalized === "strongbuy" ||
    normalized === "buy" ||
    normalized === "outperform" ||
    normalized === "overweight" ||
    normalized === "compra forte" ||
    normalized === "compra"
  ) {
    return "COMPRAR";
  }

  if (
    normalized === "hold" ||
    normalized === "neutral" ||
    normalized === "market perform" ||
    normalized === "marketperform" ||
    normalized === "equal weight" ||
    normalized === "equalweight" ||
    normalized === "manter" ||
    normalized === "neutro" ||
    normalized === "neutra"
  ) {
    return "MANTER";
  }

  if (
    normalized === "reduce" ||
    normalized === "underweight" ||
    normalized === "reduzir"
  ) {
    return "REDUZIR";
  }

  if (
    normalized === "sell" ||
    normalized === "strong sell" ||
    normalized === "strongsell" ||
    normalized === "underperform" ||
    normalized === "venda" ||
    normalized === "vender"
  ) {
    return "VENDER";
  }

  return null;
}









// --- Opiniao dos analistas ----------------------------------------------------
// Sempre separada da sugestao do app: outro formato (contorno) e o mesmo rotulo de
// consenso em todas as telas (lib/consensus.js). Estados explicitos: atual,
// desatualizado (ultimo valor bom), sem cobertura (comum em FII) e falha na consulta.
// A data exibida e a da CONSULTA; a fonte nao informa a data de publicacao.

const CONSENSUS_TONE = { "COMPRA FORTE": "pos", COMPRA: "pos", MANTER: "neu", VENDA: "neg", "VENDA FORTE": "neg" };
const CONSENSUS_TEXT = { "COMPRA FORTE": "Compra forte", COMPRA: "Compra", MANTER: "Manter", VENDA: "Venda", "VENDA FORTE": "Venda forte" };

function analystConsensusOf(analyst) {
  const C = window.Consensus;
  if (!analyst || analyst.available !== true || !C || typeof C.computeConsensus !== "function") return null;
  const c = C.computeConsensus(analyst);
  return c && c.available ? c : null;
}

function analystCoverage(analyst) {
  if (!analyst) return "unknown";
  if (analyst.available === true) return analyst.stale ? "stale" : "ok";
  return analyst.coverage === "none" ? "none" : analyst.coverage === "failed" ? "failed" : "unknown";
}

function analystFetchedText(analyst) {
  return analyst?.fetchedAt ? `consultado em ${fmtDate(analyst.fetchedAt)}` : "";
}

const ANALYST_STATE = {
  none: { text: "Sem cobertura", title: "A fonte (Yahoo Finance) nao tem recomendacoes de analistas para este ativo. E comum em FIIs. Nao significa recomendacao neutra." },
  failed: { text: "Falha na consulta", title: "Nao foi possivel consultar os analistas agora. Nova tentativa automatica na proxima atualizacao." },
  unknown: { text: "Aguardando", title: "Consulta aos analistas ainda nao concluida." }
};

function distributionText(dist) {
  if (!dist) return "";
  const parts = [
    [dist.strongBuy, "compra forte"], [dist.buy, "compra"], [dist.hold, "manter"], [dist.sell, "venda"], [dist.strongSell, "venda forte"]
  ].filter(([n]) => toNumber(n, 0) > 0).map(([n, l]) => `${toNumber(n, 0)} ${l}`);
  return parts.join(" · ");
}

// Barra compacta da distribuicao (compra / manter / venda).
function distributionBar(dist) {
  if (!dist) return "";
  const buy = toNumber(dist.strongBuy, 0) + toNumber(dist.buy, 0);
  const hold = toNumber(dist.hold, 0);
  const sell = toNumber(dist.sell, 0) + toNumber(dist.strongSell, 0);
  const total = buy + hold + sell;
  if (!total) return "";
  const w = (n) => `${(n / total) * 100}%`;
  return `<span class="dist-bar" aria-hidden="true"><i class="d-buy" style="width:${w(buy)}"></i><i class="d-hold" style="width:${w(hold)}"></i><i class="d-sell" style="width:${w(sell)}"></i></span>`;
}

// Selo do consenso (contorno) + numero de analistas. Um so formato para todas as telas.
// --- Dicas (tooltips) -----------------------------------------------------------
// Um componente para todas as telas. Os selos registram o objeto real (resultado do
// motor ou dados dos analistas) por "tipo:ticker"; o conteudo e montado na hora, a
// partir da avaliacao individual do ativo. Mouse: ao passar. Toque: o primeiro toque
// mostra a dica (na nota, o segundo toque abre o painel).
const _tips = new Map();
function tipAttr(kind, ticker, data) {
  if (!data) return "";
  const key = `${kind}:${normalizeTicker(ticker) || "-"}`;
  _tips.set(key, data);
  return ` data-tip="${escapeHtml(key)}"`;
}

const tipList = (title, items, cls = "") => (items && items.length
  ? `<div class="tip-sec ${cls}"><span class="tip-k">${escapeHtml(title)}</span><ul>${items.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul></div>`
  : "");

const SCORE_SHORT = { consensus: "Consenso", upside: "Potencial", reliability: "Confiabilidade", trend: "Tendencia", volatility: "Volatilidade" };

function tipScoreHtml(r) {
  const s = r?.score;
  if (!s) return "";
  if (!Number.isFinite(s.value)) {
    return `<div class="tip-h"><strong>Sem nota</strong><span>${escapeHtml(r.ticker)}</span></div><p class="tip-p">${escapeHtml(s.reason)}</p>`;
  }
  const bars = s.components.map((c) => `<div class="tip-bar"><span>${SCORE_SHORT[c.key] || escapeHtml(c.label)} <em>${String(c.effectiveWeight ?? c.weight).replace(".", ",")}%</em></span><i><b style="width:${c.score}%"></b></i><strong>${c.score}</strong></div>`).join("");
  const limits = s.unavailable;
  return `
    <div class="tip-h"><strong class="tip-score score-${s.tone}">${s.value}<small>/100</small></strong><span>${s.partial ? `<b class="tip-partial">Parcial · ${s.criteria} de 5</b> ` : ""}${escapeHtml(s.label)} · ${escapeHtml(r.ticker)}</span></div>
    ${s.cap ? `<p class="tip-p tip-warn">Calculada ${s.raw}, limitada a ${s.cap.max}: ${escapeHtml(s.cap.why)}.</p>` : ""}
    <div class="tip-bars">${bars}</div>
    ${tipList("A favor", s.favorable.slice(0, 3), "pos")}
    ${tipList("Contra", s.contrary.filter((x) => !x.startsWith("Nota limitada")).slice(0, 3), "neg")}
    ${tipList("Limitacoes", limits, "warn")}
    <p class="tip-foot">Clique para ver detalhes · nao e probabilidade de lucro</p>`;
}

function tipDecisionHtml(r) {
  if (!r) return "";
  const d = r.decision === "DADOS INSUFICIENTES" ? "Sem dados" : (DECISION_META[r.decision]?.label || r.decision);
  const missing = r.data?.level !== "completa" && r.data?.missing?.length ? [`Faltam: ${r.data.missing.join("; ")}`] : [];
  return `
    <div class="tip-h"><strong>Sugestao do app: ${escapeHtml(d)}</strong><span>${escapeHtml(r.ticker)}</span></div>
    <p class="tip-p">${escapeHtml(r.headline)}</p>
    ${tipList("A favor", (r.favorable || []).slice(0, 2), "pos")}
    ${tipList("Contra", (r.contrary || []).slice(0, 2), "neg")}
    ${tipList("Pode mudar se", (r.conditions || []).slice(0, 1))}
    ${tipList("Dados", missing, "warn")}`;
}

function tipDividendLine(e, withPayment) {
  const dates = withPayment
    ? `com ${fmtIsoDay(e.dataCom)} · ${e.paymentDate ? `${e.paid ? "pago" : "pg"} ${fmtIsoDay(e.paymentDate)}` : "pagamento a definir"}`
    : `data ex ${fmtIsoDay(e.exDate)}`;
  const money = e.quantity > 0
    ? `${fmtNumber(e.quantity, 0)} x = ${fmtCurrency(e.gross)}${e.type === "JCP" ? ` (liq. ${fmtCurrency(e.net)})` : ""}`
    : "sem cotas na data com";
  return `<div class="tip-div"><span>${escapeHtml(B3_TYPE_TEXT[e.type] || e.type || "Provento")} · ${dates}</span><span>${fmtPerShare(e.rate ?? e.amount)}/cota</span><strong>${money}</strong></div>`;
}

function tipDividendHtml(d) {
  const warn = d.certain ? [] : ["Quantidade estimada: o ativo foi cadastrado depois da data com ou ha operacao sem data. Confira no extrato."];
  if (d.source === "yahoo") {
    return `
    <div class="tip-h"><strong>Proventos em ${escapeHtml(d.monthLabel)}</strong><span>${escapeHtml(d.ticker)}</span></div>
    <div class="tip-divs">${d.events.map((e) => tipDividendLine(e, false)).join("")}</div>
    ${d.monthGross > 0 ? `<p class="tip-p">Total estimado: <strong>${fmtCurrency(d.monthGross)}</strong> (bruto)</p>` : ""}
    ${tipList("Atencao", warn, "warn")}
    <p class="tip-foot">Sem dado da B3 para este ativo: Yahoo Finance, pela data ex e valor bruto por cota (sem data de pagamento nem separacao entre dividendo e JCP). Confirme no extrato da corretora.</p>`;
  }
  const up = d.upcoming.length
    ? `<p class="tip-sub">Anunciados, a receber</p><div class="tip-divs">${d.upcoming.map((e) => tipDividendLine(e, true)).join("")}</div>${d.upcomingNet > 0 ? `<p class="tip-p">A receber: <strong>${fmtCurrency(d.upcomingNet)}</strong> liquido</p>` : ""}`
    : "";
  return `
    <div class="tip-h"><strong>Proventos · ${escapeHtml(d.ticker)}</strong><span>B3</span></div>
    ${d.inMonth.length ? `<p class="tip-sub">Pagamento em ${escapeHtml(d.monthLabel)}</p><div class="tip-divs">${d.inMonth.map((e) => tipDividendLine(e, true)).join("")}</div><p class="tip-p">No mes: <strong>${fmtCurrency(d.monthNet)}</strong> liquido (${fmtCurrency(d.monthGross)} bruto)</p>` : `<p class="tip-p">Nenhum pagamento em ${escapeHtml(d.monthLabel)}.</p>`}
    ${up}
    ${tipList("Atencao", [...warn, ...(d.stale ? ["A B3 nao respondeu na ultima consulta: mostrando o resultado anterior."] : [])], "warn")}
    <p class="tip-foot">B3 (empresas listadas)${d.fetchedAt ? `, consultado em ${escapeHtml(fmtDate(d.fetchedAt))}` : ""}. Liquido: JCP com 15% de IR retido (pessoa fisica); dividendo e rendimento de FII sem retencao na faixa comum. Cotas com direito pelas suas operacoes registradas ate a data com. Confira no informe de rendimentos.</p>`;
}

function tipTrendHtml(a) {
  const tr = window.Consensus?.consensusTrend ? window.Consensus.consensusTrend(a?.trendHistory) : null;
  if (!tr) return "";
  const dist = (t) => [["strongBuy", "compra forte"], ["buy", "compra"], ["hold", "manter"], ["sell", "venda"], ["strongSell", "venda forte"]]
    .filter(([k]) => toNumber(t[k], 0) > 0).map(([k, l]) => `${toNumber(t[k], 0)} ${l}`).join(", ");
  const word = tr.direction === "up" ? "melhorando" : tr.direction === "down" ? "piorando" : "estavel";
  const cls = tr.direction === "up" ? "pos" : tr.direction === "down" ? "neg" : "";
  return `<div class="tip-sec ${cls}"><b>Ultimos ${tr.months} meses: ${word}</b><ul><li>Ha ${tr.months} meses: ${escapeHtml(dist(tr.from))}</li><li>Hoje: ${escapeHtml(dist(tr.to))}</li></ul></div>`;
}

function tipConsensusHtml(a) {
  const cov = analystCoverage(a);
  const c = analystConsensusOf(a);
  const tk = escapeHtml(normalizeTicker(a?.ticker));
  if (!c) {
    const st = ANALYST_STATE[cov === "ok" || cov === "stale" ? "unknown" : cov] || ANALYST_STATE.unknown;
    return `<div class="tip-h"><strong>Analistas: ${escapeHtml(st.text)}</strong><span>${tk}</span></div><p class="tip-p">${escapeHtml(st.title)}</p>${a?.fetchedAt ? `<p class="tip-foot">${escapeHtml(analystFetchedText(a))}</p>` : ""}`;
  }
  const dist = a.distribution || {};
  const parts = [["strongBuy", "compra forte", "sb"], ["buy", "compra", "b"], ["hold", "manter", "h"], ["sell", "venda", "s"], ["strongSell", "venda forte", "ss"]]
    .map(([k, l, cls]) => ({ n: toNumber(dist[k], 0), l, cls }))
    .filter((p) => p.n > 0);
  const total = parts.reduce((x, p) => x + p.n, 0);
  const n = Math.round(toNumber(a.analystsCount, 0) || total);
  const stack = total
    ? `<div class="tip-stack">${parts.map((p) => `<i class="d-${p.cls}" style="width:${(p.n / total) * 100}%"></i>`).join("")}</div>
       <div class="tip-legend">${parts.map((p) => `<span><i class="d-${p.cls}"></i>${p.n} ${p.l}</span>`).join("")}</div>`
    : '<p class="tip-p">Distribuicao das recomendacoes nao informada pela fonte.</p>';
  const tm = toNumber(a.targetMean, NaN);
  const lo = toNumber(a.targetMin, NaN);
  const hi = toNumber(a.targetMax, NaN);
  return `
    <div class="tip-h"><strong>Consenso: ${escapeHtml(CONSENSUS_TEXT[c.label] || c.label)}</strong><span>${n} analista(s) · ${tk}</span></div>
    ${stack}
    ${Number.isFinite(tm) ? `<p class="tip-p">Preco-alvo medio ${fmtCurrency(tm)}${Number.isFinite(lo) && Number.isFinite(hi) ? ` (de ${fmtCurrency(lo)} a ${fmtCurrency(hi)})` : ""}</p>` : ""}
    ${tipTrendHtml(a)}
    ${cov === "stale" ? '<p class="tip-p tip-warn">Desatualizado: a ultima consulta falhou; mostrando o valor anterior.</p>' : ""}
    <p class="tip-foot">${escapeHtml(a.fetchedAt ? `Yahoo Finance, ${analystFetchedText(a)} (data da consulta, nao da publicacao)` : "Yahoo Finance")}</p>`;
}

function tipHtmlFor(key) {
  const data = _tips.get(key);
  if (!data) return "";
  const kind = key.split(":")[0];
  if (kind === "score") return tipScoreHtml(data);
  if (kind === "decision") return tipDecisionHtml(data);
  if (kind === "consensus") return tipConsensusHtml(data);
  if (kind === "dividend") return tipDividendHtml(data);
  if (kind === "received") return tipReceivedHtml(data);
  return "";
}

let _tipEl = null;
let _tipTarget = null;
let _tipTimer = null;
let _tipTouchArmed = null;
let _lastPointerTouch = false;

function showTip(target) {
  const html = tipHtmlFor(target.getAttribute("data-tip"));
  if (!html) return;
  if (!_tipEl) {
    _tipEl = document.createElement("div");
    _tipEl.className = "tip-layer";
    _tipEl.setAttribute("role", "tooltip");
    _tipEl.id = "tipLayer";
    document.body.appendChild(_tipEl);
  }
  _tipEl.innerHTML = html;
  _tipEl.classList.add("open");
  if (_tipTarget && _tipTarget !== target) _tipTarget.removeAttribute("aria-describedby");
  _tipTarget = target;
  target.setAttribute("aria-describedby", "tipLayer");
  const r = target.getBoundingClientRect();
  const w = _tipEl.offsetWidth;
  const h = _tipEl.offsetHeight;
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), vw - w - 8);
  let top = r.bottom + 8;
  if (top + h > vh - 8 && r.top - h - 8 > 8) top = r.top - h - 8;
  if (top + h > vh - 8) top = Math.max(8, vh - h - 8);
  _tipEl.style.left = `${Math.round(left)}px`;
  _tipEl.style.top = `${Math.round(top)}px`;
}

function hideTip() {
  clearTimeout(_tipTimer);
  if (_tipTarget) _tipTarget.removeAttribute("aria-describedby");
  _tipTarget = null;
  _tipTouchArmed = null;
  if (_tipEl) _tipEl.classList.remove("open");
}

function initTips() {
  document.addEventListener("pointerdown", (event) => { _lastPointerTouch = event.pointerType === "touch"; }, true);
  document.addEventListener("mouseover", (event) => {
    if (_lastPointerTouch) return;
    const t = event.target.closest?.("[data-tip]");
    if (!t || t === _tipTarget) return;
    clearTimeout(_tipTimer);
    _tipTimer = setTimeout(() => showTip(t), 120);
  });
  document.addEventListener("mouseout", (event) => {
    if (_lastPointerTouch) return;
    const t = event.target.closest?.("[data-tip]");
    if (!t || (event.relatedTarget && t.contains(event.relatedTarget))) return;
    hideTip();
  });
  document.addEventListener("focusin", (event) => {
    if (_lastPointerTouch) return;
    const t = event.target.closest?.("[data-tip]");
    if (t) showTip(t);
  });
  document.addEventListener("focusout", () => { if (!_tipTouchArmed) hideTip(); });
  // Toque: 1o toque mostra a dica e segura a acao; 2o toque no mesmo item segue normal.
  document.addEventListener("click", (event) => {
    if (!_lastPointerTouch) return;
    const t = event.target.closest?.("[data-tip]");
    if (!t) { if (!event.target.closest?.(".tip-layer")) hideTip(); return; }
    if (_tipTouchArmed === t) { hideTip(); return; }
    event.preventDefault();
    event.stopImmediatePropagation();
    showTip(t);
    _tipTouchArmed = t;
  }, true);
  window.addEventListener("scroll", () => { if (!_tipTouchArmed) hideTip(); }, true);
  window.addEventListener("resize", hideTip);
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") hideTip(); });
}

function consensusBadge(analyst, { withCount = true } = {}) {
  const cov = analystCoverage(analyst);
  const c = analystConsensusOf(analyst);
  const tip = tipAttr("consensus", analyst?.ticker, analyst);
  if (!c) {
    const st = ANALYST_STATE[cov === "ok" || cov === "stale" ? "unknown" : cov] || ANALYST_STATE.unknown;
    return `<span class="rec rec-na"${tip}>${escapeHtml(st.text)}</span>`;
  }
  const n = Math.round(toNumber(analyst.analystsCount, 0) || toNumber(c.components?.distTotal, 0));
  const tr = window.Consensus?.consensusTrend ? window.Consensus.consensusTrend(analyst.trendHistory) : null;
  const arrow = tr && tr.direction !== "flat" ? `<span class="rec-trend ${tr.direction}"${tip} aria-label="Consenso ${tr.direction === "up" ? "melhorando" : "piorando"} em ${tr.months} meses">${tr.direction === "up" ? "&uarr;" : "&darr;"}</span>` : "";
  return `<span class="rec rec-${CONSENSUS_TONE[c.label] || "neu"}${cov === "stale" ? " rec-stale" : ""}"${tip}>${escapeHtml(CONSENSUS_TEXT[c.label] || c.label)}</span>${withCount && n ? `<span class="rec-n">${n} anal.</span>` : ""}${arrow}${cov === "stale" ? '<span class="rec-flag" title="A ultima consulta falhou; mostrando o valor anterior">desatualizado</span>' : ""}`;
}

// Potencial ate o preco-alvo medio (so com alvo e preco validos).
function upsideCell(upside, analyst) {
  if (!Number.isFinite(upside)) return '<td class="muted-text">-</td>';
  const target = toNumber(analyst?.targetMean, NaN);
  const title = Number.isFinite(target) ? `Preco-alvo medio ${fmtCurrency(target)}` : "";
  return `<td class="${upside >= 0 ? "positive" : "negative"}" title="${escapeHtml(title)}">${fmtPct(upside)}</td>`;
}

// Bloco completo para o painel de analise.
function analystSection(analyst, price) {
  const cov = analystCoverage(analyst);
  const c = analystConsensusOf(analyst);
  if (!c) {
    const st = ANALYST_STATE[cov === "ok" || cov === "stale" ? "unknown" : cov] || ANALYST_STATE.unknown;
    return `<section class="analyst-box"><h4>Opiniao dos analistas</h4><p><span class="rec rec-na">${escapeHtml(st.text)}</span></p><p class="muted-text">${escapeHtml(st.title)}</p></section>`;
  }
  const target = toNumber(analyst.targetMean, NaN);
  const low = toNumber(analyst.targetMin, NaN);
  const high = toNumber(analyst.targetMax, NaN);
  const upside = Number.isFinite(target) && Number.isFinite(price) && price > 0 ? (target / price - 1) * 100 : NaN;
  const n = Math.round(toNumber(analyst.analystsCount, 0) || toNumber(c.components?.distTotal, 0));
  return `
    <section class="analyst-box">
      <h4>Opiniao dos analistas</h4>
      <div class="analyst-head">${consensusBadge(analyst, { withCount: false })}<span>${n} analista(s)</span></div>
      ${analyst.distribution ? `<div class="analyst-dist">${distributionBar(analyst.distribution)}<span class="muted-text">${escapeHtml(distributionText(analyst.distribution) || "-")}</span></div>` : ""}
      <dl class="analyst-grid">
        <div><dt>Preco-alvo medio</dt><dd>${fmtCurrency(target)}</dd></div>
        <div><dt>Faixa dos alvos</dt><dd>${Number.isFinite(low) || Number.isFinite(high) ? `${fmtCurrency(low)} a ${fmtCurrency(high)}` : "-"}</dd></div>
        <div><dt>Potencial</dt><dd class="${Number.isFinite(upside) ? (upside >= 0 ? "positive" : "negative") : ""}">${fmtPct(upside)}</dd></div>
      </dl>
      <p class="muted-text">${analyst.fetchedAt ? `Consulta: ${fmtDate(analyst.fetchedAt)}` : "Consulta: horario nao informado"}${cov === "stale" ? " (desatualizado: a ultima consulta falhou)" : ""}. A fonte nao informa quando cada recomendacao foi publicada.</p>
    </section>`;
}

function alertPriorityBadge(priority) {
  if (priority === "alta") return '<span class="badge high">ALTA</span>';
  if (priority === "media") return '<span class="badge mid">MEDIA</span>';
  return '<span class="badge low">BAIXA</span>';
}


function promptNumber(message, defaultValue = "") {
  const raw = window.prompt(message, defaultValue);
  if (raw === null) return null;
  const normalized = String(raw).trim().replace(",", ".");
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    return NaN;
  }
  return parsed;
}






async function fetchJson(url, options = {}) {
  const targetUrl = String(url || "");
  if (targetUrl.includes("brapi.dev")) {
    throw new Error("fonte brapi desativada");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });

    if (!response.ok) {
      let details = "";

      try {
        const text = await response.text();
        if (text) {
          const parsed = parseJsonSafe(text, null);
          details = typeof parsed?.error === "string" && parsed.error
            ? parsed.error
            : text;
        }
      } catch {
        details = "";
      }

      throw new Error(details ? `${response.status} ${details}` : `${response.status} ${response.statusText}`);
    }

    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

async function checkApiHealth() {
  try {
    const payload = await fetchApiJson("/api/health");
    state.apiHealth.status = payload?.status === "ok" ? "ok" : "error";
    state.apiHealth.message = payload?.status === "ok" ? "" : "resposta invalida";
    // null = backend does not report it (or no cloud database configured).
    state.apiHealth.cloudReachable = typeof payload?.cloudReachable === "boolean" ? payload.cloudReachable : null;
    // Historico de decisoes na nuvem: so quando o backend declara a tabela ativa.
    state.apiHealth.decisionHistory = payload?.decisionHistory === true;
    // Rotina diaria do servidor (app fechado): atrasos e falhas aparecem na linha de status.
    state.apiHealth.dailyEval = payload?.dailyEval && typeof payload.dailyEval === "object" ? payload.dailyEval : null;
  } catch (error) {
    state.apiHealth.cloudReachable = null;
    state.apiHealth.status = "error";
    state.apiHealth.message = String(error?.message || "falha ao conectar")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80);
  }
}

const ASSET_TYPE_LABEL = { acao: "acao", unit: "unit", bdr: "BDR", fii: "FII", etf: "ETF" };
const INACTIVE_REGISTRY = new Set(["encerrado", "sem-registro-atual"]);

// Complemento do nome na busca: tipo (so com evidencia) e codigo inativo com sucessor.
function searchItemTag(item) {
  if (INACTIVE_REGISTRY.has(item.status)) {
    return ` · codigo inativo${item.successors?.length ? ` (atual: ${item.successors.join(", ")})` : ""}`;
  }
  return ASSET_TYPE_LABEL[item.type] ? ` · ${ASSET_TYPE_LABEL[item.type]}` : "";
}

// F2A: cadastro dos ativos acompanhados (uma chamada para carteira + watchlist + Top 10).
async function refreshAssetInfo(tickers) {
  const list = [...new Set(tickers.map(normalizeTicker).filter(Boolean))].sort().slice(0, 60);
  const key = list.join(",");
  if (!list.length || (key === state.assetInfo.key && Date.now() - state.assetInfo.at < 6 * 3600000)) return;
  try {
    const payload = await fetchApiJson(`/api/assets/info?tickers=${encodeURIComponent(key)}`);
    const map = new Map();
    for (const a of Array.isArray(payload?.assets) ? payload.assets : []) map.set(normalizeTicker(a.ticker), a);
    state.assetInfo = { at: Date.now(), key, map };
  } catch {
    // Sem cadastro: nenhuma decisao muda (ausencia nao e evidencia).
  }
}

// Mesma regra do servidor (server/assetCatalog.js registryInput).
function registryFor(ticker) {
  const a = state.assetInfo.map.get(normalizeTicker(ticker));
  if (!a || a.stale || !INACTIVE_REGISTRY.has(a.status)) return null;
  return { status: a.status, successors: a.successors || [], note: a.note || null, referenceDate: a.referenceDate || null };
}

async function searchMarket(query) {
  const term = String(query || "").trim();
  if (term.length < 2) {
    return [];
  }

  const key = term.toLowerCase();
  const hit = state.marketSearchCache.get(key);
  if (hit && Date.now() - hit.fetchedAt < 120000) {
    return hit.data;
  }

  try {
    const payload = await fetchApiJson(`/api/market/search?q=${encodeURIComponent(term)}`);
    const results = Array.isArray(payload?.results) ? payload.results : [];
    const normalized = results
      .map((item) => ({
        ticker: normalizeTicker(item.ticker),
        name: String(item.name || "").trim(),
        type: String(item.type || ""),
        status: String(item.status || ""),
        successors: Array.isArray(item.successors) ? item.successors.map(normalizeTicker).filter(Boolean) : []
      }))
      .filter((item) => item.ticker && item.name)
      .slice(0, 12);

    state.marketSearchCache.set(key, {
      fetchedAt: Date.now(),
      data: normalized
    });

    return normalized;
  } catch {
    return [];
  }
}

function attachStockAutocomplete(form, { nameFieldName = "name", tickerFieldName = "ticker" } = {}) {
  if (!form) return;

  const nameInput = form.querySelector(`input[name="${nameFieldName}"]`);
  const tickerInput = form.querySelector(`input[name="${tickerFieldName}"]`);
  if (!nameInput || !tickerInput) return;

  // Remove datalist remnants
  nameInput.removeAttribute("list");
  tickerInput.removeAttribute("list");
  nameInput.setAttribute("autocomplete", "off");
  tickerInput.setAttribute("autocomplete", "off");

  // Wrap name input for positioning dropdown
  let wrap = nameInput.parentElement;
  if (!wrap.classList.contains("autocomplete-wrap")) {
    const div = document.createElement("div");
    div.className = "autocomplete-wrap";
    nameInput.parentNode.insertBefore(div, nameInput);
    div.appendChild(nameInput);
    wrap = div;
  }

  // Also wrap ticker input for its own dropdown
  let tickerWrap = tickerInput.parentElement;
  if (!tickerWrap.classList.contains("autocomplete-wrap")) {
    const divT = document.createElement("div");
    divT.className = "autocomplete-wrap";
    tickerInput.parentNode.insertBefore(divT, tickerInput);
    divT.appendChild(tickerInput);
    tickerWrap = divT;
  }

  // Remove previous dropdowns if re-attaching
  const prev = wrap.querySelector(".autocomplete-dropdown");
  if (prev) prev.remove();
  const prevT = tickerWrap.querySelector(".autocomplete-dropdown");
  if (prevT) prevT.remove();

  const dropdown = document.createElement("ul");
  dropdown.className = "autocomplete-dropdown";
  wrap.appendChild(dropdown);

  const dropdownTicker = document.createElement("ul");
  dropdownTicker.className = "autocomplete-dropdown";
  tickerWrap.appendChild(dropdownTicker);

  let suggestions = [];
  let activeIndex = -1;

  let activeDropdown = dropdown;

  const closeDrop = () => {
    dropdown.style.display = "none";
    dropdownTicker.style.display = "none";
    activeIndex = -1;
  };

  const renderList = (items, targetDrop) => {
    const d = targetDrop || activeDropdown;
    if (d === dropdown) dropdownTicker.style.display = "none";
    else dropdown.style.display = "none";
    if (!items.length) {
      d.style.display = "none";
      return;
    }
    d.innerHTML = items
      .map(
        (item, i) =>
          `<li class="autocomplete-item" data-index="${i}">
            <span class="ac-ticker">${escapeHtml(item.ticker)}</span>
            <span class="ac-name">${escapeHtml(item.name)}${escapeHtml(searchItemTag(item))}</span>
          </li>`
      )
      .join("");
    d.style.display = "block";
  };

  const selectItem = (item) => {
    nameInput.value = item.name;
    tickerInput.value = item.ticker;
    closeDrop();
  };

  const filterFallback = (query) => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return B3_FALLBACK.filter(
      (item) =>
        item.ticker.toLowerCase().startsWith(q) ||
        item.ticker.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q)
    ).slice(0, 10);
  };

  const searchAndRender = debounce(async (value, targetDrop) => {
    const term = value.trim();
    if (term.length < 2) {
      closeDrop();
      return;
    }

    // Show local fallback immediately
    const fallback = filterFallback(term);
    if (fallback.length) {
      suggestions = fallback;
      renderList(fallback, targetDrop);
    }

    // Then try backend and replace if got results
    const fresh = await searchMarket(term);
    if (fresh.length) {
      suggestions = fresh;
      renderList(fresh, targetDrop);
    }
  }, 260);

  nameInput.addEventListener("input", () => {
    activeIndex = -1;
    activeDropdown = dropdown;
    searchAndRender(nameInput.value, dropdown);
  });

  tickerInput.addEventListener("input", () => {
    activeIndex = -1;
    activeDropdown = dropdownTicker;
    searchAndRender(tickerInput.value, dropdownTicker);
  });

  const handleKeydown = (e, currentDrop) => {
    const items = currentDrop.querySelectorAll(".autocomplete-item");
    if (!items.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      activeIndex = Math.min(activeIndex + 1, items.length - 1);
      items.forEach((li, i) => li.classList.toggle("active", i === activeIndex));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      activeIndex = Math.max(activeIndex - 1, 0);
      items.forEach((li, i) => li.classList.toggle("active", i === activeIndex));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      const selected = suggestions[activeIndex];
      if (selected) selectItem(selected);
    } else if (e.key === "Escape") {
      closeDrop();
    }
  };

  nameInput.addEventListener("keydown", (e) => handleKeydown(e, dropdown));
  tickerInput.addEventListener("keydown", (e) => handleKeydown(e, dropdownTicker));

  const attachClick = (d) => {
    d.addEventListener("mousedown", (e) => {
      e.preventDefault();
      const li = e.target.closest(".autocomplete-item");
      if (!li) return;
      const idx = Number(li.dataset.index);
      const selected = suggestions[idx];
      if (selected) selectItem(selected);
    });
  };
  attachClick(dropdown);
  attachClick(dropdownTicker);

  nameInput.addEventListener("blur", () => { setTimeout(closeDrop, 150); });
  tickerInput.addEventListener("blur", () => { setTimeout(closeDrop, 150); });
}

async function fetchStockPrice(ticker) {
  const cleanTicker = normalizeTicker(ticker);
  const cache = state.quoteCache.get(cleanTicker);
  if (cache && Date.now() - cache.fetchedAt < 20000) {
    return cache.data;
  }
  const staleCacheData = cache?.data;

  try {
    const payload = await fetchApiJson(`/api/market/quote/${encodeURIComponent(cleanTicker)}`);
    // A idade e julgada por MarketData.classifyQuote (calendario da B3), nao aqui.
    const data = window.Evaluation.quoteFromApi({ ...payload?.quote, ticker: cleanTicker }, "backend");
    if (!data) {
      throw new Error("cotacao backend invalida");
    }

    state.quoteCache.set(cleanTicker, { data, fetchedAt: Date.now() });
    return data;
  } catch {
    // fallback below
  }

  if (staleCacheData && Number.isFinite(toNumber(staleCacheData.price, NaN)) && toNumber(staleCacheData.price, 0) > 0) {
    return {
      ...staleCacheData,
      source: `${staleCacheData.source || "cache"}-stale`
    };
  }

  return {
    ticker: cleanTicker,
    name: cleanTicker,
    price: NaN,
    variationPct: 0,
    source: "unavailable"
  };
}

async function prefetchQuotesBatch(tickers) {
  const normalized = [...new Set((Array.isArray(tickers) ? tickers : []).map((ticker) => normalizeTicker(ticker)).filter(Boolean))];

  if (normalized.length === 0) {
    return;
  }

  try {
    const payload = await fetchApiJson(`/api/market/quotes?tickers=${encodeURIComponent(normalized.join(","))}`);
    const quotes = Array.isArray(payload?.quotes) ? payload.quotes : [];

    for (const quote of quotes) {
      const data = window.Evaluation.quoteFromApi(quote, "backend-batch");
      if (data) state.quoteCache.set(data.ticker, { data, fetchedAt: Date.now() });
    }
  } catch {
    // keep per-ticker fallback flow when batch endpoint is unavailable
  }
}

// Historico diario so muda quando um pregao termina: reaproveita o cache ate o
// fechamento seguinte (+20 min de atraso da fonte). Falha: mantem o que ja tinha e
// tenta de novo com espera crescente (1, 2, 4... ate 30 min), sem pedir nada ao usuario.
function historicalCacheFresh(cache, nowMs = Date.now()) {
  if (!cache) return false;
  const age = nowMs - cache.fetchedAt;
  if (cache.failedAt && nowMs - cache.failedAt < (cache.retryMs || 60000)) return true;
  if (!Array.isArray(cache.data) || !cache.data.length) return false;
  if (age < 10 * 60000) return true;
  const C = window.B3Calendar;
  const last = C ? C.lastCompletedSession(nowMs) : null;
  return Boolean(last && cache.fetchedAt >= last.closeMs + 20 * 60000);
}

function markHistoricalFailure(cleanTicker) {
  const prev = state.historicalCache.get(cleanTicker);
  const retryMs = Math.min(30 * 60000, Math.max(60000, (prev?.retryMs || 30000) * 2));
  state.historicalCache.set(cleanTicker, { data: prev?.data || [], splits: prev?.splits || [], dividends: prev?.dividends || [], fetchedAt: prev?.fetchedAt || 0, failedAt: Date.now(), retryMs });
  return prev?.data || [];
}

async function fetchHistoricalData(ticker) {
  const cleanTicker = normalizeTicker(ticker);
  const cache = state.historicalCache.get(cleanTicker);
  if (historicalCacheFresh(cache)) {
    return cache.data;
  }

  try {
    const backend = await fetchApiJson(`/api/market/history/${encodeURIComponent(cleanTicker)}?range=6mo&interval=1d`);
    const prices = Array.isArray(backend?.prices) ? backend.prices : [];
    const splits = Array.isArray(backend?.splits) ? backend.splits : [];
    const dividends = Array.isArray(backend?.dividends) ? backend.dividends : [];
    if (!prices.length) throw new Error("historico vazio");
    state.historicalCache.set(cleanTicker, { data: prices, splits, dividends, fetchedAt: Date.now() });
    return prices;
  } catch {
    // fallback below
  }

  try {
    const yahooSymbol = toYahooTicker(cleanTicker);
    const chart = await fetchJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?range=6mo&interval=1d&events=div,split`);
    const result = chart?.chart?.result?.[0];
    const ts = Array.isArray(result?.timestamp) ? result.timestamp : [];
    const quotes = result?.indicators?.quote?.[0] || {};
    const closes = Array.isArray(quotes.close) ? quotes.close : [];
    const volumes = Array.isArray(quotes.volume) ? quotes.volume : [];
    const highs = Array.isArray(quotes.high) ? quotes.high : [];

    // Volume/maxima ausentes ficam ausentes (NaN), nunca 0.
    const prices = ts
      .map((unix, index) => ({
        date: new Date(unix * 1000).toISOString(),
        close: toNumber(closes[index], NaN),
        high: toNumber(highs[index], NaN),
        volume: toNumber(volumes[index], NaN)
      }))
      .filter((x) => Number.isFinite(x.close) && x.close > 0);
    const rawSplits = result?.events?.splits && typeof result.events.splits === "object" ? Object.values(result.events.splits) : [];
    const splits = rawSplits
      .map((e) => ({ date: new Date(toNumber(e?.date, 0) * 1000).toISOString(), numerator: toNumber(e?.numerator, NaN), denominator: toNumber(e?.denominator, NaN) }))
      .filter((e) => e.numerator > 0 && e.denominator > 0);
    const rawDividends = result?.events?.dividends && typeof result.events.dividends === "object" ? Object.values(result.events.dividends) : [];
    const dividends = rawDividends
      .map((e) => ({ date: new Date(toNumber(e?.date, 0) * 1000).toISOString(), amount: toNumber(e?.amount, NaN) }))
      .filter((e) => e.amount > 0);

    if (!prices.length) throw new Error("historico vazio");
    state.historicalCache.set(cleanTicker, { data: prices, splits, dividends, fetchedAt: Date.now() });
    return prices;
  } catch {
    return markHistoricalFailure(cleanTicker);
  }
}

// Proventos pela B3 (via API): 6 h com resultado; falha tenta de novo em 30 min e
// mantem o ultimo resultado bom. Sem dado da B3 o app usa o Yahoo (data ex).
const B3_DIV_OK_MS = 6 * 3600000;
const B3_DIV_RETRY_MS = 30 * 60000;
async function fetchB3Dividends(ticker) {
  const t = normalizeTicker(ticker);
  const c = state.b3DividendCache.get(t);
  if (c && Date.now() - c.at < B3_DIV_OK_MS) return c.data;
  try {
    const data = await fetchApiJson(`/api/market/dividends/${encodeURIComponent(t)}`);
    if (data?.failed && c?.data?.available) {
      state.b3DividendCache.set(t, { data: { ...c.data, stale: true }, at: Date.now() - B3_DIV_OK_MS + B3_DIV_RETRY_MS });
      return c.data;
    }
    state.b3DividendCache.set(t, { data, at: data?.failed ? Date.now() - B3_DIV_OK_MS + B3_DIV_RETRY_MS : Date.now() });
    return data;
  } catch {
    state.b3DividendCache.set(t, { data: c?.data?.available ? { ...c.data, stale: true } : { available: false, failed: true, items: [] }, at: Date.now() - B3_DIV_OK_MS + B3_DIV_RETRY_MS });
    return null;
  }
}

// Opiniao dos analistas pela API (o navegador nao consulta o Yahoo direto: era
// bloqueado e so gerava requisicoes inuteis). Falha de comunicacao vira estado
// "failed" (nova tentativa em 60 s); sem cobertura e consulta ok ficam 4 min.
async function fetchAnalystData(ticker) {
  const cleanTicker = normalizeTicker(ticker);
  const cache = state.analystCache.get(cleanTicker);
  const ttl = cache?.data?.coverage === "failed" ? 60000 : 240000;
  if (cache && Date.now() - cache.fetchedAt < ttl) {
    return cache.data;
  }

  let data;
  try {
    const analystBase = String(state.settings.backendAnalystEndpoint || "/api/market/analyst").trim();
    const endpoint = isAbsoluteHttpUrl(analystBase)
      ? `${analystBase.replace(/\/$/, "")}/${encodeURIComponent(cleanTicker)}`
      : `${normalizeApiPath(analystBase)}/${encodeURIComponent(cleanTicker)}`;
    const payload = await fetchApiJson(endpoint);
    data = window.Evaluation.analystFromApi(payload, cleanTicker);
  } catch {
    // Mantem o ultimo valor bom desta sessao, marcado como desatualizado (nunca como atual).
    const prev = cache?.data;
    data = prev && prev.available
      ? { ...prev, stale: true, coverage: "stale" }
      : window.Evaluation.analystUnavailable(cleanTicker, "failed");
  }
  state.analystCache.set(cleanTicker, { data, fetchedAt: Date.now() });
  return data;
}

async function fetchTop10Analysts() {
  try {
    const top10Base = String(state.settings.backendTop10Endpoint || "/api/market/top10-analysts").trim();
    const endpoint = isAbsoluteHttpUrl(top10Base)
      ? top10Base
      : normalizeApiPath(top10Base);
    const payload = await fetchApiJson(endpoint);
    const list = Array.isArray(payload?.items) ? payload.items.slice(0, 10) : [];

    state.top10 = list.map((item, index) => ({
      rank: index + 1,
      ticker: normalizeTicker(item.ticker),
      company: item.company || normalizeTicker(item.ticker),
      currentPrice: toNumber(item.currentPrice, NaN),
      targetMean: toNumber(item.targetMean, NaN),
      targetMax: toNumber(item.targetMax, NaN),
      recommendation: item.recommendation || "-",
      analystsCount: toNumber(item.analystsCount, 0)
    }));

    state.top10Message = "";
    return;
  } catch {
    state.top10 = [];
    state.top10Message = "Top 10 de analistas indisponivel no modo local. Estrutura pronta para backend/API.";
  }
}

// Alertas: varios por ativo, deduplicados por (ativo, tipo), com historico
// (lib/alerts.js). Notifica so quando o alerta e novo ou subiu de prioridade.
function addAlert({ ticker, type, message, priority = "media", origin }) {
  const cleanTicker = normalizeTicker(ticker);
  if (!cleanTicker) return;
  if (state.dismissedTickers[cleanTicker]) return;
  const A = window.Alerts;
  if (!A) return;

  const result = A.upsertAlert(state.alerts, { ticker: cleanTicker, type, message, priority, origin }, new Date().toISOString(), uid);
  state.alerts = A.pruneAlerts(result.alerts);
  saveAlerts();
  if (result.notify && result.alert) {
    maybeNotifySellTarget(result.alert);
  }
}

// Fecha o ciclo de alertas automaticos de um ativo da carteira.
function reconcileTickerAlerts(ticker, firedTypes, dataActionable) {
  const A = window.Alerts;
  if (!A) return;
  const next = A.reconcileAutoAlerts(state.alerts, { ticker, firedTypes, dataActionable }, new Date().toISOString());
  const changed = next.some((alert, i) => alert !== state.alerts[i]);
  if (changed) {
    state.alerts = A.pruneAlerts(next);
    saveAlerts();
  }
}

function getActiveAlerts() {
  const A = window.Alerts;
  return A ? state.alerts.filter(A.isActiveAlert) : state.alerts;
}

function maybeNotifySellTarget(alert) {
  if (!state.settings.notifySellTarget) return;
  if (typeof Notification === "undefined") return;

  const type = String(alert?.type || "").toLowerCase();
  if (type !== SELL_SIGNAL_TYPES.TARGET.toLowerCase()) return;
  if (Notification.permission !== "granted") return;

  const ticker = normalizeTicker(alert?.ticker);
  const quote = state.quoteCache.get(ticker)?.data || {};
  const currentPrice = fmtCurrency(toNumber(quote.price, NaN));

  new Notification(`Alerta de venda: ${ticker}`, {
    body: `${alert.message} | Preco atual: ${currentPrice}`,
    tag: `sell-target-${ticker}`
  });
}

async function ensureNotificationPermissionPrompt() {
  if (!state.settings.notifySellTarget) return;
  if (typeof Notification === "undefined") return;
  if (Notification.permission !== "default") return;

  const alreadyPrompted = localStorage.getItem(STORAGE_KEYS.notifyPromptShown) === "1";
  if (alreadyPrompted) return;

  const wants = window.confirm(
    "Deseja ativar notificacoes do navegador para avisos de venda?\n\n" +
    "Ao aceitar, o app vai pedir permissao de notificacao no Windows/navegador."
  );

  localStorage.setItem(STORAGE_KEYS.notifyPromptShown, "1");
  if (!wants) return;

  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      window.alert(
        "Notificacoes nao foram ativadas. Para receber avisos, libere notificacoes para este site no navegador e no Windows."
      );
    }
  } catch {
    // ignore permission errors
  }
}

// Antes criava um lembrete "TICKER: monitorar" para cada ativo cadastrado.
// Os alertas agora vem de gatilhos reais; lembretes manuais seguem pelo formulario.
function ensureTickerAlert() {}



// Migra o formato antigo (1 alerta por ativo) sem perder campos, resolve os
// automaticos de ativos que sairam da carteira e preserva os manuais.
function syncPortfolioAlerts() {
  const A = window.Alerts;
  if (!A) return;
  const before = JSON.stringify(state.alerts);
  const tickers = new Set(state.portfolio.map((a) => normalizeTicker(a.ticker)).filter(Boolean));
  const nowIso = new Date().toISOString();

  let alerts = A.normalizeAlerts(state.alerts);
  const orphanTickers = new Set(alerts.filter((a) => a.origin === "auto" && A.isActiveAlert(a) && !tickers.has(a.ticker)).map((a) => a.ticker));
  for (const ticker of orphanTickers) {
    alerts = A.resolveAlertsForTicker(alerts, ticker, nowIso, "ativo saiu da carteira");
  }
  alerts = A.pruneAlerts(alerts);

  if (JSON.stringify(alerts) !== before) {
    state.alerts = alerts;
    saveAlerts();
  }

  let dismissedChanged = false;
  for (const ticker of tickers) {
    if (state.dismissedTickers[ticker]) {
      delete state.dismissedTickers[ticker];
      dismissedChanged = true;
    }
  }
  if (dismissedChanged) {
    saveDismissedTickers();
  }
}

// Estado REAL da sincronizacao (antes: "Sincronizado" bastava haver usuario, e sessao
// vencida aparecia como "So local" sem explicacao).
function getSyncIndicator() {
  const s = state.session;
  if (s.expired) return { tone: "warn", text: "Entrar de novo", hint: "Sua sessao venceu. Entre de novo em Configuracoes > Conta. Os dados deste navegador continuam salvos." };
  if (!s.user) {
    if (s.token && s.restoreFailed) return { tone: "warn", text: "Sem conexao", hint: "Nao foi possivel conferir sua conta agora. Os dados ficam salvos neste navegador; recarregue mais tarde." };
    if (s.token) return { tone: "busy", text: "Conectando", hint: "Conferindo sua conta." };
    return { tone: "warn", text: "So local", hint: "Nenhuma conta conectada: os dados ficam so neste navegador. Entre em Configuracoes > Conta." };
  }
  if (state.apiHealth.cloudReachable === false) return { tone: "warn", text: "Nuvem off", hint: "Nuvem indisponivel agora; seus dados locais seguem salvos e serao enviados depois." };
  switch (s.cloudStatus) {
    case "sincronizada": return { tone: "ok", text: "Sincronizado", hint: s.lastCloudSyncAt ? `Salvo na nuvem em ${fmtDate(s.lastCloudSyncAt)}.` : "Salvo na nuvem." };
    case "sincronizando":
    case "pendente":
    case "conectada": return { tone: "busy", text: "Sincronizando", hint: "Enviando ou conferindo os dados na nuvem." };
    case "sem backup": return { tone: "warn", text: "Sem copia", hint: "A nuvem ainda nao tem copia destes dados." };
    case "erro": return { tone: "bad", text: "Erro na nuvem", hint: "A ultima sincronizacao falhou; os dados locais seguem salvos. Use Configuracoes > Conta > Salvar na nuvem." };
    default: return { tone: "warn", text: "Nao sincronizado", hint: String(s.cloudStatus || "") };
  }
}

function renderSidebarStatus(stats) {
  const box = document.getElementById("sideStatus");
  if (!box) return;
  const sync = getSyncIndicator();
  const pnlPct = toNumber(stats?.pnlPct, NaN);
  box.innerHTML = `
    <div class="side-status-head">
      <span class="card-label">Carteira</span>
      <span class="sync sync-${sync.tone}" role="button" tabindex="0" data-open-account title="${escapeHtml(sync.hint || "")}">${sync.text}</span>
    </div>
    <div class="side-status-value">${stats ? fmtCurrency(stats.current) : "-"}</div>
    ${Number.isFinite(pnlPct) && stats?.assets ? `<div class="side-status-sub ${pnlPct >= 0 ? "positive" : "negative"}">${fmtPct(pnlPct)} no total</div>` : ""}
  `;
}

function updateStatusLine() {
  const line = document.getElementById("statusLine");
  if (!line) return;
  const box = document.getElementById("sideStatus");
  const syncEl = box && box.querySelector(".sync");
  if (syncEl) {
    const sync = getSyncIndicator();
    syncEl.className = `sync sync-${sync.tone}`;
    syncEl.textContent = sync.text;
    syncEl.title = sync.hint || "";
  }
  window.requestAnimationFrame(() => { line.title = line.textContent; });
  const apiStatus = getApiStatusText();
  const externalWarning = state.externalNoiseWarning ? ` | aviso: ${state.externalNoiseWarning}` : "";

  if (state.isUpdating) {
    line.textContent = `Atualizando dados de mercado... | ${apiStatus} | ${getCloudStatusText()}${externalWarning}`;
    return;
  }

  if (state.lastUpdateErrorAt) {
    const lastOk = state.lastUpdatedAt
      ? ` | ultima valida: ${fmtDate(state.lastUpdatedAt)}`
      : "";
    const reason = state.lastUpdateErrorMessage ? ` (${state.lastUpdateErrorMessage})` : "";
    line.textContent = `Falha de conexao ao atualizar cotacoes${reason} | tentando reconectar${lastOk} | ${apiStatus} | ${getCloudStatusText()}${externalWarning}`;
    return;
  }

  if (!state.lastUpdatedAt) {
    line.textContent = `Aguardando primeira atualizacao | ${apiStatus} | ${getCloudStatusText()}${externalWarning}`;
    return;
  }

  line.textContent = `Ultima atualizacao: ${fmtDate(state.lastUpdatedAt)} | refresh ${Math.round(state.settings.autoRefreshMs / 1000)}s | ${apiStatus} | ${getCloudStatusText()}${externalWarning}`;
}

function hasValidQuoteInCache(ticker) {
  const cleanTicker = normalizeTicker(ticker);
  const cachedPrice = toNumber(state.quoteCache.get(cleanTicker)?.data?.price, NaN);
  return Number.isFinite(cachedPrice) && cachedPrice > 0;
}

async function runTasksWithConcurrency(tasks, limit = 4) {
  const queue = Array.isArray(tasks) ? tasks.slice() : [];
  const safeLimit = Math.max(1, Math.min(10, toNumber(limit, 4)));

  async function worker() {
    while (queue.length > 0) {
      const task = queue.shift();
      if (typeof task !== "function") {
        continue;
      }

      try {
        await task();
      } catch {
        // task level failures are already handled internally
      }
    }
  }

  const workers = Array.from({ length: Math.min(safeLimit, queue.length || 1) }, () => worker());
  await Promise.all(workers);
}

async function forceRefreshMarketData() {
  state.quoteCache.clear();
  state.historicalCache.clear();
  state.analystCache.clear();
  state.lastUpdateErrorAt = null;
  state.lastUpdateErrorMessage = "";

  if (state.isUpdating) {
    state.lastUpdateErrorMessage = "atualizacao em andamento";
    updateStatusLine();
    return;
  }

  await updateAllData();
}

async function updateAllData() {
  if (state.isUpdating) return;
  state.isUpdating = true;
  updateStatusLine();

  try {
    syncPortfolioAlerts();
    await fetchTop10Analysts();

    const tickers = new Set();
    for (const a of state.portfolio) tickers.add(normalizeTicker(a.ticker));
    for (const w of state.watchlist) tickers.add(normalizeTicker(w.ticker));
    for (const t of state.top10) tickers.add(normalizeTicker(t.ticker));
    // Historico resolvido nao precisa de cotacao: so alertas ativos entram na busca.
    for (const al of getActiveAlerts()) tickers.add(normalizeTicker(al.ticker));

    await Promise.all([prefetchQuotesBatch([...tickers]), refreshAssetInfo([...tickers])]);
    // Fase 1 coleta gatilhos por ativo; fase 2 (finalizeUpdateCycle) decide com a
    // carteira inteira carregada (peso, protecoes) e so entao reconcilia alertas.
    const cycle = new Map();

    let successfulQuoteCount = 0;
    let staleQuoteCount = 0;
    let failedQuoteCount = 0;

    const tasks = [...tickers].filter(Boolean).map((ticker) => async () => {
      const [quoteResult, historicalResult, analystResult] = await Promise.allSettled([
        fetchStockPrice(ticker),
        fetchHistoricalData(ticker),
        fetchAnalystData(ticker),
        state.portfolio.some((a) => normalizeTicker(a.ticker) === ticker) ? fetchB3Dividends(ticker) : Promise.resolve(null)
      ]);

      let quote = quoteResult.status === "fulfilled"
        ? quoteResult.value
        : {
            ticker,
            name: ticker,
            price: NaN,
            variationPct: 0,
            source: "unavailable"
          };
      const historical = historicalResult.status === "fulfilled" && Array.isArray(historicalResult.value)
        ? historicalResult.value
        : [];
      const analyst = analystResult.status === "fulfilled" && analystResult.value
        ? analystResult.value
        : window.Evaluation.analystUnavailable(ticker, "failed");
      const inPortfolio = state.portfolio.find((item) => normalizeTicker(item.ticker) === ticker);

      if (!Number.isFinite(toNumber(quote?.price, NaN)) || toNumber(quote?.price, 0) <= 0) {
        const latestHistorical = historical.length > 0 ? historical[historical.length - 1] : null;
        const historicalClose = toNumber(latestHistorical?.close, NaN);

        if (Number.isFinite(historicalClose) && historicalClose > 0) {
          quote = {
            ticker: normalizeTicker(ticker),
            name: quote?.name || normalizeTicker(ticker),
            price: historicalClose,
            variationPct: toNumber(quote?.variationPct, 0),
            source: "historical-fallback",
            quoteTime: latestHistorical?.date || null
          };
          state.quoteCache.set(normalizeTicker(ticker), { data: quote, fetchedAt: Date.now() });
        }
      }

      // F0: o preco medio NUNCA substitui a cotacao. Sem preco, o ativo fica sem dados.
      const market = getMarketSnapshot(ticker);
      const quoteState = market.quoteState;

      if (quoteState.triggerValid) {
        successfulQuoteCount += 1;
      } else if (Number.isFinite(quoteState.price)) {
        successfulQuoteCount += 1;
        staleQuoteCount += 1;
      } else {
        failedQuoteCount += 1;
      }

      if (inPortfolio) {
        const fired = [];
        const emit = (alert) => {
          fired.push(alert.type);
          addAlert(alert);
        };

        // Maxima do trailing: valida contra o historico antes de qualquer uso.
        validateTrailingForAsset(inPortfolio, market);

        // Gatilhos novos so com cotacao valida PARA GATILHO (pregao vigente ou ultimo
        // fechamento com mercado fechado); tecnicos so com historico em dia.
        if (quoteState.triggerValid) {
          // A maxima do trailing so sobe aqui, nunca durante o render, e so se confiavel.
          const S = window.Signals;
          if (S && toNumber(inPortfolio.trailingStop, NaN) > 0 && isTrailingHighReliable(ticker)) {
            const nextHigh = S.nextTrailingHigh(state.trailingHighs[ticker], quoteState.price);
            if (Number.isFinite(nextHigh)) {
              state.trailingHighs[ticker] = nextHigh;
              const prevMeta = state.trailingMeta[ticker];
              const nowIso = new Date().toISOString();
              state.trailingMeta[ticker] = prevMeta
                ? { ...prevMeta, value: nextHigh, since: inPortfolio.trailingSince || null, updatedAt: nowIso }
                : { status: "verified", value: nextHigh, since: inPortfolio.trailingSince || null, updatedAt: nowIso, checkedAt: nowIso, reason: "iniciada por cotacao valida", origin: "cotacao" };
            }
          }

          const rawSignals = detectAllPositionSignals(inPortfolio, {
            currentPrice: quoteState.price,
            priceActionable: true,
            technicalFresh: market.technicalFresh,
            sma50: market.sma50,
            rsi: market.rsi,
            dayDropPct: market.dayDropPct,
            latestVolume: market.latestVolume,
            avgVolume: market.avgVolume,
            analystData: analyst
          });
          // Protecao acionada (stop/trailing/alvo) suprime alertas de compra do mesmo ativo.
          // Oportunidade de compra: so na fase 2, quando o motor decide COMPRAR.
          const signals = S ? S.alertableSignals(rawSignals) : rawSignals;

          for (const signal of signals) {
            if (signal === "recompra atingida") {
              emit({ ticker, type: signal, message: `${ticker} atingiu sua faixa de recompra`, priority: "media" });
              continue;
            }
            const critical = signal === SELL_SIGNAL_TYPES.TRAILING || signal === SELL_SIGNAL_TYPES.STOP_LOSS || signal === SELL_SIGNAL_TYPES.TARGET;
            emit({ ticker, type: signal, message: `${ticker}: ${signal}`, priority: critical ? "alta" : "media" });
          }
        }

        // Sem cotacao valida para gatilho, alertas anteriores ficam "precisa atualizar" (nao somem).
        cycle.set(ticker, { fired, triggerValid: quoteState.triggerValid });
      }
    });

    await runTasksWithConcurrency(tasks, 4);
    finalizeUpdateCycle(cycle);

    const totalTickers = [...tickers].filter(Boolean).length;
    const hasAnyTrackedCache = [...tickers].some((ticker) => hasValidQuoteInCache(ticker));

    if (totalTickers > 0 && successfulQuoteCount === 0 && !hasAnyTrackedCache) {
      state.lastUpdateErrorAt = new Date().toISOString();
      state.lastUpdateErrorMessage = `nenhuma fonte respondeu (0/${totalTickers})`;
      scheduleRecoveryRefresh();
      return;
    }

    if (totalTickers > 0 && successfulQuoteCount === 0 && hasAnyTrackedCache) {
      state.lastUpdateErrorAt = null;
      state.lastUpdateErrorMessage = "";
      state.lastUpdatedAt = new Date().toISOString();
      scheduleRecoveryRefresh();
      return;
    }

    if (totalTickers > 0 && failedQuoteCount > 0 && successfulQuoteCount > 0) {
      const staleHint = staleQuoteCount > 0 ? `, ${staleQuoteCount} em cache` : "";
      state.lastUpdateErrorAt = null;
      state.lastUpdateErrorMessage = `parcial (${failedQuoteCount}/${totalTickers} sem resposta${staleHint})`;
    } else {
      state.lastUpdateErrorAt = null;
      state.lastUpdateErrorMessage = "";
    }

    if (state.recoveryTimer) {
      clearTimeout(state.recoveryTimer);
      state.recoveryTimer = null;
    }
    state.recoveryDelayMs = 10000;
    saveTrailingHighs();
    state.lastUpdatedAt = new Date().toISOString();
  } catch (error) {
    state.lastUpdateErrorAt = new Date().toISOString();
    state.lastUpdateErrorMessage = error && error.message ? String(error.message) : "erro inesperado";
    scheduleRecoveryRefresh();
  } finally {
    state.isUpdating = false;
    updateStatusLine();
    render();
  }
}

function scheduleRecoveryRefresh() {
  if (state.recoveryTimer) {
    return;
  }

  const delayMs = Math.max(10000, Math.min(60000, toNumber(state.recoveryDelayMs, 10000)));
  state.recoveryDelayMs = Math.min(60000, Math.round(delayMs * 1.5));

  state.recoveryTimer = setTimeout(() => {
    state.recoveryTimer = null;
    updateAllData();
  }, delayMs);
}

// Preco tecnico de venda (referencia exibida): maior entre alvo do usuario, trailing
// confiavel, stop sobre o preco medio e SMA50. Nao decide nada: a decisao e do motor.
function technicalSellPriceFor(asset, ticker, sma50) {
  const options = [];
  const manualTarget = toNumber(asset.sellTargetPrice, NaN);
  if (manualTarget > 0) options.push(manualTarget);
  const trailingStop = toNumber(asset.trailingStop, NaN);
  const high = reliableTrailingHigh(ticker);
  if (trailingStop > 0 && Number.isFinite(high) && high > 0) options.push(high * (1 - trailingStop / 100));
  const stopLoss = toNumber(asset.stopLoss, NaN);
  const avgPrice = toNumber(asset.avgPrice, NaN);
  if (stopLoss > 0 && avgPrice > 0) options.push(avgPrice * (1 - stopLoss / 100));
  if (Number.isFinite(sma50) && sma50 > 0) options.push(sma50);
  const valid = options.filter((x) => Number.isFinite(x));
  return valid.length ? Math.max(...valid) : NaN;
}

function getComputedPortfolioRows() {
  const rows = state.portfolio.map((asset) => {
    const ticker = normalizeTicker(asset.ticker);
    const quote = state.quoteCache.get(ticker)?.data || {};
    const analyst = state.analystCache.get(ticker)?.data || { targetMean: NaN, recommendation: "-", available: false, analystsCount: 0 };

    // Cotacao classificada (F0/F0.1): o preco medio nunca entra como cotacao.
    const market = getMarketSnapshot(ticker);
    const quoteState = market.quoteState;
    const priceActionable = quoteState.analysisValid === true;
    const triggerValid = quoteState.triggerValid === true;
    const currentPrice = quoteState.price;
    const technicalFresh = priceActionable && market.technicalFresh;
    const sma50 = technicalFresh ? market.sma50 : null;
    const rsi = technicalFresh ? market.rsi : null;
    const pnl = calculatePnL(asset, currentPrice);

    return {
      ticker,
      asset,
      quote,
      analyst,
      market,
      currentPrice,
      quoteState,
      priceActionable,
      triggerValid,
      historyState: market.historyState,
      trailingState: toNumber(asset.trailingStop, NaN) > 0 ? (state.trailingMeta[ticker] || null) : null,
      technicalFresh,
      investedValue: pnl.invested,
      currentValue: pnl.current,
      pnlValue: pnl.pnl,
      pnlPct: pnl.pnlPct,
      upsidePct: calculateUpside(currentPrice, toNumber(analyst.targetMean, NaN)),
      technicalSellPrice: technicalSellPriceFor(asset, ticker, sma50),
      sma50,
      rsi
    };
  });

  return applyPortfolioContext(rows);
}




// Segunda passada: com o total da carteira, calcula o peso (lib/concentration.js;
// cobertura parcial = limite superior) e entrega tudo ao motor (lib/engine.js).
// finalSignal / finalSignalReason sao apenas atalhos para row.decision.
function applyPortfolioContext(rows) {
  const Ev = window.Evaluation;
  if (!Ev) {
    return rows.map((row) => {
      const decision = noEngineResult(row.ticker, "position");
      return { ...row, weightPct: NaN, weightKind: "unknown", concentration: null, concentrationCoverage: null, decision, finalSignal: decision.decision, finalSignalReason: decision.headline };
    });
  }
  return Ev.evaluatePositions(rows, {
    settings: state.settings,
    trailingHighs: state.trailingHighs,
    trailingMeta: state.trailingMeta,
    previousProtection: previousProtectionFor,
    fmt: fmtDate,
    params: engineParams(),
    registry: registryFor
  }).map((row) => ({ ...row, finalSignal: row.decision.decision, finalSignalReason: row.decision.headline }));
}

// ===========================================================================
// F1 — Motor unico (lib/engine.js). Toda decisao exibida sai daqui.
// As telas so apresentam o resultado; nenhuma reconstroi motivo ou decisao.
// ===========================================================================

const DECISION_META = {
  VENDER: { label: "Vender", cls: "sell" },
  REDUZIR: { label: "Reduzir", cls: "reduce" },
  COMPRAR: { label: "Comprar", cls: "buy" },
  AGUARDAR: { label: "Aguardar", cls: "wait" },
  "DADOS INSUFICIENTES": { label: "Sem dados", cls: "nodata" },
  MANTER: { label: "Manter", cls: "hold" }
};

const SOURCE_LABEL = { carteira: "Carteira", watchlist: "Watchlist", top10: "Top 10" };

// Entradas do motor: lib/evaluation.js (as mesmas usadas pela avaliacao diaria no servidor).
function engineQuoteInput(quoteState, quote) {
  return window.Evaluation.engineQuoteInput(quoteState, quote, fmtDate);
}

function engineHistoryInput(market) {
  return window.Evaluation.engineHistoryInput(market);
}

function engineAnalystInput(analyst) {
  return window.Evaluation.engineAnalystInput(analyst, fmtDate);
}

function noEngineResult(ticker, context) {
  return {
    engineVersion: "-", ticker, context, ruleId: "SEM-MOTOR", decision: "DADOS INSUFICIENTES",
    headline: "Sugestoes indisponiveis: recarregue a pagina", horizon: "-", conditions: [], favorable: [], contrary: [],
    asset: { attractiveness: { level: "indeterminada", label: "Nao avaliada", reason: "-" }, timing: { level: "indeterminado", label: "Nao avaliado", reason: "-" } },
    position: null, risk: { level: "nao-avaliado", label: "Nao avaliado", reason: "-" },
    data: { level: "insuficiente", label: "Insuficiente", reason: "-", used: [], missing: ["modulo de sugestoes"] },
    protections: { triggered: [], pending: [], unverified: [], items: [] }, upsidePct: NaN
  };
}

// Parametros efetivos do motor (padrao recomendado ou ajuste avancado do usuario,
// sempre dentro dos limites seguros). O id vai para o historico de decisoes.
let _engineParamsCache = { key: null, value: null };
function engineParams() {
  const Ev = window.Evaluation;
  if (!Ev || typeof Ev.engineParamsFor !== "function") return null;
  const s = state.settings;
  const key = JSON.stringify([s.opportunityMinUpsidePct, s.opportunityMinAnalysts, s.opportunityRequireBuy]);
  if (_engineParamsCache.key !== key) _engineParamsCache = { key, value: Ev.engineParamsFor(s) };
  return _engineParamsCache.value;
}

// Ultima protecao identificada por ativo no historico (R01 nao esconde protecao critica).
let _prevProtectionCache = { history: null, value: {} };
function previousProtectionFor(ticker) {
  const H = window.DecisionHistory;
  if (!H || typeof H.lastProtectionByTicker !== "function") return null;
  if (_prevProtectionCache.history !== state.decisionHistory) {
    _prevProtectionCache = { history: state.decisionHistory, value: H.lastProtectionByTicker(state.decisionHistory) };
  }
  const prev = _prevProtectionCache.value[ticker];
  return prev ? { protections: prev.protections, at: fmtDate(prev.at) } : null;
}

// Ativo fora da carteira (watchlist / Top 10). fallback: dados do Top 10 quando
// nao ha cotacao/analistas em cache (sem horario do negocio: vale so para analise).
function evaluateWatchTicker(ticker, fallback = {}) {
  const market = getMarketSnapshot(ticker);
  let quoteState = market.quoteState;
  let quote = state.quoteCache.get(ticker)?.data || null;
  if (!Number.isFinite(quoteState.price) && Number.isFinite(toNumber(fallback.price, NaN)) && window.MarketData) {
    quote = { price: toNumber(fallback.price, NaN), source: "top10", quoteTime: null };
    quoteState = window.MarketData.classifyQuote(quote, Date.now());
  }
  const cached = state.analystCache.get(ticker)?.data;
  const analyst = cached && cached.available ? cached : (fallback.analyst || cached || { available: false });
  const result = window.Evaluation
    ? window.Evaluation.evaluateWatch({ ticker, quoteState, quote, market, analyst }, { fmt: fmtDate, params: engineParams(), registry: registryFor })
    : noEngineResult(ticker, "watch");
  return { result, quoteState, quote, analyst };
}

// Indice unico ticker -> decisao, usado por TODAS as telas. Ativo da carteira usa
// sempre a decisao da posicao (mesma em carteira, central, alertas, Top 10 e Orion).
function getDecisionIndex(rows) {
  const index = new Map();
  for (const row of rows) {
    index.set(row.ticker, {
      ticker: row.ticker, source: "carteira", name: row.asset.name || row.ticker, row,
      result: row.decision, price: row.currentPrice, quoteState: row.quoteState, quote: row.quote, analyst: row.analyst
    });
  }
  for (const item of state.watchlist) {
    const ticker = normalizeTicker(item.ticker);
    if (!ticker || index.has(ticker)) continue;
    const ev = evaluateWatchTicker(ticker);
    index.set(ticker, { ticker, source: "watchlist", name: item.name || ticker, row: null, result: ev.result, price: ev.quoteState.price, quoteState: ev.quoteState, quote: ev.quote, analyst: ev.analyst });
  }
  for (const item of state.top10) {
    const ticker = normalizeTicker(item.ticker);
    if (!ticker || index.has(ticker)) continue;
    const ev = evaluateWatchTicker(ticker, {
      price: item.currentPrice,
      analyst: { available: true, analystsCount: item.analystsCount, targetMean: item.targetMean, targetMax: item.targetMax, recommendationRaw: item.recommendation, source: "top10" }
    });
    index.set(ticker, { ticker, source: "top10", name: item.company || ticker, row: null, result: ev.result, price: ev.quoteState.price, quoteState: ev.quoteState, quote: ev.quote, analyst: ev.analyst });
  }
  return index;
}

let _decisionIndexCache = { rows: null, index: null };
function decisionIndexFor(rows) {
  if (_decisionIndexCache.rows !== rows) _decisionIndexCache = { rows, index: getDecisionIndex(rows) };
  return _decisionIndexCache.index;
}

function decisionBadge(result, labelOverride = "") {
  const d = result?.decision || "DADOS INSUFICIENTES";
  const meta = DECISION_META[d] || DECISION_META["DADOS INSUFICIENTES"];
  return `<span class="badge ${meta.cls}"${result ? tipAttr("decision", result.ticker, result) : ""}>${escapeHtml(labelOverride || (d === "DADOS INSUFICIENTES" ? "SEM DADOS" : d))}</span>`;
}

// Nota de atratividade (lib/engine.js, result.score): so exibida aqui, nunca calculada.
function scoreChip(result, ticker) {
  const s = result?.score;
  if (!s) return "";
  const t = escapeHtml(normalizeTicker(ticker || result.ticker));
  const tip = tipAttr("score", ticker || result.ticker, result);
  if (!Number.isFinite(s.value)) {
    return `<button type="button" class="score-chip score-none" data-score="${t}"${tip} aria-label="Sem nota">Sem nota</button>`;
  }
  const part = s.partial ? " is-partial" : "";
  return `<button type="button" class="score-chip score-${s.tone}${part}" data-score="${t}"${tip} aria-label="Nota ${s.partial ? "parcial " : ""}${s.value} de 100, ${escapeHtml(s.label)}"><strong>${s.value}</strong><span>/100</span>${s.partial ? '<em class="score-partial">parcial</em>' : ""}</button>`;
}

function decisionWithScore(result, ticker) {
  return `<span class="decision-pair">${decisionBadge(result)}${scoreChip(result, ticker)}</span>`;
}

const scoreValue = (result) => (Number.isFinite(result?.score?.value) ? result.score.value : -1);

// Ordenacao por nota (por tabela), lembrada neste navegador.
function scoreSortOn(key) {
  if (!state.scoreSort) state.scoreSort = parseJsonSafe(localStorage.getItem("b3app_score_sort") || "{}", {});
  return state.scoreSort[key] === true;
}

function scoreSortHeader(key) {
  const on = scoreSortOn(key);
  return `<button type="button" class="th-sort${on ? " on" : ""}" data-score-sort="${key}" aria-pressed="${on}" title="${on ? "Voltar a ordem padrao" : "Ordenar pela nota de atratividade (maior primeiro)"}">Sugestao do app<span class="th-sort-hint">${on ? "nota &darr;" : "nota"}</span></button>`;
}

function sortByScore(list, getResult, key) {
  if (!scoreSortOn(key)) return list;
  const partial = (x) => (getResult(x)?.score?.partial ? 1 : 0);
  return list.slice().sort((a, b) => scoreValue(getResult(b)) - scoreValue(getResult(a)) || partial(a) - partial(b));
}

function quoteTagFor(quoteState) {
  if (!quoteState || quoteState.triggerValid || !Number.isFinite(quoteState.price)) return "";
  return `<span class="quote-tag quote-${quoteState.status}">${escapeHtml(quoteState.label)}</span>`;
}

const LEVEL_TONE = {
  alta: "pos", moderada: "neu", baixa: "neg", indeterminada: "unk",
  favoravel: "pos", esticado: "neg", desfavoravel: "neg", indeterminado: "unk",
  baixo: "pos", moderado: "neu", alto: "neg", "nao-avaliado": "unk",
  adequada: "pos", "no-limite": "neg", excesso: "neg", "nao-confirmada": "neu", "nao-se-aplica": "unk",
  completa: "pos", parcial: "neu", insuficiente: "neg"
};

// --- Historico de decisoes -------------------------------------------------

function historyScope() {
  const id = state.session.user?.id;
  return id ? `u:${String(id)}` : "anon";
}

function scopedKey(base, scope = historyScope()) {
  return `${base}::${scope}`;
}

// Grava sem nunca perder registro pendente de envio: se faltar espaco, remove primeiro
// os registros mais antigos ja sincronizados (ou locais antigos), nunca os pendentes.
function saveDecisionHistory() {
  const H = window.DecisionHistory;
  const scope = state.decisionHistoryScope || historyScope();
  const pending = new Set(state.decisionPending);
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      localStorage.setItem(scopedKey(STORAGE_KEYS.decisionHistory, scope), JSON.stringify(state.decisionHistory));
      localStorage.setItem(scopedKey(STORAGE_KEYS.decisionPending, scope), JSON.stringify(state.decisionPending));
      state.decisionHistoryWarning = attempt ? "Espaco do navegador quase cheio: registros antigos ja sincronizados foram resumidos." : "";
      return true;
    } catch {
      if (!H) break;
      const target = Math.max(pending.size + 50, Math.floor(state.decisionHistory.length * 0.75));
      state.decisionHistory = H.pruneHistory(state.decisionHistory, target, pending);
    }
  }
  state.decisionHistoryWarning = "Sem espaco no navegador para o historico de decisoes: os registros novos ficam so nesta sessao. Exporte um backup.";
  return false;
}

// Carrega o historico da conta atual. Migra o formato F1 (chave sem conta) uma vez.
function loadDecisionHistory() {
  const scope = historyScope();
  const key = scopedKey(STORAGE_KEYS.decisionHistory, scope);
  let parsed = parseJsonSafe(localStorage.getItem(key) || "null", null);
  const legacy = localStorage.getItem(STORAGE_KEYS.decisionHistory);
  if (!Array.isArray(parsed) && legacy) {
    parsed = parseJsonSafe(legacy, []);
    localStorage.setItem(key, JSON.stringify(Array.isArray(parsed) ? parsed : []));
    localStorage.removeItem(STORAGE_KEYS.decisionHistory);
  }
  state.decisionHistory = Array.isArray(parsed) ? parsed : [];
  const pending = parseJsonSafe(localStorage.getItem(scopedKey(STORAGE_KEYS.decisionPending, scope)) || "[]", []);
  state.decisionPending = Array.isArray(pending) ? pending : [];
  state.decisionHistoryScope = scope;
  if (state.previousVisitAt === null) {
    state.previousVisitAt = localStorage.getItem(STORAGE_KEYS.lastVisit) || null;
    localStorage.setItem(STORAGE_KEYS.lastVisit, new Date().toISOString());
  }
}

// Troca de conta (login/logout): historico de cada conta fica isolado.
function ensureHistoryScope() {
  if (state.decisionHistoryScope !== historyScope()) loadDecisionHistory();
}

let _flushingDecisions = false;
// Envia os pendentes em lotes; o que o servidor aceitou (ou recusou de vez) sai da fila.
// Falha de rede ou nuvem fora do ar: fica na fila e volta a tentar no proximo ciclo
// ou quando a conexao voltar. Envio idempotente (o servidor ignora duplicados).
// Historico na nuvem: "off" sem login ou com o recurso desligado no servidor (padrao em
// producao); "unknown" enquanto o /api/health nao respondeu. So enfileira fora de "off":
// sem isso a fila cresceria sem fim e a poda nunca liberaria espaco.
function cloudHistoryMode() {
  if (!state.session.token) return "off";
  const v = state.apiHealth?.decisionHistory;
  return v === true ? "on" : v === false ? "off" : "unknown";
}

async function flushDecisionHistory() {
  ensureHistoryScope();
  const mode = cloudHistoryMode();
  if (mode === "off" && state.decisionPending.length) {
    // Recurso desligado: os registros ficam no aparelho; nada a enviar.
    state.decisionPending = [];
    saveDecisionHistory();
  }
  if (mode !== "on" || _flushingDecisions) return;
  // Primeira vez com o recurso ligado nesta conta: envia o historico local ja existente
  // (insercao idempotente no servidor).
  const backfillKey = scopedKey(STORAGE_KEYS.decisionBackfill);
  if (!localStorage.getItem(backfillKey)) {
    state.decisionPending = [...new Set([...state.decisionPending, ...state.decisionHistory.map((e) => e.id)])];
  }
  if (!state.decisionPending.length) return;
  _flushingDecisions = true;
  try {
    const byId = new Map(state.decisionHistory.map((e) => [e.id, e]));
    // Pendente sem registro local (nao deveria ocorrer) sai da fila.
    state.decisionPending = state.decisionPending.filter((id) => byId.has(id));
    while (state.decisionPending.length) {
      const batch = state.decisionPending.slice(0, 200);
      const payload = await fetchApiJson("/api/decisions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${state.session.token}` },
        body: JSON.stringify({ entries: batch.map((id) => byId.get(id)) })
      });
      const done = new Set([...(payload?.accepted || []), ...(payload?.rejected || [])]);
      if (!done.size) break;
      state.decisionPending = state.decisionPending.filter((id) => !done.has(id));
      saveDecisionHistory();
    }
    if (!state.decisionPending.length) {
      try { localStorage.setItem(backfillKey, new Date(Date.now()).toISOString()); } catch { /* tenta de novo no proximo ciclo */ }
    }
  } catch {
    // Mantem na fila; nova tentativa automatica.
  } finally {
    _flushingDecisions = false;
  }
}

// Ao entrar na conta: traz o historico gravado por outros aparelhos (uniao por id).
async function pullDecisionHistory() {
  const H = window.DecisionHistory;
  ensureHistoryScope();
  if (!H || !state.session.token || state.apiHealth?.decisionHistory !== true) return;
  try {
    let before = null;
    let remote = [];
    for (let page = 0; page < 3; page += 1) {
      const q = before ? `?limit=1000&before=${encodeURIComponent(before)}` : "?limit=1000";
      const payload = await fetchApiJson(`/api/decisions${q}`, { headers: { Authorization: `Bearer ${state.session.token}` } });
      remote = remote.concat(Array.isArray(payload?.entries) ? payload.entries : []);
      before = payload?.nextBefore || null;
      if (!before) break;
    }
    state.decisionHistory = H.mergeHistories(state.decisionHistory, remote, new Set(state.decisionPending));
    saveDecisionHistory();
  } catch {
    // Sem nuvem: segue com o local.
  }
}

function recordDecisionHistory(rows, nowIso) {
  const H = window.DecisionHistory;
  if (!H) return;
  const evaluations = [...getDecisionIndex(rows).values()].map((item) => ({
    ticker: item.ticker,
    context: item.result.context,
    result: item.result,
    extra: { price: item.price, quoteStatus: item.quoteState?.status, quoteTime: item.quote?.quoteTime && item.quoteState?.status !== "previous-close" ? item.quote.quoteTime : null, pnlPct: item.row?.pnlPct }
  }));
  ensureHistoryScope();
  // Pregao de referencia da avaliacao periodica: o de hoje (aberto ou encerrado) ou,
  // antes da abertura / dia sem pregao, o ultimo encerrado (cotacao = fechamento dele).
  const C = window.B3Calendar;
  let sessionKey = null;
  if (C) {
    const info = C.sessionInfo(Date.parse(nowIso));
    sessionKey = info.state === "open" || info.state === "after-close" ? info.dateKey : (C.lastCompletedSession(Date.parse(nowIso))?.dateKey || null);
  }
  const { history, added } = H.recordDecisions(state.decisionHistory, evaluations, { nowIso, sessionKey, paramsId: engineParams()?.paramsId || null });
  if (!added.length) return;
  state.decisionHistory = H.pruneHistory(history, H.HISTORY_CONFIG.maxEntries, new Set([...state.decisionPending, ...added.map((e) => e.id)]));
  if (cloudHistoryMode() !== "off") state.decisionPending = [...new Set([...state.decisionPending, ...added.map((e) => e.id)])];
  saveDecisionHistory();
  flushDecisionHistory();
}

// Fase 2 do ciclo: com todos os dados carregados, o motor decide (inclusive
// concentracao) e so entao saem os alertas de oportunidade e a reconciliacao.
function finalizeUpdateCycle(cycle) {
  const rows = getComputedPortfolioRows();
  const byTicker = new Map(rows.map((row) => [row.ticker, row]));
  for (const [ticker, entry] of cycle) {
    const row = byTicker.get(ticker);
    if (row && entry.triggerValid && row.decision.ruleId === "R14-COMPRA") {
      const att = row.decision.asset?.attractiveness || {};
      addAlert({ ticker, type: "oportunidade analistas", message: `${ticker}: sugestao de compra · potencial ${fmtPct(att.upsidePct)} · ${toNumber(att.analystsCount, 0)} analistas`, priority: "media" });
      entry.fired.push("oportunidade analistas");
    }
    reconcileTickerAlerts(ticker, entry.fired, entry.triggerValid);
  }
  recordDecisionHistory(getComputedPortfolioRows(), new Date(Date.now()).toISOString());
}

// --- Central de decisoes (pagina inicial) -----------------------------------

const ATTENTION_RULES = new Set(["R02-PROTECAO-ACIONADA", "R03-PROTECAO-PENDENTE", "R04-TRAILING-NAO-VALIDADO", "R05-ANALISTAS-SAIDA", "R06-ANALISTAS-NEGATIVO", "R07-CONCENTRACAO-EXCESSO", "R08-REALIZACAO"]);
const WAIT_WORTH_SHOWING = new Set(["R10-COMPRA-BLOQ-PROTECAO", "R12-COMPRA-BLOQ-NAO-CONFIRMADA", "R19-ANALISTAS-DESATUALIZADOS", "R13-COMPRA-AGUARDA-MOMENTO"]);

// Mesma regra para a lista da central e o indicador "Pedem acao".
function needsAttention(result) {
  return ATTENTION_RULES.has(result.ruleId) || result.risk.level === "alto" || result.ruleId === "R01-SEM-PRECO";
}

// --- Carteira (tela principal) ------------------------------------------------
// Ordem: o que pede atencao (so quando ha algo) -> carteira -> radar e mudancas.
// A sugestao do app sai do mesmo motor em todas as telas; a opiniao dos analistas
// aparece separada, com outro formato.

function attentionItem(item) {
  const r = item.result;
  return `
    <li class="att-item" data-analyze="${escapeHtml(item.ticker)}" tabindex="0" role="button" title="Ver detalhes">
      <span class="ticker-chip">${escapeHtml(item.ticker)}</span>
      ${decisionBadge(r)}
      <span class="att-text">${escapeHtml(r.headline)}</span>
    </li>`;
}

function renderAttention(rows) {
  const E = window.Engine;
  const index = decisionIndexFor(rows);
  const positions = [...index.values()].filter((i) => i.source === "carteira");
  const byRelevance = (a, b) => (E ? E.relevance(a.result) - E.relevance(b.result) : 0) || toNumber(b.row?.weightPct, 0) - toNumber(a.row?.weightPct, 0);
  const attention = positions.filter((i) => needsAttention(i.result)).sort(byRelevance);
  const shown = new Set(attention.map((i) => i.ticker));
  const reviews = getTrailingReviews().filter((rv) => !shown.has(rv.ticker));
  if (!attention.length && !reviews.length && !state.decisionHistoryWarning) return "";
  return `
    <section class="surface attention">
      <div class="eyebrow">Precisa da sua atencao</div>
      ${state.decisionHistoryWarning ? `<p class="warn-text">${escapeHtml(state.decisionHistoryWarning)}</p>` : ""}
      <ul class="att-list">
        ${attention.slice(0, 6).map(attentionItem).join("")}
        ${reviews.map((rv) => `
          <li class="att-item" data-goto-tab="alerts" tabindex="0" role="button">
            <span class="ticker-chip">${escapeHtml(rv.ticker)}</span>
            <span class="badge wait">VALIDAR</span>
            <span class="att-text">Trailing stop pendente de validacao: a maxima guardada nao foi confirmada e o trailing nao dispara ate voce revisar (aba Alertas).</span>
          </li>`).join("")}
      </ul>
    </section>`;
}

// Radar de oportunidades (recuperado do app original): ativos da carteira, watchlist
// e Top 10 com analistas favoraveis, do maior potencial para o menor (ou pela nota de
// atratividade do motor, se o usuario escolher). Nada calculado aqui.
function radarItems(rows) {
  const index = decisionIndexFor(rows);
  return [...index.values()]
    .filter((i) => {
      const att = i.result.asset?.attractiveness;
      return att && att.coverageOk && (att.level === "alta" || att.level === "moderada") && Number.isFinite(att.upsidePct);
    })
    .sort((a, b) => (b.result.decision === "COMPRAR") - (a.result.decision === "COMPRAR") || b.result.asset.attractiveness.upsidePct - a.result.asset.attractiveness.upsidePct);
}

function renderRadar(rows) {
  const all = radarItems(rows);
  const onlyBuy = state.radarOnlyBuy === true;
  const items = sortByScore(onlyBuy ? all.filter((i) => i.result.decision === "COMPRAR") : all, (i) => i.result, "radar").slice(0, 8);
  const buyCount = all.filter((i) => i.result.decision === "COMPRAR").length;
  const p = engineParams();
  const crit = p ? `potencial de +${p.config.attractiveUpsidePct}% ou mais, pelo menos ${p.config.minAnalysts} analista(s)${p.config.requireBuy ? " e consenso de compra" : ""}` : "";
  const body = items.length
    ? `<div class="table-wrap"><table class="radar-table cards-on-mobile"><thead><tr><th>Ativo</th><th>Analistas</th><th>Potencial</th><th>${scoreSortHeader("radar")}</th></tr></thead><tbody>
        ${items.map((i) => `<tr>
          <td class="cell-asset" data-label="Ativo"><button type="button" class="link-btn mono" data-analyze="${escapeHtml(i.ticker)}">${escapeHtml(i.ticker)}</button> <span class="muted-text">${SOURCE_LABEL[i.source] || ""}</span></td>
          <td data-label="Analistas">${consensusBadge(i.analyst)}</td>
          ${upsideCell(i.result.asset.attractiveness.upsidePct, i.analyst).replace("<td", '<td data-label="Potencial"')}
          <td class="cell-decision" data-label="Sugestao do app">${decisionWithScore(i.result, i.ticker)}</td>
        </tr>`).join("")}
      </tbody></table></div>`
    : `<p class="muted-text">${onlyBuy ? "Nenhum ativo com sugestao de compra agora." : "Nenhum ativo com analistas favoraveis entre carteira, watchlist e Top 10."}</p>`;
  return `
    <section class="surface radar">
      <div class="section-head">
        <h3>Radar de oportunidades</h3>
        <div class="seg">
          <button type="button" class="${onlyBuy ? "" : "active"}" data-radar="all">Atrativos (${all.length})</button>
          <button type="button" class="${onlyBuy ? "active" : ""}" data-radar="buy">Comprar (${buyCount})</button>
        </div>
      </div>
      ${body}
      ${crit ? `<p class="muted-text small">Seus criterios: ${escapeHtml(crit)} (Configuracoes).</p>` : ""}
    </section>`;
}

function renderChanges(rows) {
  const index = decisionIndexFor(rows);
  const H = window.DecisionHistory;
  const changes = H ? H.changesSince(state.decisionHistory, state.previousVisitAt).filter((c) => index.has(c.ticker)).slice(0, 5) : [];
  const list = changes.length
    ? `<ul class="changes">${changes.map((c) => `<li data-analyze="${escapeHtml(c.ticker)}" tabindex="0" role="button"><span class="mono">${escapeHtml(c.ticker)}</span> ${escapeHtml((DECISION_META[c.previousDecision] || {}).label || c.previousDecision)} &rarr; <strong>${escapeHtml((DECISION_META[c.decision] || {}).label || c.decision)}</strong> <span class="muted-text">${fmtDate(c.at)}</span></li>`).join("")}</ul>`
    : `<p class="muted-text">Nenhuma mudanca de sugestao desde ${state.previousVisitAt ? `a ultima visita (${fmtDate(state.previousVisitAt)})` : "o primeiro uso"}.</p>`;
  return `
    <section class="surface side-info">
      <h3>O que mudou</h3>
      ${list}
      ${renderWeightMap(rows)}
    </section>`;
}

function trailingPendingTag(result) {
  return result?.protections?.unverified?.includes("trailing")
    ? ' <button type="button" class="pending-tag" data-goto-tab="alerts" title="A maxima do trailing nao foi confirmada: o trailing nao dispara ate voce revisar">Trailing: validar</button>'
    : "";
}

const MONTH_NAMES = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

function fmtIsoDay(key) {
  const [y, m, d] = String(key || "").split("-");
  return d ? `${d}/${m}` : "-";
}

function fmtPerShare(value) {
  return Number.isFinite(value) ? `R$ ${value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}` : "-";
}

const B3_TYPE_TEXT = { JCP: "JCP", DIVIDENDO: "Dividendo", RENDIMENTO: "Rendimento", AMORTIZACAO: "Amortizacao" };
// JCP: 15% de IR retido na fonte (pessoa fisica). Dividendo e rendimento de FII: sem retencao na faixa comum.
const JCP_WITHHOLDING = 0.15;

function nextDayKey(key) {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

// Proventos do ativo no mes corrente (horario de Brasilia).
// B3: pela DATA DE PAGAMENTO, com tipo e liquido; mais os anunciados ainda a receber.
// Sem dado da B3: Yahoo, pela data ex (bruto), do historico ja buscado.
function monthDividendsFor(asset, nowMs = Date.now()) {
  const M = window.MarketData;
  const C = window.B3Calendar;
  if (!M?.heldQuantityOn || !C?.brtDateKey || !asset) return null;
  const ticker = normalizeTicker(asset.ticker);
  const today = C.brtDateKey(nowMs);
  const month = today.slice(0, 7);
  const monthLabel = MONTH_NAMES[Number(month.slice(5, 7)) - 1] || "";
  const sales = state.salesHistory.filter((s) => normalizeTicker(s.ticker) === ticker);
  let certain = true;
  // Direito = posse ate o fim da data com (o primeiro dia sem direito e o seguinte).
  const held = (firstDayWithout) => {
    const h = M.heldQuantityOn(firstDayWithout, { quantity: asset.quantity, purchases: asset.purchases, sales, createdAt: asset.createdAt });
    if (!h.certain) certain = false;
    return h.quantity;
  };

  const b3 = state.b3DividendCache.get(ticker)?.data;
  if (b3?.available && Array.isArray(b3.items)) {
    const withQty = (e) => {
      const quantity = held(nextDayKey(e.dataCom));
      const gross = quantity * e.rate;
      return { ...e, quantity, gross, net: e.type === "JCP" ? gross * (1 - JCP_WITHHOLDING) : gross, paid: Boolean(e.paymentDate && e.paymentDate <= today) };
    };
    const monthEnd = `${month}-31`;
    const recent = new Date(nowMs - 120 * 86400000).toISOString().slice(0, 10);
    const inMonth = b3.items.filter((e) => e.paymentDate && e.paymentDate.startsWith(month)).map(withQty);
    const upcoming = b3.items
      .filter((e) => (e.paymentDate ? e.paymentDate > monthEnd : e.dataCom >= recent))
      .map(withQty)
      .sort((a, b) => (a.paymentDate || "9999").localeCompare(b.paymentDate || "9999"));
    if (!inMonth.length && !upcoming.length) return null;
    const sum = (list, k) => list.reduce((acc, e) => acc + e[k], 0);
    return {
      ticker, source: "b3", monthLabel, inMonth, upcoming, certain,
      monthGross: sum(inMonth, "gross"), monthNet: sum(inMonth, "net"), upcomingNet: sum(upcoming, "net"),
      fetchedAt: b3.fetchedAt || null, stale: b3.stale === true
    };
  }

  const items = M.dividendsInMonth ? M.dividendsInMonth(state.historicalCache.get(ticker)?.dividends, nowMs) : [];
  if (!items.length) return null;
  const events = items.map((e) => {
    const quantity = held(e.exDate);
    return { ...e, quantity, gross: quantity * e.amount };
  });
  return {
    ticker, source: "yahoo", monthLabel, events, certain,
    perShare: events.reduce((acc, e) => acc + e.amount, 0),
    monthGross: events.reduce((acc, e) => acc + e.gross, 0)
  };
}

function nextExDateHtml(analyst) {
  // Data sem horario na fonte (meia-noite UTC): usar o dia como veio, sem converter fuso.
  const key = /^\d{4}-\d{2}-\d{2}/.test(String(analyst?.exDividendDate || "")) ? analyst.exDividendDate.slice(0, 10) : "";
  if (!key || !window.B3Calendar?.brtDateKey) return "";
  if (key <= window.B3Calendar.brtDateKey(Date.now())) return "";
  return `<span class="next-ex" title="Proxima data ex informada pelo Yahoo Finance (valor ainda nao divulgado pela fonte). Comprando ate a vespera, a cota tem direito.">Proxima data ex ${fmtIsoDay(key)}/${key.slice(2, 4)}</span>`;
}

// Recebido desde a entrada do ativo no app (data de cadastro; sem ela, a 1a compra registrada):
// so proventos da B3 ja PAGOS, com data com a partir da entrada e cotas com direito pelas operacoes.
function receivedDividendsFor(asset, nowMs = Date.now()) {
  const M = window.MarketData;
  const C = window.B3Calendar;
  if (!M?.heldQuantityOn || !C?.brtDateKey || !asset) return null;
  const ticker = normalizeTicker(asset.ticker);
  const b3 = state.b3DividendCache.get(ticker)?.data;
  const createdMs = Date.parse(asset.createdAt);
  const firstBuy = (Array.isArray(asset.purchases) ? asset.purchases : []).map((p) => String(p?.date || "").slice(0, 10)).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort()[0];
  const since = Number.isFinite(createdMs) ? C.brtDateKey(createdMs) : firstBuy || "";
  const base = { ticker, since, sinceKind: Number.isFinite(createdMs) ? "cadastro" : "compra" };
  if (!since) return { ...base, status: "sem-data" };
  if (!b3?.available || !Array.isArray(b3.items)) return { ...base, status: b3 ? "sem-b3" : "carregando" };
  const today = C.brtDateKey(nowMs);
  // A B3 so informa os ultimos 12 meses: entrada anterior conta a partir dai (marcado como parcial).
  const window12 = new Date(`${today}T12:00:00Z`);
  window12.setUTCFullYear(window12.getUTCFullYear() - 1);
  const windowStart = window12.toISOString().slice(0, 10);
  const partial = since < windowStart;
  const from = partial ? windowStart : since;
  const sales = state.salesHistory.filter((x) => normalizeTicker(x.ticker) === ticker);
  let certain = true;
  const events = b3.items
    .filter((e) => e.paymentDate && e.paymentDate <= today && e.dataCom >= from)
    .map((e) => {
      const h = M.heldQuantityOn(nextDayKey(e.dataCom), { quantity: asset.quantity, purchases: asset.purchases, sales, createdAt: asset.createdAt });
      if (!h.certain) certain = false;
      const gross = h.quantity * e.rate;
      return { ...e, quantity: h.quantity, gross, net: e.type === "JCP" ? gross * (1 - JCP_WITHHOLDING) : gross };
    })
    .filter((e) => e.quantity > 0)
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
  const byType = (t) => events.filter((e) => e.type === t).reduce((acc, e) => acc + e.net, 0);
  const income = events.filter((e) => e.type !== "AMORTIZACAO");
  return {
    ...base, status: "ok", events, certain, partial, from, stale: b3.stale === true, fetchedAt: b3.fetchedAt || null,
    dividends: byType("DIVIDENDO"), jcp: byType("JCP"), rendimentos: byType("RENDIMENTO"),
    amortizacao: byType("AMORTIZACAO"),
    net: income.reduce((acc, e) => acc + e.net, 0),
    gross: income.reduce((acc, e) => acc + e.gross, 0)
  };
}

function fmtIsoFull(key) {
  const [y, m, d] = String(key || "").split("-");
  return d ? `${d}/${m}/${y}` : "-";
}

function tipReceivedHtml(d) {
  const lines = d.events.slice(0, 12).map((e) => tipDividendLine({ ...e, paid: true }, true)).join("");
  const more = d.events.length > 12 ? `<p class="tip-p">+ ${d.events.length - 12} pagamento(s) anteriores no total.</p>` : "";
  const warn = [
    ...(d.partial ? [`Parcial: o ativo entrou no app em ${fmtIsoFull(d.since)}, mas a B3 informa so os ultimos 12 meses (desde ${fmtIsoFull(d.from)}).`] : []),
    ...(d.certain ? [] : ["Quantidade estimada em algum pagamento: confira no extrato."]),
    ...(d.amortizacao > 0 ? [`Amortizacao (devolucao de capital, fora do total): ${fmtCurrency(d.amortizacao)}`] : []),
    ...(d.stale ? ["A B3 nao respondeu na ultima consulta: mostrando o resultado anterior."] : [])
  ];
  return `
    <div class="tip-h"><strong>Recebido desde ${fmtIsoFull(d.from)}${d.partial ? " (parcial)" : ""}</strong><span>${escapeHtml(d.ticker)}</span></div>
    <div class="tip-divs">${lines}</div>${more}
    <p class="tip-p">Total: <strong>${fmtCurrency(d.net)}</strong> liquido (${fmtCurrency(d.gross)} bruto)</p>
    ${tipList("Atencao", warn, "warn")}
    <p class="tip-foot">B3 (empresas listadas). Desde a ${d.sinceKind === "cadastro" ? "data de cadastro do ativo no app" : "primeira compra registrada"}; cotas com direito pelas operacoes registradas ate cada data com. JCP com 15% de IR retido.</p>`;
}

// Secao: quanto cada ativo da carteira ja pagou desde que entrou no app.
function renderReceivedDividends(rows) {
  const list = rows.map((r) => ({ row: r, d: receivedDividendsFor(r.asset) })).filter((x) => x.d);
  if (!list.length) return "";
  const ok = list.filter((x) => x.d.status === "ok" && x.d.events.length);
  const loading = list.some((x) => x.d.status === "carregando");
  const sum = (k) => ok.reduce((acc, x) => acc + x.d[k], 0);
  const invested = ok.reduce((acc, x) => acc + toNumber(x.row.investedValue, 0), 0);
  const pct = (v, base) => (base > 0 ? `${(v / base * 100).toFixed(2).replace(".", ",")}%` : "-");
  const approx = (x) => (x.d.certain ? "" : "~");
  const body = ok
    .sort((a, b) => b.d.net - a.d.net)
    .map((x) => `
      <tr>
        <td data-label="Ativo"><span class="mono" ${tipAttr("received", x.d.ticker, x.d).trim()}>${escapeHtml(x.d.ticker)}</span></td>
        <td data-label="Desde">${fmtIsoFull(x.d.from)}${x.d.partial ? ' <span class="score-partial">parcial</span>' : ""}</td>
        <td class="num" data-label="Dividendos">${x.d.dividends > 0 ? fmtCurrency(x.d.dividends) : "-"}</td>
        <td class="num" data-label="JCP (liq.)">${x.d.jcp > 0 ? fmtCurrency(x.d.jcp) : "-"}</td>
        <td class="num" data-label="Rendimentos">${x.d.rendimentos > 0 ? fmtCurrency(x.d.rendimentos) : "-"}</td>
        <td class="num" data-label="Total liquido"><strong>${approx(x)}${fmtCurrency(x.d.net)}</strong></td>
        <td class="num" data-label="% do investido">${pct(x.d.net, toNumber(x.row.investedValue, 0))}</td>
        <td class="num" data-label="Pagamentos">${x.d.events.length}</td>
      </tr>`).join("");
  const none = list.filter((x) => x.d.status === "ok" && !x.d.events.length).map((x) => x.d.ticker);
  const noB3 = list.filter((x) => x.d.status === "sem-b3").map((x) => x.d.ticker);
  const noDate = list.filter((x) => x.d.status === "sem-data").map((x) => x.d.ticker);
  const partial = ok.filter((x) => x.d.partial).map((x) => x.d.ticker);
  const notes = [
    partial.length ? `Parcial (no app ha mais de 12 meses; a B3 informa so os ultimos 12): ${partial.join(", ")}.` : "",
    none.length ? `Sem pagamento desde a entrada: ${none.join(", ")}.` : "",
    noB3.length ? `Sem dado da B3: ${noB3.join(", ")}.` : "",
    noDate.length ? `Sem data de entrada no app: ${noDate.join(", ")}.` : "",
    loading ? "Carregando dados da B3..." : ""
  ].filter(Boolean).join(" ");
  return `
    <section class="surface received-dividends">
      <div class="section-head">
        <h2 class="panel-title">Proventos recebidos <span class="muted-text">desde a entrada de cada ativo no app</span></h2>
        <div class="received-total"><span>Total liquido</span><strong>${ok.some((x) => !x.d.certain || x.d.partial) ? "~" : ""}${fmtCurrency(sum("net"))}</strong><em>${pct(sum("net"), invested)} do investido</em></div>
      </div>
      ${ok.length ? `<div class="table-wrap"><table class="received-table cards-on-mobile">
        <thead><tr><th>Ativo</th><th>Desde</th><th class="num">Dividendos</th><th class="num">JCP (liq.)</th><th class="num">Rendimentos</th><th class="num">Total liquido</th><th class="num">% do investido</th><th class="num">Pagamentos</th></tr></thead>
        <tbody>${body}</tbody>
        <tfoot><tr><td>Total</td><td></td><td class="num">${fmtCurrency(sum("dividends"))}</td><td class="num">${fmtCurrency(sum("jcp"))}</td><td class="num">${fmtCurrency(sum("rendimentos"))}</td><td class="num"><strong>${fmtCurrency(sum("net"))}</strong></td><td class="num">${pct(sum("net"), invested)}</td><td class="num">${ok.reduce((acc, x) => acc + x.d.events.length, 0)}</td></tr></tfoot>
      </table></div>` : ""}
      <p class="muted-text small">Pagamentos ja feitos segundo a B3, com data com a partir da entrada do ativo no app e cotas com direito pelas operacoes registradas. JCP liquido de 15% de IR. Ativos vendidos por inteiro nao entram. Confira no informe de rendimentos.${notes ? ` ${escapeHtml(notes)}` : ""}</p>
    </section>`;
}

function dividendTagHtml(d) {
  if (!d) return "";
  const tip = tipAttr("dividend", d.ticker, d);
  const mark = d.certain ? "" : "~";
  const cls = `div-tag${d.certain ? "" : " is-uncertain"}`;
  const mon = escapeHtml(d.monthLabel.slice(0, 3));
  if (d.source === "yahoo") {
    return `<span class="${cls}"${tip}>Proventos ${mon} (data ex): ${fmtPerShare(d.perShare)}/cota${d.monthGross > 0 ? ` · ${mark}${fmtCurrency(d.monthGross)}` : ""}</span>`;
  }
  const parts = [];
  if (d.inMonth.length) {
    const pending = d.inMonth.filter((e) => !e.paid).map((e) => fmtIsoDay(e.paymentDate));
    parts.push(`<span class="${cls}"${tip}>Proventos ${mon}: ${mark}${fmtCurrency(d.monthNet)} liq.${pending.length ? ` · a pagar ${pending[0]}` : ""}</span>`);
  }
  const next = d.upcoming.find((e) => e.net > 0);
  if (next) parts.push(`<span class="div-tag div-next${d.certain ? "" : " is-uncertain"}"${tip}>A receber: ${mark}${fmtCurrency(d.upcomingNet)} liq.${next.paymentDate ? ` · ${fmtIsoDay(next.paymentDate)}` : ""}</span>`);
  return parts.join("");
}

function dividendsSummaryHtml(rows) {
  const list = rows.map((r) => monthDividendsFor(r.asset)).filter(Boolean);
  if (!list.length) return "";
  const b3 = list.filter((d) => d.source === "b3");
  const yahoo = list.filter((d) => d.source === "yahoo");
  const approx = list.some((d) => !d.certain) ? "~" : "";
  const label = escapeHtml(list[0].monthLabel);
  const net = b3.reduce((acc, d) => acc + d.monthNet, 0);
  const gross = b3.reduce((acc, d) => acc + d.monthGross, 0);
  const upcoming = b3.reduce((acc, d) => acc + d.upcomingNet, 0);
  const paying = b3.filter((d) => d.inMonth.length).length;
  const bits = [];
  if (paying) bits.push(`${approx}${fmtCurrency(net)} liquido (${fmtCurrency(gross)} bruto) com pagamento em ${label}, ${paying} ativo(s)`);
  if (upcoming > 0) bits.push(`a receber ja anunciado: ${approx}${fmtCurrency(upcoming)}`);
  if (yahoo.length) bits.push(`${yahoo.map((d) => escapeHtml(d.ticker)).join(", ")} sem dado da B3: ${fmtCurrency(yahoo.reduce((acc, d) => acc + d.monthGross, 0))} bruto pela data ex (Yahoo)`);
  if (!bits.length) return "";
  return `<p class="legend div-summary"><span class="div-tag">Proventos de ${label}</span> ${bits.join(' <span class="legend-sep">·</span> ')} <span class="legend-sep">·</span> fonte B3; confira no extrato</p>`;
}

function portfolioRowHtml(row) {
  const ticker = normalizeTicker(row.asset.ticker);
  const tone = (DECISION_META[row.decision.decision] || DECISION_META.MANTER).cls;
  const qs = row.quoteState || { status: "unavailable", label: "Indisponivel" };
  const quoteTag = qs.triggerValid ? "" : ` <span class="quote-tag quote-${qs.status}">${escapeHtml(qs.label)}</span>`;
  const quoteTime = row.quote?.quoteTime ? ` (${fmtDate(row.quote.quoteTime)})` : "";
  const priceTitle = `Cotacao: ${qs.label}${quoteTime}${qs.triggerValid ? "" : qs.analysisValid ? " — vale para analise, nao dispara gatilhos" : " — nao gera sugestoes"}`;
  const buyMore = toNumber(row.asset.buyMorePrice, NaN);
  const inBuyZone = Number.isFinite(row.currentPrice) && Number.isFinite(buyMore) && row.currentPrice <= buyMore;
  const pnlCls = !Number.isFinite(row.pnlValue) ? "" : row.pnlValue >= 0 ? "positive" : "negative";
  const name = row.asset.name || row.quote?.name || "";
  return `
    <tr class="portfolio-row tone-${tone}">
      <td class="cell-asset" data-label="Ativo"><div class="asset-line"><button type="button" class="link-btn mono" data-analyze="${escapeHtml(ticker)}" title="Ver detalhes">${escapeHtml(ticker)}</button><span class="trade-btns"><button type="button" class="trade-btn" data-action="buy-more-asset" data-id="${row.asset.id}" title="Registrar uma compra que voce fez" aria-label="Registrar compra de ${escapeHtml(ticker)}">+</button><button type="button" class="trade-btn" data-action="sell-asset" data-id="${row.asset.id}" title="Registrar uma venda que voce fez" aria-label="Registrar venda de ${escapeHtml(ticker)}">&minus;</button></span></div>${name && name !== ticker ? `<span class="asset-name">${escapeHtml(name)}</span>` : ""}${dividendTagHtml(monthDividendsFor(row.asset))}${nextExDateHtml(row.analyst)}</td>
      <td class="num" data-label="Quantidade">${fmtNumber(toNumber(row.asset.quantity), 0)}</td>
      <td class="num" data-label="Preco medio">${fmtCurrency(toNumber(row.asset.avgPrice))}</td>
      <td class="num ${inBuyZone ? "positive" : ""}" data-label="Cotacao" title="${escapeHtml(priceTitle)}${inBuyZone ? ` · na sua faixa para comprar mais (${fmtCurrency(buyMore)})` : ""}">${Number.isFinite(row.currentPrice) ? fmtCurrency(row.currentPrice) : "-"}${quoteTag}</td>
      <td class="num" data-label="Posicao" title="Investido ${fmtCurrency(row.investedValue)}">${fmtCurrency(row.currentValue)}</td>
      <td class="num ${pnlCls}" data-label="Resultado">${fmtCurrency(row.pnlValue)}<span class="sub">${fmtPct(row.pnlPct)}</span></td>
      <td class="cell-rec" data-label="Analistas">${consensusBadge(row.analyst)}</td>
      ${upsideCell(row.upsidePct, row.analyst).replace("<td", '<td data-label="Potencial"')}
      <td class="cell-decision" data-label="Sugestao do app">${decisionWithScore(row.decision, ticker)}${trailingPendingTag(row.decision)}</td>
    </tr>`;
}

function portfolioFormHtml() {
  return `
    <form id="portfolioForm" class="surface asset-form" ${state.portfolioFormOpen ? "" : "hidden"}>
      <div class="section-head"><h3 id="portfolioFormTitle">${state.portfolioFormEditing ? `Editar ${escapeHtml(state.portfolioFormEditing)}` : "Adicionar ativo"}</h3></div>
      <input type="hidden" name="id" />
      <div class="form-grid">
        <div class="field"><label>Ticker</label><input name="ticker" required placeholder="PETR4" maxlength="12" /></div>
        <div class="field"><label>Nome</label><input name="name" required placeholder="Petrobras" /></div>
        <div class="field"><label>Quantidade</label><input name="quantity" type="number" min="1" step="1" required /></div>
        <div class="field"><label>Preco medio</label><input name="avgPrice" type="number" min="0" step="0.01" required /></div>
        <div class="field"><label>Preco para comprar mais</label><input name="buyMorePrice" type="number" min="0" step="0.01" required /></div>
        <div class="field"><label>Preco de venda desejado (opcional)</label><input name="sellTargetPrice" type="number" min="0" step="0.01" /></div>
        <div class="field"><label>Trailing stop % (opcional)</label><input name="trailingStop" type="number" min="0" step="0.1" /></div>
        <div class="field"><label>Stop loss % (opcional)</label><input name="stopLoss" type="number" min="0" step="0.1" /></div>
        <div class="field span-4"><label>Observacoes</label><textarea name="notes" placeholder="Contexto da sua estrategia"></textarea></div>
      </div>
      <div class="actions">
        <button class="primary" type="submit">Salvar ativo</button>
        <button type="button" id="btnPortfolioClear">Cancelar</button>
      </div>
    </form>`;
}

// Abre o formulario recolhido (novo ativo ou edicao) e leva o foco ate ele.
function openPortfolioForm({ editing = "" } = {}) {
  state.portfolioFormOpen = true;
  state.portfolioFormEditing = editing;
  const form = document.getElementById("portfolioForm");
  if (!form) return;
  form.hidden = false;
  const title = document.getElementById("portfolioFormTitle");
  if (title) title.textContent = editing ? `Editar ${editing}` : "Adicionar ativo";
  form.scrollIntoView({ behavior: "smooth", block: "start" });
  form.querySelector(editing ? 'input[name="quantity"]' : 'input[name="ticker"]')?.focus();
}

function closePortfolioForm() {
  state.portfolioFormOpen = false;
  state.portfolioFormEditing = "";
  const form = document.getElementById("portfolioForm");
  if (!form) return;
  form.reset();
  const hidden = form.querySelector('input[name="id"]');
  if (hidden) hidden.value = "";
  form.hidden = true;
}

function renderPortfolioPanel(rows) {
  const panel = document.getElementById("panel-portfolio");
  if (!panel) return;

  // Re-render automatico nao apaga o que ja foi digitado no formulario aberto.
  const prevForm = document.getElementById("portfolioForm");
  const draft = prevForm && state.portfolioFormOpen ? [...new FormData(prevForm).entries()] : null;

  const recoveryNotice = state.portfolio.length === 0 && !state.session.user
    ? `
    <div class="card recovery-notice">
      <strong>Sua carteira esta vazia neste navegador.</strong>
      <p class="muted-text">Se voce ja tinha ativos cadastrados (por exemplo, antes de limpar o cache), entre na sua conta para recuperar da nuvem ou importe um arquivo de backup. Faca isso antes de cadastrar novos ativos.</p>
      <div class="recovery-actions">
        <button type="button" class="primary" data-action="recover-login">Entrar na conta</button>
        <button type="button" data-action="recover-import">Importar backup</button>
      </div>
    </div>`
    : "";

  panel.innerHTML = `
    ${recoveryNotice}
    ${rows.length ? renderAttention(rows) : ""}
    <section class="surface positions">
      <div class="section-head">
        <h2 class="panel-title">Posicoes <span class="muted-text">(${rows.length})</span></h2>
        <div class="head-actions">
          <button type="button" class="primary" id="btnAddAsset">+ Adicionar ativo</button>
          <button type="button" id="btnUpdateNow" title="Busca cotacoes e analistas agora (a atualizacao tambem e automatica)">Atualizar</button>
        </div>
      </div>
      <p class="legend"><span class="rec rec-neu">Analistas</span> opiniao do mercado (consenso) <span class="legend-sep">·</span> <span class="badge hold">Sugestao do app</span> leitura do app com as suas regras (stop, peso na carteira, criterios)</p>
      ${dividendsSummaryHtml(rows)}
      ${portfolioFormHtml()}
      <div class="table-wrap">
        <table class="portfolio-table cards-on-mobile">
          <thead>
            <tr>
              <th>Ativo</th>
              <th class="num">Quantidade</th>
              <th class="num">Preco medio</th>
              <th class="num">Cotacao</th>
              <th class="num">Posicao</th>
              <th class="num">Resultado</th>
              <th>Analistas</th>
              <th class="num" title="Ate o preco-alvo medio dos analistas">Potencial</th>
              <th>${scoreSortHeader("portfolio")}</th>
            </tr>
          </thead>
          <tbody>
            ${sortByScore(rows, (row) => row.decision, "portfolio").map(portfolioRowHtml).join("") || '<tr><td colspan="9" class="empty">Nenhum ativo cadastrado. Use "+ Adicionar ativo".</td></tr>'}
          </tbody>
        </table>
      </div>
    </section>
    ${rows.length ? renderReceivedDividends(rows) : ""}
    ${rows.length ? `<div class="below-grid">${renderRadar(rows)}${renderChanges(rows)}</div>` : ""}
  `;

  if (draft) {
    const form = document.getElementById("portfolioForm");
    for (const [k, v] of draft) {
      const el = form?.elements?.namedItem(k);
      if (el && "value" in el) el.value = v;
    }
  }
}

// --- Registrar operacao (compra/venda feita por voce na corretora) ------------
// Janela sobre a tela, com o ativo ja selecionado. Usa as funcoes existentes:
// registerPurchaseToPortfolio (antes "Comprei mais") e registerSaleFromPortfolio.
// Cada janela aberta tem um id de operacao: o mesmo id nunca e aplicado duas vezes
// (clique duplo, Enter repetido, reenvio), e o registro guarda esse id.

function todayLocalIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;

// Quantidade de cotas: inteiro positivo, nunca arredondado em silencio. Unica excecao:
// vender exatamente a posicao inteira (caso uma posicao antiga tenha fracao).
function parseTradeQuantity(input, exactAllowed) {
  const n = typeof input === "number" ? input : Number(String(input ?? "").trim());
  if (!Number.isFinite(n) || n <= 0) return { ok: false, error: "Informe uma quantidade maior que zero." };
  if (!Number.isInteger(n) && n !== exactAllowed) return { ok: false, error: "Use um numero inteiro de cotas (sem fracao)." };
  return { ok: true, value: n };
}

// Data mais recente ja registrada para o ativo (compras guardadas no ativo e vendas).
// Datas futuras (vendas antigas gravadas em UTC) contam como hoje.
function lastOperationDate(ticker) {
  const t = normalizeTicker(ticker);
  const today = todayLocalIso();
  let last = "";
  const consider = (value) => {
    const s = String(value || "");
    if (!ISO_DAY.test(s)) return;
    const day = s.slice(0, 10) > today ? today : s.slice(0, 10);
    if (day > last) last = day;
  };
  for (const s of state.salesHistory) if (normalizeTicker(s.ticker) === t) consider(s.date);
  const asset = state.portfolio.find((a) => normalizeTicker(a.ticker) === t);
  for (const p of Array.isArray(asset?.purchases) ? asset.purchases : []) consider(p.date);
  return last;
}

// O app usa preco medio corrente: uma operacao com data anterior a outra ja registrada
// mudaria o preco medio e o resultado de vendas passadas. Por isso so aceita a ordem certa.
function operationDateError(ticker, date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > todayLocalIso()) return "Informe uma data valida (hoje ou anterior).";
  const last = lastOperationDate(ticker);
  if (last && date < last) {
    const [y, m, d] = last.split("-");
    return `Ja existe operacao de ${normalizeTicker(ticker)} registrada em ${d}/${m}/${y}. Uma data anterior mudaria o preco medio e o resultado das vendas ja registradas: use ${d}/${m}/${y} ou uma data posterior, ou corrija a posicao em Editar.`;
  }
  return "";
}

function operationAlreadyApplied(opId) {
  if (!opId) return false;
  if (state.salesHistory.some((s) => s.id === opId)) return true;
  return state.portfolio.some((a) => Array.isArray(a.purchases) && a.purchases.some((p) => p.id === opId));
}

// Compra adicional: quantidade, preco medio (com taxas no custo) e valor investido.
function registerPurchaseToPortfolio(assetId, quantityInput, priceInput, options = {}) {
  const asset = state.portfolio.find((item) => item.id === assetId);
  if (!asset) throw new Error("Ativo nao encontrado na carteira.");
  const parsedQty = parseTradeQuantity(quantityInput);
  if (!parsedQty.ok) throw new Error(parsedQty.error);
  const quantity = parsedQty.value;
  const price = toNumber(priceInput, NaN);
  const fees = Math.max(0, toNumber(options.fees, 0));
  if (!Number.isFinite(price) || price <= 0) throw new Error("Preco unitario invalido.");
  if (operationAlreadyApplied(options.id)) throw new Error("Esta operacao ja foi registrada.");
  const date = String(options.date || todayLocalIso());
  const dateError = operationDateError(asset.ticker, date);
  if (dateError) throw new Error(dateError);

  const currentQty = Math.max(0, toNumber(asset.quantity, 0));
  const currentAvg = toNumber(asset.avgPrice, 0);
  const nextQty = currentQty + quantity;
  // Taxas e custos entram no custo de aquisicao (preco medio).
  const nextAvg = ((currentQty * currentAvg) + (quantity * price) + fees) / nextQty;
  const now = new Date().toISOString();

  asset.quantity = nextQty;
  asset.avgPrice = Number(nextAvg.toFixed(4));
  asset.updatedAt = now;
  // Historico das compras no proprio ativo (viaja com a carteira; sem tabela nova).
  asset.purchases = [
    { id: options.id || uid(), date, quantity, price, fees, note: String(options.note || "").trim(), createdAt: now },
    ...(Array.isArray(asset.purchases) ? asset.purchases : [])
  ].slice(0, 200);

  savePortfolio();
}

let _trade = null;

function tradeTotals() {
  const form = document.getElementById("tradeForm");
  if (!form || !_trade) return null;
  const asset = state.portfolio.find((a) => a.id === _trade.assetId);
  const avg = toNumber(asset?.avgPrice, 0);
  const held = Math.max(0, toNumber(asset?.quantity, 0));
  const qtyField = form.elements.quantity;
  const qtyText = String(qtyField.value || "").trim();
  // Nada de arredondar: quantidade fracionada ou ilegivel vira erro visivel.
  let qtyError = "";
  let qty = 0;
  if (qtyField.validity?.badInput) qtyError = "Quantidade invalida: use um numero inteiro de cotas.";
  else if (qtyText) {
    const parsed = parseTradeQuantity(qtyText, _trade.side === "sell" ? held : undefined);
    if (parsed.ok) qty = parsed.value; else qtyError = parsed.error;
  }
  const date = String(form.elements.date.value || "");
  const dateError = asset ? operationDateError(asset.ticker, date) : "";
  const price = toNumber(form.elements.price.value, NaN);
  const fees = Math.max(0, toNumber(form.elements.fees.value, 0));
  const gross = qty > 0 && Number.isFinite(price) ? qty * price : NaN;
  const base = { qty, price, fees, held, avg, qtyError, dateError, date };
  if (_trade.side === "buy") {
    const total = gross + fees;
    const nextAvg = qty > 0 && Number.isFinite(total) ? (held * avg + total) / (held + qty) : NaN;
    return { ...base, total, nextAvg };
  }
  const total = gross - fees;
  const pnl = Number.isFinite(total) ? total - qty * avg : NaN;
  return { ...base, total, pnl };
}

function updateTradeSummary() {
  const t = tradeTotals();
  const box = document.getElementById("tradeSummary");
  if (!t || !box) return;
  const over = _trade.side === "sell" && t.qty > t.held;
  const qtyFmt = (n) => fmtNumber(n, Number.isInteger(n) ? 0 : 2);
  const lines = _trade.side === "buy"
    ? [`<div><span>Valor total</span><strong>${fmtCurrency(t.total)}</strong></div>`,
       `<div><span>Novo preco medio</span><strong>${fmtCurrency(t.nextAvg)}</strong></div>`,
       `<div><span>Nova quantidade</span><strong>${t.qty > 0 ? qtyFmt(t.held + t.qty) : "-"}</strong></div>`]
    : [`<div><span>Valor liquido</span><strong>${fmtCurrency(t.total)}</strong></div>`,
       `<div><span>Resultado realizado</span><strong class="${Number.isFinite(t.pnl) ? (t.pnl >= 0 ? "positive" : "negative") : ""}">${fmtCurrency(t.pnl)}</strong></div>`,
       `<div><span>Fica com</span><strong>${t.qty > 0 && !over ? qtyFmt(t.held - t.qty) : "-"}</strong></div>`];
  const errors = [
    t.qtyError,
    over ? `Voce tem ${qtyFmt(t.held)} cotas: nao e possivel vender mais que a posicao.` : "",
    t.dateError
  ].filter(Boolean);
  box.innerHTML = lines.join("") + errors.map((e) => `<p class="negative trade-error">${escapeHtml(e)}</p>`).join("");
  const submit = document.getElementById("tradeSubmit");
  if (submit) submit.disabled = errors.length > 0 || !(t.qty > 0) || !(t.price > 0) || _trade.busy;
}

function openTradeDialog(side, assetId) {
  const asset = state.portfolio.find((a) => a.id === assetId);
  if (!asset) return;
  const ticker = normalizeTicker(asset.ticker);
  const quote = toNumber(state.quoteCache.get(ticker)?.data?.price, NaN);
  const held = Math.max(0, toNumber(asset.quantity, 0));
  const heldText = fmtNumber(held, Number.isInteger(held) ? 0 : 2);
  const minDate = lastOperationDate(ticker);
  _trade = { side, assetId, opId: uid(), busy: false };
  let host = document.getElementById("tradeOverlay");
  if (!host) {
    host = document.createElement("div");
    host.id = "tradeOverlay";
    document.body.appendChild(host);
  }
  const buy = side === "buy";
  host.innerHTML = `
    <div class="trade-backdrop" data-close-trade></div>
    <div class="trade-dialog" role="dialog" aria-modal="true" aria-labelledby="tradeTitle">
      <header class="trade-head">
        <div>
          <div class="eyebrow">${buy ? "Registrar compra" : "Registrar venda"} · operacao feita por voce na corretora</div>
          <h3 id="tradeTitle">${escapeHtml(ticker)} <span class="muted-text">${escapeHtml(asset.name || "")}</span></h3>
          <p class="muted-text">Posicao atual: ${heldText} cotas · preco medio ${fmtCurrency(toNumber(asset.avgPrice, NaN))}${Number.isFinite(quote) ? ` · cotacao ${fmtCurrency(quote)}` : ""}</p>
        </div>
        <button type="button" class="analysis-close" data-close-trade aria-label="Fechar">&times;</button>
      </header>
      <form id="tradeForm" novalidate>
        <div class="form-grid trade-grid">
          <div class="field">
            <label>Quantidade</label>
            <div class="qty-row">
              <input name="quantity" type="number" min="1" step="1" ${buy ? "" : `max="${held}"`} required inputmode="numeric" />
              ${buy ? "" : `<button type="button" id="tradeSellAll" title="Preenche com toda a posicao">Vender tudo (${heldText})</button>`}
            </div>
          </div>
          <div class="field">
            <label>Preco unitario (R$)</label>
            <input name="price" type="number" min="0.01" step="0.01" required inputmode="decimal" value="${Number.isFinite(quote) ? quote.toFixed(2) : ""}" />
          </div>
          <div class="field">
            <label>Data da operacao</label>
            <input name="date" type="date" required ${minDate ? `min="${minDate}"` : ""} max="${todayLocalIso()}" value="${todayLocalIso()}" />
          </div>
          <div class="field">
            <label>Taxas e custos (opcional)</label>
            <input name="fees" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0,00" />
          </div>
          <div class="field span-2">
            <label>Observacoes (opcional)</label>
            <input name="note" maxlength="200" placeholder="${buy ? "Ex: aporte mensal" : "Ex: realizacao parcial"}" />
          </div>
        </div>
        <div class="trade-summary" id="tradeSummary"></div>
        <div class="actions">
          <button type="submit" class="${buy ? "trade-confirm-buy" : "trade-confirm-sell"}" id="tradeSubmit" disabled>${buy ? "Confirmar compra" : "Confirmar venda"}</button>
          <button type="button" data-close-trade>Cancelar</button>
        </div>
      </form>
    </div>`;
  host.classList.add("open");
  const form = document.getElementById("tradeForm");
  form.oninput = updateTradeSummary;
  const sellAll = document.getElementById("tradeSellAll");
  if (sellAll) sellAll.onclick = () => { form.elements.quantity.value = String(held); updateTradeSummary(); form.elements.price.focus(); };
  form.onsubmit = (event) => {
    event.preventDefault();
    submitTrade();
  };
  updateTradeSummary();
  form.elements.quantity.focus();
}

function closeTradeDialog() {
  const host = document.getElementById("tradeOverlay");
  _trade = null;
  if (!host) return;
  host.classList.remove("open");
  host.innerHTML = "";
}

async function submitTrade() {
  if (!_trade || _trade.busy) return;
  const form = document.getElementById("tradeForm");
  const t = tradeTotals();
  if (!form || !t) return;
  const date = String(form.elements.date.value || "");
  const note = String(form.elements.note.value || "").trim();
  if (t.qtyError) return window.alert(t.qtyError);
  if (!(t.qty > 0)) return window.alert("Informe uma quantidade inteira maior que zero.");
  if (!(t.price > 0)) return window.alert("Informe o preco unitario da operacao.");
  if (t.dateError) return window.alert(t.dateError);
  if (_trade.side === "sell" && t.qty > t.held) return window.alert(`Voce tem ${t.held} cotas: nao e possivel vender mais que a posicao.`);
  const asset = state.portfolio.find((a) => a.id === _trade.assetId);
  if (!asset) return window.alert("Ativo nao encontrado na carteira.");
  const total = _trade.side === "sell" && t.qty === t.held;
  if (total && !window.confirm(`Vender todas as ${t.held} cotas de ${normalizeTicker(asset.ticker)}? A posicao sai da carteira e a venda fica em Vendas.`)) return;

  _trade.busy = true;
  const submit = document.getElementById("tradeSubmit");
  if (submit) submit.disabled = true;
  try {
    if (_trade.side === "buy") {
      registerPurchaseToPortfolio(asset.id, t.qty, t.price, { id: _trade.opId, date, fees: t.fees, note });
    } else {
      registerSaleFromPortfolio(asset.id, t.qty, t.price, {
        id: _trade.opId, date, fees: t.fees, source: "manual",
        note: note || (total ? "Venda total" : "Venda parcial")
      });
    }
  } catch (error) {
    _trade.busy = false;
    updateTradeSummary();
    window.alert(error.message || "Nao foi possivel registrar a operacao.");
    return;
  }
  closeTradeDialog();
  render();
  await updateAllData();
}

// --- Detalhes do ativo (painel lateral) ----------------------------------------

function dimensionCard(title, dim, scope) {
  if (!dim) return "";
  return `
    <article class="dim-card">
      <div class="dim-head"><span>${escapeHtml(title)}</span><span class="dim-scope">${escapeHtml(scope)}</span></div>
      <div class="level-pill tone-${LEVEL_TONE[dim.level] || "unk"}">${escapeHtml(dim.label)}</div>
      <p>${escapeHtml(dim.reason)}</p>
      ${dim.horizon ? `<p class="dim-horizon">Horizonte: ${escapeHtml(dim.horizon)}</p>` : ""}
    </article>`;
}

const PROTECTION_STATE_LABEL = { armada: "Ativa", acionada: "Acionada", pendente: "Pendente de confirmacao", "nao-validada": "Pendente de validacao" };

function renderAssetAnalysis(ticker) {
  const rows = getComputedPortfolioRows();
  const item = decisionIndexFor(rows).get(normalizeTicker(ticker));
  if (!item) return "";
  const r = item.result;
  const row = item.row;
  const list = (arr, empty) => (arr.length ? `<ul>${arr.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>` : `<p class="muted-text">${escapeHtml(empty)}</p>`);
  const protections = r.protections.items.length
    ? `<ul class="prot-list">${r.protections.items.map((p) => `<li><strong>${escapeHtml(p.label)}</strong> · <span class="prot-${p.state}">${PROTECTION_STATE_LABEL[p.state] || p.state}</span>${Number.isFinite(p.limit) ? ` · limite ${fmtCurrency(p.limit)}` : ""}${Number.isFinite(p.distancePct) && p.state === "armada" ? ` · ${fmtPct(Math.abs(p.distancePct))} de distancia` : ""}${p.note ? ` <span class="muted-text">(${escapeHtml(p.note)})</span>` : ""}</li>`).join("")}</ul>`
    : `<p class="muted-text">${item.source === "carteira" ? "Nenhuma protecao configurada (stop, trailing ou alvo de venda)." : "Ativo fora da carteira: sem protecoes."}</p>`;
  const past = (state.decisionHistory || []).filter((e) => e.ticker === item.ticker).slice(-5).reverse();
  const trailingPending = r.protections.unverified.includes("trailing");
  const fact = (label, value, cls = "") => `<div><dt>${escapeHtml(label)}</dt><dd class="${cls}">${value}</dd></div>`;
  const id = row?.asset?.id;

  const positionHtml = row ? `
    <section>
      <h4>Sua posicao</h4>
      <dl class="facts">
        ${fact("Quantidade", fmtNumber(toNumber(row.asset.quantity), 0))}
        ${fact("Preco medio", fmtCurrency(toNumber(row.asset.avgPrice)))}
        ${fact("Cotacao", `${fmtCurrency(row.currentPrice)} ${quoteTagFor(row.quoteState)}`)}
        ${fact("Investido", fmtCurrency(row.investedValue))}
        ${fact("Valor da posicao", fmtCurrency(row.currentValue))}
        ${fact("Resultado", `${fmtCurrency(row.pnlValue)} (${fmtPct(row.pnlPct)})`, Number.isFinite(row.pnlValue) ? (row.pnlValue >= 0 ? "positive" : "negative") : "")}
        ${fact("Peso na carteira", Number.isFinite(row.weightPct) ? `${row.weightKind === "upper-bound" ? "ate " : ""}${fmtNumber(row.weightPct, 1)}%` : "-")}
        ${fact("Comprar mais abaixo de", fmtCurrency(toNumber(row.asset.buyMorePrice, NaN)))}
        ${fact("Preco tecnico de venda", fmtCurrency(row.technicalSellPrice))}
      </dl>
      <div class="actions">
        <button type="button" data-action="buy-more-asset" data-id="${id}">+ Registrar compra</button>
        <button type="button" data-action="sell-asset" data-id="${id}">&minus; Registrar venda</button>
        <button type="button" data-action="edit-asset" data-id="${id}">Editar</button>
        <button type="button" class="danger-text" data-action="remove-asset" data-id="${id}" title="Apaga a posicao cadastrada (pede confirmacao); nao registra venda">Excluir da carteira</button>
      </div>
    </section>` : "";

  return `
    <div class="analysis-backdrop" data-close-analysis></div>
    <aside class="analysis-panel" role="dialog" aria-label="Detalhes de ${escapeHtml(item.ticker)}">
      <header class="analysis-head">
        <div>
          <div class="eyebrow">${SOURCE_LABEL[item.source] || ""}</div>
          <h3>${escapeHtml(item.ticker)} <span class="muted-text">${escapeHtml(item.name || "")}</span></h3>
        </div>
        <button type="button" class="analysis-close" data-close-analysis aria-label="Fechar">&times;</button>
      </header>
      <div class="split-view">
        ${analystSection(item.analyst, toNumber(item.price, NaN))}
        <section class="app-box">
          <h4>Sugestao do app</h4>
          <div>${decisionWithScore(r, item.ticker)}</div>
          <p class="analysis-headline">${escapeHtml(r.headline)}</p>
          <p class="muted-text">${r.context === "watch" ? "Avaliacao para entrada." : "Considera suas protecoes, o peso na carteira e seus criterios, alem dos analistas."}</p>
        </section>
      </div>
      ${trailingPending ? `
        <div class="pending-box">
          <strong>Trailing stop pendente de validacao.</strong>
          <span>A maxima guardada nao foi confirmada pelo historico de precos. Enquanto isso o trailing nao dispara e a compra fica bloqueada para este ativo.</span>
          <button type="button" data-goto-tab="alerts" data-close-analysis>Revisar maxima</button>
        </div>` : ""}
      ${positionHtml}
      <div class="analysis-cols">
        <section><h4>A favor</h4>${list(r.favorable, "Nenhum fator favoravel com os dados disponiveis.")}</section>
        <section><h4>Contra</h4>${list(r.contrary, "Nenhum fator contrario com os dados disponiveis.")}</section>
      </div>
      <section><h4>O que pode mudar a sugestao</h4>${list(r.conditions, "-")}</section>
      ${scoreSection(r.score, list)}
      <details class="analysis-tech">
        <summary>Mais detalhes</summary>
        <div class="dim-grid">
          ${dimensionCard("Atratividade", r.asset.attractiveness, "ativo")}
          ${dimensionCard("Tendencia (complementar)", r.asset.timing, "ativo")}
          ${dimensionCard("Risco", r.risk, r.context === "watch" ? "ativo" : "posicao")}
          ${r.position ? dimensionCard("Peso na carteira", r.position.fit, "posicao") : ""}
        </div>
        <h4>Protecoes</h4>${protections}
        <h4>Dados usados <span class="level-pill tone-${LEVEL_TONE[r.data.level] || "unk"}">${escapeHtml(r.data.label)}</span></h4>
        ${list(r.data.used.map((d) => `${d.label}: ${d.detail}`), "Nenhum dado de mercado disponivel.")}
        ${r.data.missing.length ? `<p class="warn-text">Faltam: ${escapeHtml(r.data.missing.join("; "))}</p>` : ""}
        <ul class="tech-list">
          <li>Media de 50 pregoes: ${fmtCurrency(toNumber(r.asset.timing.sma50, NaN))} · RSI: ${Number.isFinite(toNumber(r.asset.timing.rsi, NaN)) ? Math.round(r.asset.timing.rsi) : "-"}</li>
          ${r.asset.attractiveness.consensus?.available ? `<li>Conviccao do consenso: ${r.asset.attractiveness.consensus.conviction}/100 (cobertura e concordancia dos analistas; nao e probabilidade de lucro)</li>` : ""}
          ${past.length ? `<li>Sugestoes anteriores: ${past.map((e) => `${fmtDate(e.at)} ${escapeHtml((DECISION_META[e.decision] || {}).label || e.decision)}`).join(" · ")}</li>` : ""}
          <li class="muted-text">Regra ${escapeHtml(r.ruleId)} · versao ${escapeHtml(r.engineVersion)}</li>
        </ul>
      </details>
    </aside>`;
}

function scoreSection(s, list) {
  if (!s) return "";
  if (!Number.isFinite(s.value)) {
    return `<section class="score-section" id="scoreSection"><h4>Nota de atratividade <span class="score-chip score-none">Sem nota</span></h4><p class="muted-text">${escapeHtml(s.reason)}</p></section>`;
  }
  const rows = s.components.map((c) => `
    <tr>
      <td>${escapeHtml(c.label)}</td>
      <td class="num">${c.effectiveWeight !== c.weight ? `${String(c.effectiveWeight).replace(".", ",")}%` : `${c.weight}%`}</td>
      <td class="num"><span class="score-bar"><i style="width:${c.score}%"></i></span> ${c.score}</td>
      <td class="muted-text">${escapeHtml(c.detail)}</td>
    </tr>`).join("");
  return `
    <section class="score-section" id="scoreSection">
      <h4>Nota de atratividade <span class="score-chip score-${s.tone}${s.partial ? " is-partial" : ""}"><strong>${s.value}</strong><span>/100</span>${s.partial ? '<em class="score-partial">parcial</em>' : ""}</span> <span class="score-label">${escapeHtml(s.label)}</span></h4>
      <p class="muted-text small">Mede a atratividade pelos criterios abaixo; nao e probabilidade de lucro e nao substitui a sugestao do app.${s.cap ? ` Nota calculada ${s.raw}, limitada a ${s.cap.max} porque ${escapeHtml(s.cap.why)}.` : ""}${s.partial ? ` Nota parcial (${s.criteria} de 5 criterios): pesos redistribuidos entre os disponiveis; nao equivale a uma nota completa.` : ""} Mede o ativo: stop, trailing e peso na carteira entram so na sugestao do app.</p>
      <div class="table-wrap"><table class="score-table"><thead><tr><th>Criterio</th><th class="num">Peso</th><th class="num">Pontos (0-100)</th><th>Base</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="analysis-cols">
        <section><h4>Favorecem a nota</h4>${list(s.favorable, "Nenhum fator favoravel.")}</section>
        <section><h4>Prejudicam a nota</h4>${list(s.contrary, "Nenhum fator contrario.")}</section>
      </div>
      ${s.unavailable.length ? `<p class="warn-text">Indisponivel: ${escapeHtml(s.unavailable.join("; "))}</p>` : ""}
      <p class="muted-text small">${s.sources.map(escapeHtml).join("<br>")}</p>
    </section>`;
}

function openAssetAnalysis(ticker) {
  let host = document.getElementById("analysisOverlay");
  if (!host) {
    host = document.createElement("div");
    host.id = "analysisOverlay";
    document.body.appendChild(host);
  }
  const html = renderAssetAnalysis(ticker);
  if (!html) return;
  host.innerHTML = html;
  host.classList.add("open");
  host.querySelector(".analysis-close")?.focus();
}

function closeAssetAnalysis() {
  const host = document.getElementById("analysisOverlay");
  if (!host) return;
  host.classList.remove("open");
  host.innerHTML = "";
}

// --- Alertas agrupados por ativo ---------------------------------------------

function renderAlertLine(alert) {
  const status = alert.status || "active";
  const seen = alert.lastSeenAt && alert.lastSeenAt !== alert.createdAt ? `${fmtDate(alert.lastSeenAt)} (desde ${fmtDate(alert.createdAt)})` : fmtDate(alert.createdAt);
  return `
    <li class="alert-line alert-${status}">
      ${alertTypeBadge(alert.type)}
      <span class="alert-status alert-status-${status}">${ALERT_STATUS_LABEL[status] || status}</span>
      ${alertPriorityBadge(alert.priority)}
      <span class="alert-line-msg">${escapeHtml(alert.message)}${alert.origin === "manual" ? ' <span class="muted-text">(manual)</span>' : ""}</span>
      <span class="muted-text">${seen}${alert.occurrences > 1 ? ` · ${alert.occurrences}x` : ""}</span>
    </li>`;
}

function renderAlertGroups(active, rows) {
  const index = decisionIndexFor(rows);
  const groups = new Map();
  for (const alert of active) {
    const ticker = normalizeTicker(alert.ticker);
    if (!groups.has(ticker)) groups.set(ticker, []);
    groups.get(ticker).push(alert);
  }
  if (!groups.size) return '<p class="empty">Nenhum alerta ativo.</p>';
  return [...groups.entries()].map(([ticker, alerts]) => {
    const [main, ...rest] = alerts;
    const item = index.get(ticker);
    const tone = alertTone(main.type);
    return `
      <article class="alert-group tone-${tone}">
        <header>
          <button type="button" class="link-btn mono" data-analyze="${escapeHtml(ticker)}">${escapeHtml(ticker)}</button>
          ${item ? `${decisionBadge(item.result)} ${quoteTagFor(item.quoteState)}` : ""}
          ${item ? `<span class="alert-group-reason">${escapeHtml(item.result.headline)}</span>` : ""}
          <button class="small danger-text" data-action="remove-alert-ticker" data-ticker="${escapeHtml(ticker)}" title="Dispensa os alertas deste ativo (a carteira nao muda)">Dispensar</button>
        </header>
        <ul class="alert-lines">${renderAlertLine(main)}</ul>
        ${rest.length ? `<details class="alert-more"><summary>+${rest.length} outro(s) alerta(s)</summary><ul class="alert-lines">${rest.map(renderAlertLine).join("")}</ul></details>` : ""}
      </article>`;
  }).join("");
}

// --- Top 10 e watchlist: mesma decisao do indice ----------------------------

function renderTop10Summary(rows) {
  const index = decisionIndexFor(rows);
  const items = state.top10.map((t) => index.get(normalizeTicker(t.ticker))).filter(Boolean);
  if (!items.length) return "";
  const buys = items.filter((i) => i.result.decision === "COMPRAR");
  const waiting = items.filter((i) => WAIT_WORTH_SHOWING.has(i.result.ruleId));
  return `
    <p class="toolbar-note">Ranking pelo consenso dos analistas (Yahoo Finance). ${buys.length
        ? `Sugestao de compra do app: ${buys.map((i) => i.ticker).join(", ")}.`
        : "Nenhum atende hoje aos seus criterios de compra."}${waiting.length ? ` Atrativos aguardando condicao: ${waiting.map((i) => i.ticker).join(", ")}.` : ""}</p>`;
}

// Mapa de pesos (concentracao), exibido na central.
function renderWeightMap(rows) {
  const limit = window.Concentration ? window.Concentration.resolveLimits(state.settings).maxWeightToBuy : 25;
  const coverage = rows[0]?.concentrationCoverage;
  const partialWeights = coverage && !coverage.complete;
  const byWeight = rows.filter((row) => Number.isFinite(row.weightPct)).sort((a, b) => b.weightPct - a.weightPct).slice(0, 6);
  if (!byWeight.length) return "";
  const bars = byWeight.map((row) => `
    <div class="bar-row">
      <span>${escapeHtml(row.ticker)}</span>
      <span class="bar"><i class="${row.weightPct >= limit ? "bar-reduce" : "bar-buy"}" style="width:${Math.max(3, row.weightPct)}%"></i></span>
      <span class="bar-num">${row.weightKind === "upper-bound" ? "≤ " : ""}${row.weightPct.toFixed(0)}%</span>
    </div>`).join("");
  return `
    <div class="bar-group bar-group-amber">
      <div class="bar-group-title">Peso por ativo <span class="muted-text">(teto p/ aportar: ${limit}%)</span></div>
      ${partialWeights ? `<div class="toolbar-note">Pesos parciais: ${coverage.priced} de ${coverage.total} ativos cotados. "≤" indica o maximo possivel; aportes ficam bloqueados ate confirmar.</div>` : ""}
      ${bars}
    </div>`;
}

function getSummaryStats(rows) {
  const invested = rows.reduce((acc, row) => acc + toNumber(row.investedValue, 0), 0);
  // Ativos sem cotacao ficam fora do valor atual e do resultado (nunca entram pelo preco medio).
  const priced = rows.filter((row) => Number.isFinite(row.currentValue));
  const unpricedCount = rows.length - priced.length;
  const staleCount = rows.filter((row) => Number.isFinite(row.currentValue) && row.priceActionable === false).length;
  const current = priced.reduce((acc, row) => acc + row.currentValue, 0);
  const investedPriced = priced.reduce((acc, row) => acc + toNumber(row.investedValue, 0), 0);
  const unrealizedPnl = current - investedPriced;
  const realizedPnl = state.salesHistory.reduce((acc, item) => acc + toNumber(item.pnlValue, 0), 0);
  const realizedCostBasis = state.salesHistory.reduce((acc, item) => acc + toNumber(item.costBasis, 0), 0);
  const pnl = unrealizedPnl + realizedPnl;
  const totalCostBasis = investedPriced + realizedCostBasis;
  const pnlPct = totalCostBasis > 0 ? (pnl / totalCostBasis) * 100 : 0;
  const activeAlerts = getActiveAlerts().length;

  return {
    invested,
    unpricedCount,
    staleCount,
    current,
    unrealizedPnl,
    realizedPnl,
    pnl,
    pnlPct,
    assets: rows.length,
    activeAlerts,
    top10Count: state.top10.length
  };
}

function renderSummaryCards(rows) {
  const stats = getSummaryStats(rows);
  const container = document.getElementById("summaryCards");
  if (!container) return;

  // Mesma regra da central: protecao, risco de saida ou compra fundamentada.
  const actionable = rows.filter((row) => needsAttention(row.decision) || row.decision.decision === "COMPRAR").length;
  const dataNotes = [
    stats.unpricedCount ? `${stats.unpricedCount} sem cotacao (fora do total)` : "",
    stats.staleCount ? `${stats.staleCount} com cotacao desatualizada` : ""
  ].filter(Boolean).join(" · ");

  container.innerHTML = `
    <article class="kpi">
      <div class="card-label">Valor atual</div>
      <div class="card-value">${fmtCurrency(stats.current)}</div>
      ${dataNotes ? `<div class="kpi-sub accent-amber">${dataNotes}</div>` : ""}
    </article>
    <article class="kpi">
      <div class="card-label">Investido</div>
      <div class="card-value">${fmtCurrency(stats.invested)}</div>
    </article>
    <article class="kpi" title="Realizado + em aberto">
      <div class="card-label">Resultado total</div>
      <div class="card-value ${stats.pnl >= 0 ? "positive" : "negative"}">${fmtCurrency(stats.pnl)}</div>
      <div class="kpi-sub ${stats.pnl >= 0 ? "positive" : "negative"}">${fmtPct(stats.pnlPct)}</div>
    </article>
    <article class="kpi">
      <div class="card-label">Ativos</div>
      <div class="card-value">${stats.assets}</div>
    </article>
    <article class="kpi" title="Posicoes com protecao atingida, risco de saida ou sugestao de compra">
      <div class="card-label">Pedem acao</div>
      <div class="card-value ${actionable ? "accent-amber" : ""}">${actionable}</div>
    </article>
    <article class="kpi">
      <div class="card-label">Alertas ativos</div>
      <div class="card-value">${stats.activeAlerts}</div>
    </article>
  `;

  renderSidebarStatus(stats);
  document.querySelectorAll(".nav-count").forEach((el) => {
    const value = el.dataset.count === "alerts" ? stats.activeAlerts : stats.assets;
    el.textContent = value ? String(value) : "";
  });
}



function renderTop10Panel(rows = getComputedPortfolioRows()) {
  const panel = document.getElementById("panel-top10");
  if (!panel) return;
  const index = decisionIndexFor(rows);

  const rowsHtml = sortByScore(state.top10, (item) => index.get(normalizeTicker(item.ticker))?.result, "top10")
    .map((item) => {
      const evaluated = index.get(normalizeTicker(item.ticker));
      const analyst = evaluated?.analyst || { ticker: item.ticker, available: true, analystsCount: item.analystsCount, targetMean: item.targetMean, targetMax: item.targetMax, recommendationRaw: item.recommendation };
      const upside = calculateUpside(item.currentPrice, item.targetMean);
      return `
        <tr>
          <td class="num" data-label="#">${item.rank}</td>
          <td class="cell-asset" data-label="Ativo"><button type="button" class="link-btn mono" data-analyze="${escapeHtml(item.ticker)}">${escapeHtml(item.ticker)}</button><span class="asset-name">${escapeHtml(item.company || "")}</span></td>
          <td class="num" data-label="Cotacao">${fmtCurrency(item.currentPrice)}</td>
          <td class="cell-rec" data-label="Analistas">${consensusBadge(analyst)}</td>
          <td class="num" data-label="Preco-alvo medio">${fmtCurrency(item.targetMean)}</td>
          ${upsideCell(upside, analyst).replace("<td", '<td data-label="Potencial"')}
          <td class="cell-decision" data-label="Sugestao do app">${evaluated ? `${decisionWithScore(evaluated.result, item.ticker)}${evaluated.source === "carteira" ? ' <span class="muted-text">na carteira</span>' : ""}` : "-"}</td>
          <td class="cell-actions">
            <button type="button" class="small" data-action="add-top10-watchlist" data-ticker="${item.ticker}">+ Watchlist</button>
            <button type="button" class="small" data-action="add-top10-portfolio" data-ticker="${item.ticker}">+ Carteira</button>
          </td>
        </tr>
      `;
    })
    .join("");

  panel.innerHTML = `
    <div class="toolbar">
      ${renderTop10Summary(rows)}
      <button id="btnRefreshTop10">Recarregar</button>
    </div>

    ${state.top10Message ? `<p class="alert-empty">${escapeHtml(state.top10Message)}</p>` : ""}

    <div class="table-wrap">
      <table class="top10-table cards-on-mobile">
        <thead>
          <tr>
            <th class="num">#</th>
            <th>Ativo</th>
            <th class="num">Cotacao</th>
            <th>Analistas</th>
            <th class="num">Preco-alvo medio</th>
            <th class="num">Potencial</th>
            <th>${scoreSortHeader("top10")}</th>
            <th class="cell-actions">Adicionar</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || '<tr><td colspan="8" class="empty">Nenhum dado de Top 10 no momento.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
}

function registerSaleFromPortfolio(assetIdOrTicker, quantityInput, salePriceInput, options = {}) {
  const salePrice = toNumber(salePriceInput, NaN);
  const tickerOrId = String(assetIdOrTicker || "").trim();

  const asset = state.portfolio.find((item) => item.id === tickerOrId)
    || state.portfolio.find((item) => normalizeTicker(item.ticker) === normalizeTicker(tickerOrId));

  if (!asset) {
    throw new Error("Ativo nao encontrado na carteira para registrar venda.");
  }

  const currentQty = Math.max(0, toNumber(asset.quantity, 0));
  const parsedQty = parseTradeQuantity(quantityInput, currentQty);
  if (!parsedQty.ok) throw new Error(parsedQty.error);
  const quantity = parsedQty.value;
  if (quantity > currentQty) {
    throw new Error("Quantidade de venda maior que a posicao disponivel.");
  }

  if (!Number.isFinite(salePrice) || salePrice <= 0) {
    throw new Error("Preco de venda invalido.");
  }

  // Mesmo id de operacao nunca e registrado duas vezes (protecao contra duplicidade).
  if (options.id && state.salesHistory.some((s) => s.id === options.id)) {
    throw new Error("Esta venda ja foi registrada.");
  }

  const fees = Math.max(0, toNumber(options.fees, 0));
  const avgCost = toNumber(asset.avgPrice, 0);
  // Taxas e custos reduzem o valor recebido: resultado realizado liquido.
  const proceeds = quantity * salePrice - fees;
  const costBasis = quantity * avgCost;
  const pnlValue = proceeds - costBasis;
  const pnlPct = costBasis > 0 ? (pnlValue / costBasis) * 100 : 0;
  const date = String(options.date || todayLocalIso());
  const dateError = operationDateError(asset.ticker, date);
  if (dateError) throw new Error(dateError);
  const nextQty = currentQty - quantity;
  // Venda total: o ativo sai da carteira, mas o historico das compras segue com a venda.
  const closedPurchases = nextQty <= 0 && Array.isArray(asset.purchases) && asset.purchases.length ? asset.purchases : null;

  state.salesHistory.unshift({
    id: options.id || uid(),
    ticker: normalizeTicker(asset.ticker),
    assetName: asset.name || normalizeTicker(asset.ticker),
    quantity,
    salePrice,
    avgCost,
    proceeds,
    costBasis,
    pnlValue,
    pnlPct,
    fees,
    date,
    note: String(options.note || "").trim(),
    source: options.source || "manual",
    ...(closedPurchases ? { purchases: closedPurchases } : {}),
    createdAt: new Date().toISOString()
  });

  if (state.salesHistory.length > 500) {
    state.salesHistory = state.salesHistory.slice(0, 500);
  }

  if (nextQty <= 0) {
    state.portfolio = state.portfolio.filter((item) => item.id !== asset.id);
    recordPortfolioDeletion(asset.ticker);
  } else {
    asset.quantity = nextQty;
    asset.updatedAt = new Date().toISOString();
  }

  syncPortfolioAlerts();
  savePortfolio();
  saveSalesHistory();
}

function renderSalesPanel() {
  const panel = document.getElementById("panel-sales");
  if (!panel) return;

  const options = state.portfolio
    .slice()
    .sort((a, b) => normalizeTicker(a.ticker).localeCompare(normalizeTicker(b.ticker)))
    .map((asset) => `<option value="${escapeHtml(asset.id)}">${escapeHtml(normalizeTicker(asset.ticker))} - ${escapeHtml(asset.name || "Sem nome")} (Qtd ${fmtNumber(toNumber(asset.quantity), 0)})</option>`)
    .join("");

  const totalPnl = state.salesHistory.reduce((acc, item) => acc + toNumber(item.pnlValue, 0), 0);
  const totalProceeds = state.salesHistory.reduce((acc, item) => acc + toNumber(item.proceeds, 0), 0);
  const totalCost = state.salesHistory.reduce((acc, item) => acc + toNumber(item.costBasis, 0), 0);

  const rowsHtml = state.salesHistory
    .map((sale) => `
      <tr>
        <td>${fmtDate(sale.date)}</td>
        <td class="mono">${escapeHtml(sale.ticker)}</td>
        <td>${fmtNumber(toNumber(sale.quantity), 0)}</td>
        <td>${fmtCurrency(toNumber(sale.avgCost, NaN))}</td>
        <td>${fmtCurrency(toNumber(sale.salePrice, NaN))}</td>
        <td>${fmtCurrency(toNumber(sale.costBasis, NaN))}</td>
        <td>${fmtCurrency(toNumber(sale.proceeds, NaN))}</td>
        <td class="${toNumber(sale.pnlValue, 0) >= 0 ? "positive" : "negative"}">${fmtCurrency(toNumber(sale.pnlValue, NaN))}</td>
        <td class="${toNumber(sale.pnlPct, 0) >= 0 ? "positive" : "negative"}">${fmtPct(toNumber(sale.pnlPct, NaN))}</td>
        <td>${escapeHtml(sale.note || "-")}</td>
        <td><button class="danger" data-action="remove-sale-record" data-id="${sale.id}">Remover</button></td>
      </tr>
    `)
    .join("");

  panel.innerHTML = `

    <section class="cards" style="margin-top:0;margin-bottom:10px">
      <article class="card">
        <div class="card-label">Total vendido</div>
        <div class="card-value">${fmtCurrency(totalProceeds)}</div>
      </article>
      <article class="card">
        <div class="card-label">Custo das vendas</div>
        <div class="card-value">${fmtCurrency(totalCost)}</div>
      </article>
      <article class="card">
        <div class="card-label">Resultado realizado</div>
        <div class="card-value ${totalPnl >= 0 ? "positive" : "negative"}">${fmtCurrency(totalPnl)}</div>
      </article>
      <article class="card">
        <div class="card-label">Qtd de vendas</div>
        <div class="card-value">${fmtNumber(state.salesHistory.length, 0)}</div>
      </article>
    </section>

    <form id="salesForm">
      <div class="form-grid">
        <div class="field span-2">
          <label>Ativo em carteira</label>
          <select name="assetId" required>
            <option value="">Selecione...</option>
            ${options}
          </select>
        </div>
        <div class="field">
          <label>Data da venda</label>
          <input name="date" type="date" value="${todayLocalIso()}" max="${todayLocalIso()}" required />
        </div>
        <div class="field">
          <label>Quantidade vendida</label>
          <input name="quantity" type="number" min="1" step="1" required />
        </div>
        <div class="field">
          <label>Preco de venda</label>
          <input name="salePrice" type="number" min="0.01" step="0.01" required />
        </div>
        <div class="field span-2">
          <label>Observacao (opcional)</label>
          <input name="note" placeholder="Ex: realizacao parcial apos alvo" />
        </div>
      </div>
      <div class="actions">
        <button class="primary" type="submit">Registrar venda</button>
      </div>
    </form>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Data</th>
            <th>Ticker</th>
            <th>Qtd</th>
            <th>Custo medio</th>
            <th>Preco venda</th>
            <th>Custo total</th>
            <th>Valor venda</th>
            <th>Lucro/Prejuizo R$</th>
            <th>Lucro/Prejuizo %</th>
            <th>Obs</th>
            <th>Acao</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || '<tr><td colspan="11" class="empty">Nenhuma venda registrada.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
}


function alertTone(type) {
  const t = String(type || "").toLowerCase();

  if (
    t === SELL_SIGNAL_TYPES.TARGET.toLowerCase() ||
    t === SELL_SIGNAL_TYPES.TRAILING.toLowerCase() ||
    t === SELL_SIGNAL_TYPES.STOP_LOSS.toLowerCase() ||
    t === SELL_SIGNAL_TYPES.VOLUME_DROP.toLowerCase()
  ) return "sell";

  if (t === "recompra atingida" || t === "oportunidade analistas") return "buy";

  if (
    t === SELL_SIGNAL_TYPES.RSI.toLowerCase() ||
    t === SELL_SIGNAL_TYPES.TREND.toLowerCase() ||
    t === SELL_SIGNAL_TYPES.ANALYST_NEAR_TARGET.toLowerCase()
  ) return "warn";

  return "hold";
}

function getSignalMeaning(type) {
  const t = String(type || "").toLowerCase();

  if (t === SELL_SIGNAL_TYPES.RSI.toLowerCase()) {
    return "RSI extremo: o ativo pode estar esticado no curto prazo, com chance maior de correcao ou consolidacao.";
  }

  if (t === SELL_SIGNAL_TYPES.TREND.toLowerCase()) {
    return "Perda de tendencia: o preco perdeu forca da tendencia principal (ex.: abaixo da media), exigindo mais cautela.";
  }

  if (t === SELL_SIGNAL_TYPES.TARGET.toLowerCase()) {
    return "Preco-alvo atingido: o preco chegou no alvo de venda definido para a posicao.";
  }

  if (t === SELL_SIGNAL_TYPES.TRAILING.toLowerCase()) {
    return "Trailing stop acionado: apos uma maxima, o preco recuou alem do limite de protecao configurado.";
  }

  if (t === SELL_SIGNAL_TYPES.STOP_LOSS.toLowerCase()) {
    return "Stop loss acionado: o preco caiu abaixo do limite de perda definido para proteger o capital.";
  }

  if (t === SELL_SIGNAL_TYPES.VOLUME_DROP.toLowerCase()) {
    return "Queda com volume: o ativo caiu com volume acima da media, sugerindo pressao vendedora mais forte.";
  }

  if (t === SELL_SIGNAL_TYPES.ANALYST_NEAR_TARGET.toLowerCase()) {
    return "Proximo do alvo dos analistas: preco atual perto do alvo medio, com potencial de alta mais limitado.";
  }

  if (t === "recompra atingida") {
    return "Recompra atingida: o preco chegou na faixa que voce definiu para aumentar posicao.";
  }

  if (t === "oportunidade analistas") {
    return "Oportunidade analistas: potencial atrativo, cobertura de analistas e consenso favoravel.";
  }

  if (t === "monitorar") {
    return "Monitorar: ticker acompanhado sem gatilho critico no momento.";
  }

  return "Sinal de monitoramento para apoiar sua decisao.";
}

function alertTypeBadge(type) {
  const tone = alertTone(type);
  const cls = tone === "sell" ? "sell" : tone === "buy" ? "buy" : tone === "warn" ? "warn" : "hold";
  const meaning = getSignalMeaning(type);
  return `<span class="badge ${cls}" title="${escapeHtml(meaning)}">${escapeHtml(type || "-")}</span>`;
}

const ALERT_STATUS_LABEL = {
  active: "Ativo",
  "needs-update": "Precisa atualizar",
  resolved: "Resolvido"
};


// Revisao manual da maxima do trailing: so quando o historico nao permite concluir.
// Enquanto pendente, o trailing desse ativo NAO dispara.
function renderTrailingReviews() {
  const reviews = getTrailingReviews();
  if (!reviews.length) return "";
  const items = reviews.map(({ ticker, meta, stored }) => {
    const suggested = toNumber(meta?.suggestedHigh, NaN);
    const why = meta?.reason || (meta ? "maxima alterada depois da ultima validacao" : "maxima ainda nao conferida com o historico de precos");
    return `
      <li class="review-item">
        <div><strong class="mono">${escapeHtml(ticker)}</strong> · trailing pendente de validacao: maxima guardada ${fmtCurrency(stored)}</div>
        <div class="muted-text">${escapeHtml(why)}. Enquanto isso o trailing deste ativo nao dispara e a compra fica bloqueada. Escolha uma opcao:</div>
        <div class="actions">
          ${Number.isFinite(suggested) ? `<button type="button" class="primary" data-trailing-action="use-history" data-ticker="${escapeHtml(ticker)}">Usar maxima do historico (${fmtCurrency(suggested)})</button>` : ""}
          <button type="button" data-trailing-action="keep" data-ticker="${escapeHtml(ticker)}">Manter ${fmtCurrency(stored)}</button>
          <button type="button" data-trailing-action="restart" data-ticker="${escapeHtml(ticker)}">Recomecar pelo preco atual</button>
        </div>
      </li>`;
  }).join("");
  return `<section class="surface review-box"><div class="eyebrow">Trailing stop: validacao pendente (${reviews.length})</div><ul class="review-list">${items}</ul></section>`;
}

function renderAlertsPanel(rows = []) {
  const panel = document.getElementById("panel-alerts");
  if (!panel) return;

  const A = window.Alerts;
  const sorted = A ? A.sortAlerts(state.alerts) : state.alerts;
  const active = A ? sorted.filter(A.isActiveAlert) : sorted;
  const resolved = A ? sorted.filter((a) => !A.isActiveAlert(a)) : [];
  // Um bloco por ativo, com a sugestao do app (mesma da carteira).
  const activeHtml = renderAlertGroups(active, rows);
  const reviewsHtml = renderTrailingReviews();
  const resolvedHtml = resolved.map(renderAlertLine).join("");

  panel.innerHTML = `
    ${reviewsHtml}
    <div class="toolbar">
      <p class="toolbar-note">${active.length} alerta(s) ativo(s). O mesmo gatilho repetido atualiza o alerta existente.</p>
      <button type="button" class="danger-text" id="btnClearAlerts"${state.alerts.length ? "" : " disabled"}>Limpar alertas</button>
    </div>
    <div class="alert-groups">${activeHtml}</div>
    <details class="surface add-alert">
      <summary>+ Novo alerta manual</summary>
    <form id="addAlertForm">
      <div class="form-grid">
        <div class="field">
          <label>Buscar por nome</label>
          <input name="name" placeholder="Ex: Petrobras (opcional)" autocomplete="off" />
        </div>
        <div class="field">
          <label>Ticker (obrigatorio)</label>
          <input name="ticker" required placeholder="Ex: PETR4" maxlength="12" style="text-transform:uppercase" autocomplete="off" />
        </div>
        <div class="field">
          <label>Tipo</label>
          <select name="type">
            <option value="alerta manual">Alerta manual</option>
            <option value="monitorar">Monitorar</option>
            <option value="recompra atingida">Recompra atingida</option>
            <option value="stop loss">Stop loss</option>
            <option value="alvo atingido">Alvo atingido</option>
          </select>
        </div>
        <div class="field">
          <label>Mensagem / Observacao</label>
          <input name="message" placeholder="Ex: acompanhar suporte em 30.00" />
        </div>
        <div class="field">
          <label>Prioridade</label>
          <select name="priority">
            <option value="media">Media</option>
            <option value="alta">Alta</option>
            <option value="baixa">Baixa</option>
          </select>
        </div>
      </div>
      <div class="actions">
        <button class="primary" type="submit">+ Adicionar alerta</button>
        <button type="button" id="btnClearAlertForm">Limpar</button>
      </div>
    </form>
    </details>
    <details class="alert-history"${resolved.length ? "" : " hidden"}>
      <summary>Alertas resolvidos (${resolved.length})</summary>
      <ul class="alert-lines">${resolvedHtml}</ul>
    </details>
    <details class="legend-box">
      <summary>O que significa cada alerta</summary>
      <div class="toolbar-note">Precisa atualizar: o gatilho aconteceu, mas a cotacao atual nao e confiavel para confirma-lo.</div>
      <div class="toolbar-note">RSI extremo: indicador em faixa de sobrecompra, sugerindo movimento esticado.</div>
      <div class="toolbar-note">Perda de tendencia: preco abaixo da media de 50 dias.</div>
      <div class="toolbar-note">Preco-alvo atingido: preco atual chegou no alvo de venda definido.</div>
      <div class="toolbar-note">Trailing stop acionado: preco recuou mais que o limite apos renovar maxima.</div>
      <div class="toolbar-note">Stop loss acionado: preco caiu abaixo do limite de protecao.</div>
      <div class="toolbar-note">Queda com volume: queda relevante com volume acima da media dos pregoes anteriores.</div>
      <div class="toolbar-note">Recompra atingida: preco chegou na faixa para comprar mais definida na carteira (nao e, sozinha, recomendacao de compra).</div>
      <div class="toolbar-note">Oportunidade analistas: emitida quando o app sugere COMPRAR (analistas atendem aos seus criterios, a carteira comporta e nao ha protecao pendente).</div>
    </details>
  `;
}

function renderWatchlistPanel(rows = getComputedPortfolioRows()) {
  const panel = document.getElementById("panel-watchlist");
  if (!panel) return;
  const index = decisionIndexFor(rows);

  const rowsHtml = sortByScore(state.watchlist, (item) => index.get(normalizeTicker(item.ticker))?.result, "watch")
    .map((item) => {
      const ticker = normalizeTicker(item.ticker);
      const evaluated = index.get(ticker);
      const quote = state.quoteCache.get(ticker)?.data || {};
      const analyst = evaluated?.analyst || state.analystCache.get(ticker)?.data || null;
      const price = toNumber(evaluated?.price ?? quote.price, NaN);
      const desired = toNumber(item.buyDesiredPrice, NaN);
      const atDesired = Number.isFinite(price) && Number.isFinite(desired) && price <= desired;
      return `
        <tr>
          <td class="cell-asset" data-label="Ativo"><button type="button" class="link-btn mono" data-analyze="${escapeHtml(ticker)}">${escapeHtml(ticker)}</button><span class="asset-name">${escapeHtml(item.name || quote.name || "")}</span></td>
          <td class="num ${atDesired ? "positive" : ""}" data-label="Cotacao">${fmtCurrency(price)} ${evaluated ? quoteTagFor(evaluated.quoteState) : ""}</td>
          <td class="num" data-label="Preco desejado" title="${atDesired ? "Cotacao no seu preco desejado ou abaixo" : ""}">${fmtCurrency(desired)}</td>
          <td class="cell-rec" data-label="Analistas">${consensusBadge(analyst)}</td>
          ${upsideCell(toNumber(evaluated?.result?.upsidePct, NaN), analyst).replace("<td", '<td data-label="Potencial"')}
          <td class="cell-decision" data-label="Sugestao do app">${evaluated ? decisionWithScore(evaluated.result, ticker) : "-"}</td>
          <td data-label="Observacao">${escapeHtml(item.notes || "-")}</td>
          <td class="cell-actions"><button type="button" class="small danger-text" data-action="remove-watch" data-id="${item.id}">Remover</button></td>
        </tr>
      `;
    })
    .join("");

  panel.innerHTML = `

    <details class="surface add-watch"${state.watchFormOpen || !state.watchlist.length ? " open" : ""}>
      <summary>+ Adicionar a watchlist</summary>
    <form id="watchlistForm">
      <div class="form-grid">
        <div class="field">
          <label>Ticker</label>
          <input name="ticker" required placeholder="VALE3" maxlength="12" />
        </div>
        <div class="field">
          <label>Nome</label>
          <input name="name" required placeholder="Vale" />
        </div>
        <div class="field">
          <label>Preco compra desejado</label>
          <input name="buyDesiredPrice" type="number" min="0" step="0.01" required />
        </div>
        <div class="field span-2">
          <label>Observacao</label>
          <input name="notes" placeholder="Ponto de interesse" />
        </div>
      </div>
      <div class="actions">
        <button class="primary" type="submit">Adicionar</button>
      </div>
    </form>
    </details>

    <div class="table-wrap">
      <table class="watch-table cards-on-mobile">
        <thead>
          <tr>
            <th>Ativo</th>
            <th class="num">Cotacao</th>
            <th class="num">Preco desejado</th>
            <th>Analistas</th>
            <th class="num">Potencial</th>
            <th>${scoreSortHeader("watch")}</th>
            <th>Observacao</th>
            <th class="cell-actions"></th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || '<tr><td colspan="8" class="empty">Nenhum item na watchlist.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
}

// Criterios de oportunidade: os mesmos campos do app original, agora usados pelo app
// para sugerir compra (lib/evaluation.js engineParamsFor). Nunca anulam stop, trailing
// ou alvo de venda.
const OPPORTUNITY_DEFAULTS = { opportunityMinUpsidePct: 25, opportunityMinAnalysts: 5, opportunityRequireBuy: true };

function renderOpportunitySettings() {
  const lim = window.Engine?.USER_PARAMS || { minAnalysts: { min: 1, max: 20 }, attractiveUpsidePct: { min: 5, max: 50 } };
  return `
    <h3>Criterios de oportunidade</h3>
    <p class="toolbar-note">O app so sugere comprar quando os analistas atendem a estes criterios e a carteira comporta. A media de 50 pregoes aparece como informacao, sem bloquear.</p>
    <div class="form-grid">
      <div class="field">
        <label>Potencial minimo ate o preco-alvo (%)</label>
        <input name="opportunityMinUpsidePct" type="number" min="${lim.attractiveUpsidePct.min}" max="${lim.attractiveUpsidePct.max}" step="1" value="${toNumber(state.settings.opportunityMinUpsidePct, OPPORTUNITY_DEFAULTS.opportunityMinUpsidePct)}" />
      </div>
      <div class="field">
        <label>Minimo de analistas</label>
        <input name="opportunityMinAnalysts" type="number" min="${lim.minAnalysts.min}" max="${lim.minAnalysts.max}" step="1" value="${toNumber(state.settings.opportunityMinAnalysts, OPPORTUNITY_DEFAULTS.opportunityMinAnalysts)}" />
      </div>
      <div class="field span-2">
        <label class="check">
          <input name="opportunityRequireBuy" type="checkbox" ${state.settings.opportunityRequireBuy !== false ? "checked" : ""} />
          Exigir consenso de compra (desmarcado, consenso "manter" com potencial suficiente tambem conta)
        </label>
      </div>
    </div>
    <button type="button" id="btnEngineDefaults">Restaurar padroes (25%, 5 analistas, exigir compra)</button>`;
}

function renderSettingsPanel() {
  const panel = document.getElementById("panel-settings");
  if (!panel) return;

  const cloudStatus = escapeHtml(getCloudStatusText());
  const accountEmail = escapeHtml(state.session.user?.email || "");

  panel.innerHTML = `
    <div class="panel-section">
      <h3>Conta e nuvem</h3>
      <p class="toolbar-note">Use a mesma conta em outra maquina para puxar os mesmos dados salvos no banco em nuvem.</p>
      <p class="toolbar-note">Status atual: ${cloudStatus}</p>
      <form id="cloudAuthForm">
        <div class="form-grid">
          <div class="field span-2">
            <label>E-mail da conta</label>
            <input name="cloudEmail" type="email" placeholder="voce@exemplo.com" value="${accountEmail}" />
          </div>
          <div class="field span-2">
            <label>Senha</label>
            <input name="cloudPassword" type="password" placeholder="Sua senha da conta" />
          </div>
          <div class="field span-2">
            <label style="display:flex;align-items:center;gap:8px">
              <input name="cloudAutoSync" type="checkbox" ${state.settings.cloudAutoSync ? "checked" : ""} />
              Sincronizar automaticamente apos alteracoes locais
            </label>
          </div>
        </div>
        <div class="actions">
          <button class="primary" type="button" id="btnCloudRegister">Criar conta</button>
          <button type="button" id="btnCloudLogin">Entrar</button>
          <button type="button" id="btnCloudLogout">Sair</button>
          <button type="button" id="btnCloudSyncNow">Sincronizar agora</button>
          <div class="backup-actions" style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn" id="btnExportBackup">Exportar carteira (backup)</button>
            <button type="button" class="btn" id="btnImportBackup">Importar backup</button>
            ${readUpgradeBackup() ? `<button type="button" class="btn" id="btnRestoreUpgrade" title="Copia feita automaticamente antes da versao atual">Restaurar copia automatica</button>` : ""}
            <input type="file" id="inputImportBackup" accept="application/json,.json" style="display:none" />
          </div>
        </div>
      </form>
    </div>

    <form id="settingsForm">
      <div class="panel-section">
        ${renderOpportunitySettings()}
      </div>
      <div class="panel-section">
        <h3>Carteira</h3>
        <div class="form-grid">
          <div class="field">
            <label>Teto de peso para comprar mais (% da carteira)</label>
            <input name="maxWeightToBuy" type="number" min="1" max="100" step="1" value="${toNumber(state.settings.maxWeightToBuy, 25)}" />
          </div>
          <div class="field">
            <label>Peso a partir do qual sugerir reduzir (%)</label>
            <input name="rebalanceWeight" type="number" min="1" max="100" step="1" value="${toNumber(state.settings.rebalanceWeight, 35)}" />
          </div>
          <div class="field span-2">
            <label class="check">
              <input name="notifySellTarget" type="checkbox" ${state.settings.notifySellTarget ? "checked" : ""} />
              Avisar no navegador quando o preco de venda desejado for atingido
            </label>
          </div>
        </div>
      </div>
      <details class="panel-section advanced">
        <summary>Avancado</summary>
        <p class="toolbar-note">So altere se souber o que esta fazendo. Vazio = padrao do app publicado.</p>
        <div class="form-grid">
          <div class="field span-2">
            <label>Endereco do servidor (API)</label>
            <input name="apiBaseUrl" placeholder="Vazio = mesmo endereco do site" value="${escapeHtml(state.settings.apiBaseUrl)}" />
          </div>
          <div class="field">
            <label>Atualizacao automatica (segundos)</label>
            <input name="autoRefreshSec" type="number" min="10" step="5" value="${Math.round(toNumber(state.settings.autoRefreshMs, 60000) / 1000)}" />
          </div>
          <div class="field span-2">
            <label>Caminho do Top 10</label>
            <input name="backendTop10Endpoint" value="${escapeHtml(state.settings.backendTop10Endpoint)}" />
          </div>
          <div class="field span-2">
            <label>Caminho dos analistas por ativo</label>
            <input name="backendAnalystEndpoint" value="${escapeHtml(state.settings.backendAnalystEndpoint)}" />
          </div>
        </div>
        <div class="actions"><button type="button" id="btnForceRefresh" title="Descarta o que esta guardado e busca tudo de novo">Recarregar todos os dados</button></div>
      </details>
      <div class="actions">
        <button class="primary" type="submit">Salvar configuracoes</button>
      </div>
    </form>
  `;
}

function render() {
  if (isUserTyping()) {
    _renderPending = true;
    return;
  }
  _renderPending = false;
  const rows = getComputedPortfolioRows();
  renderSummaryCards(rows);
  renderPortfolioPanel(rows);
  renderSalesPanel();
  renderTop10Panel(rows);
  renderAlertsPanel(rows);
  renderWatchlistPanel(rows);
  renderSettingsPanel();
  renderActiveTab();
  bindEvents();
}

function renderActiveTab() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    const isActive = btn.dataset.tab === state.activeTab;
    btn.classList.toggle("active", isActive);
    if (isActive && btn.dataset.title) {
      const title = document.getElementById("pageTitle");
      if (title) title.textContent = btn.dataset.title;
    }
  });

  const map = {
    portfolio: "panel-portfolio",
    sales: "panel-sales",
    top10: "panel-top10",
    alerts: "panel-alerts",
    watchlist: "panel-watchlist",
    settings: "panel-settings"
  };

  Object.entries(map).forEach(([tab, panelId]) => {
    const panel = document.getElementById(panelId);
    if (!panel) return;
    panel.classList.toggle("active", tab === state.activeTab);
  });
}

// Acoes de uma posicao (tabela da carteira e painel de analise usam as mesmas).
async function handlePortfolioAction(action, id) {
  if (action === "recover-login" || action === "recover-import") {
    state.activeTab = "settings";
    renderActiveTab();
    if (action === "recover-import") {
      document.getElementById("inputImportBackup")?.click();
    } else {
      const emailInput = document.querySelector('#cloudAuthForm input[name="cloudEmail"]');
      emailInput?.scrollIntoView({ behavior: "smooth", block: "center" });
      emailInput?.focus();
    }
    return;
  }

  const asset = state.portfolio.find((a) => a.id === id);
  if (!asset) return;

  if (action === "sell-asset") {
    openTradeDialog("sell", asset.id);
    return;
  }
  if (action === "buy-more-asset") {
    openTradeDialog("buy", asset.id);
    return;
  }
  if (action === "remove-asset") {
    const qty = fmtNumber(toNumber(asset.quantity, 0), 0);
    if (!window.confirm(`Excluir ${asset.ticker} da carteira (${qty} cotas)?

Isto apaga a posicao cadastrada, nao registra venda. Para registrar uma venda, use "Registrar venda".`)) return;
    const removed = state.portfolio.find((a) => a.id === id);
    state.portfolio = state.portfolio.filter((a) => a.id !== id);
    if (removed) recordPortfolioDeletion(removed.ticker);
    savePortfolio();
    if (state.portfolio.length === 0) {
      localStorage.setItem(STORAGE_KEYS.portfolioLastGood, "[]");
    }
    render();
    return;
  }

  if (action === "edit-asset") {
    const form = document.getElementById("portfolioForm");
    if (!form) return;
    form.querySelector('input[name="id"]').value = asset.id;
    form.querySelector('input[name="ticker"]').value = asset.ticker || "";
    form.querySelector('input[name="name"]').value = asset.name || "";
    form.querySelector('input[name="quantity"]').value = toNumber(asset.quantity, 0);
    form.querySelector('input[name="avgPrice"]').value = toNumber(asset.avgPrice, 0);
    form.querySelector('input[name="buyMorePrice"]').value = toNumber(asset.buyMorePrice, 0);
    form.querySelector('input[name="sellTargetPrice"]').value = Number.isFinite(toNumber(asset.sellTargetPrice, NaN)) ? toNumber(asset.sellTargetPrice, NaN) : "";
    form.querySelector('input[name="trailingStop"]').value = Number.isFinite(toNumber(asset.trailingStop, NaN)) ? toNumber(asset.trailingStop, NaN) : "";
    form.querySelector('input[name="stopLoss"]').value = Number.isFinite(toNumber(asset.stopLoss, NaN)) ? toNumber(asset.stopLoss, NaN) : "";
    form.querySelector('textarea[name="notes"]').value = asset.notes || "";
    openPortfolioForm({ editing: asset.ticker });
    return;
  }
}

function bindEvents() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.onclick = () => {
      state.activeTab = btn.dataset.tab || "portfolio";
      renderActiveTab();
    };
  });

  const portfolioForm = document.getElementById("portfolioForm");
  if (portfolioForm) {
    attachStockAutocomplete(portfolioForm, {
      nameFieldName: "name",
      tickerFieldName: "ticker"
    });

    portfolioForm.onsubmit = async (event) => {
      event.preventDefault();
      const fd = new FormData(portfolioForm);
      const id = String(fd.get("id") || "").trim();
      const ticker = normalizeTicker(fd.get("ticker"));
      const asset = {
        id: id || uid(),
        ticker,
        name: String(fd.get("name") || "").trim(),
        quantity: toNumber(fd.get("quantity"), 0),
        avgPrice: toNumber(fd.get("avgPrice"), 0),
        buyMorePrice: toNumber(fd.get("buyMorePrice"), 0),
        sellTargetPrice: toNumber(fd.get("sellTargetPrice"), NaN),
        trailingStop: toNumber(fd.get("trailingStop"), NaN),
        stopLoss: toNumber(fd.get("stopLoss"), NaN),
        notes: String(fd.get("notes") || "").trim(),
        updatedAt: new Date().toISOString()
      };

      if (!asset.ticker || !asset.name || asset.quantity <= 0 || asset.avgPrice <= 0 || asset.buyMorePrice <= 0) {
        window.alert("Preencha ticker, nome, quantidade, preco medio e preco para comprar mais.");
        return;
      }

      const existingIndex = state.portfolio.findIndex((a) => a.id === asset.id);
      // Trailing ligado agora: o periodo da maxima comeca aqui (maxima antiga descartada).
      const previousTrailing = existingIndex >= 0 ? toNumber(state.portfolio[existingIndex].trailingStop, NaN) : NaN;
      if (toNumber(asset.trailingStop, NaN) > 0 && !(previousTrailing > 0)) {
        asset.trailingSince = new Date().toISOString();
        delete state.trailingHighs[ticker];
        delete state.trailingMeta[ticker];
        saveTrailingHighs();
      } else if (!(toNumber(asset.trailingStop, NaN) > 0)) {
        asset.trailingSince = null;
      }
      if (existingIndex >= 0) {
        state.portfolio[existingIndex] = {
          ...state.portfolio[existingIndex],
          ...asset
        };
      } else {
        state.portfolio.push({
          ...asset,
          createdAt: new Date().toISOString()
        });
      }

      delete state.dismissedTickers[ticker];
      saveDismissedTickers();
      ensureTickerAlert(ticker);

      savePortfolio();
      closePortfolioForm();
      render();
      await updateAllData();
    };
  }

  const btnPortfolioClear = document.getElementById("btnPortfolioClear");
  if (btnPortfolioClear && portfolioForm) {
    btnPortfolioClear.onclick = () => closePortfolioForm();
  }

  const btnUpdateNow = document.getElementById("btnUpdateNow");
  if (btnUpdateNow) {
    btnUpdateNow.onclick = () => updateAllData();
  }

  const btnRefreshQuotesNow = document.getElementById("btnRefreshQuotesNow");
  if (btnRefreshQuotesNow) {
    btnRefreshQuotesNow.onclick = () => forceRefreshMarketData();
  }

  const watchlistForm = document.getElementById("watchlistForm");
  if (watchlistForm) {
    // Mantem aberto/fechado entre as atualizacoes automaticas.
    const addWatch = watchlistForm.closest("details");
    if (addWatch) addWatch.ontoggle = () => { state.watchFormOpen = addWatch.open; };
    attachStockAutocomplete(watchlistForm, {
      nameFieldName: "name",
      tickerFieldName: "ticker"
    });

    watchlistForm.onsubmit = async (event) => {
      event.preventDefault();
      const fd = new FormData(watchlistForm);
      const ticker = normalizeTicker(fd.get("ticker"));

      if (!ticker) {
        window.alert("Ticker invalido.");
        return;
      }

      const exists = state.watchlist.some((item) => normalizeTicker(item.ticker) === ticker);
      if (exists) {
        window.alert("Ticker ja esta na watchlist.");
        return;
      }

      state.watchlist.push({
        id: uid(),
        ticker,
        name: String(fd.get("name") || "").trim(),
        buyDesiredPrice: toNumber(fd.get("buyDesiredPrice"), NaN),
        notes: String(fd.get("notes") || "").trim(),
        createdAt: new Date().toISOString()
      });

      delete state.dismissedTickers[ticker];
      saveDismissedTickers();

      saveWatchlist();
      watchlistForm.reset();
      render();
      await updateAllData();
    };
  }

  const settingsForm = document.getElementById("settingsForm");
  if (settingsForm) {
    settingsForm.onsubmit = (event) => {
      event.preventDefault();
      const fd = new FormData(settingsForm);

      state.settings.apiBaseUrl = sanitizeApiBaseUrl(String(fd.get("apiBaseUrl") || state.settings.apiBaseUrl));
      state.settings.autoRefreshMs = Math.max(10000, Math.round(toNumber(fd.get("autoRefreshSec"), 60) * 1000));
      state.settings.backendTop10Endpoint = String(fd.get("backendTop10Endpoint") || "/api/market/top10-analysts").trim();
      state.settings.backendAnalystEndpoint = String(fd.get("backendAnalystEndpoint") || "/api/market/analyst").trim();
      state.settings.cloudAutoSync = fd.get("cloudAutoSync") === "on" ? true : state.settings.cloudAutoSync;
      state.settings.notifySellTarget = fd.get("notifySellTarget") === "on";
      state.settings.opportunityRequireBuy = fd.get("opportunityRequireBuy") === "on";
      // Criterios de oportunidade (originais), sempre dentro dos limites do formulario.
      const lim = window.Engine?.USER_PARAMS || { minAnalysts: { min: 1, max: 20 }, attractiveUpsidePct: { min: 5, max: 50 } };
      const within = (v, l, d) => (Number.isFinite(v) ? Math.min(l.max, Math.max(l.min, Math.round(v))) : d);
      state.settings.opportunityMinUpsidePct = within(toNumber(fd.get("opportunityMinUpsidePct"), NaN), lim.attractiveUpsidePct, OPPORTUNITY_DEFAULTS.opportunityMinUpsidePct);
      state.settings.opportunityMinAnalysts = within(toNumber(fd.get("opportunityMinAnalysts"), NaN), lim.minAnalysts, OPPORTUNITY_DEFAULTS.opportunityMinAnalysts);
      if (window.Concentration) {
        const limits = window.Concentration.resolveLimits({ maxWeightToBuy: fd.get("maxWeightToBuy"), rebalanceWeight: fd.get("rebalanceWeight") });
        state.settings.maxWeightToBuy = limits.maxWeightToBuy;
        state.settings.rebalanceWeight = limits.rebalanceWeight;
      }

      if (state.settings.notifySellTarget && typeof Notification !== "undefined" && Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }

      saveSettings();
      resetAutoRefresh();
      updateStatusLine();
      render();
      window.alert("Configuracoes salvas.");
    };
  }

  const cloudAuthForm = document.getElementById("cloudAuthForm");
  if (cloudAuthForm) {
    const cloudAutoSyncInput = cloudAuthForm.querySelector('input[name="cloudAutoSync"]');
    if (cloudAutoSyncInput) {
      cloudAutoSyncInput.onchange = () => {
        state.settings.cloudAutoSync = cloudAutoSyncInput.checked;
        saveSettings();
        updateStatusLine();
      };
    }

    const getCredentials = () => {
      const fd = new FormData(cloudAuthForm);
      const email = String(fd.get("cloudEmail") || "").trim();
      const password = String(fd.get("cloudPassword") || "").trim();
      state.settings.cloudAutoSync = fd.get("cloudAutoSync") === "on";
      saveSettings();
      return { email, password };
    };

    const btnCloudRegister = document.getElementById("btnCloudRegister");
    if (btnCloudRegister) {
      btnCloudRegister.onclick = async () => {
        const { email, password } = getCredentials();

        if (!email || !password) {
          window.alert("Informe e-mail e senha para criar a conta.");
          return;
        }

        try {
          await registerCloudAccount(email, password);
          await syncLegacyCloudData(false);
          render();
          updateStatusLine();
          window.alert("Conta criada e dados locais enviados para a nuvem.");
        } catch (error) {
          window.alert(friendlyCloudError(error, "Falha ao criar conta."));
        }
      };
    }

    const btnCloudLogin = document.getElementById("btnCloudLogin");
    if (btnCloudLogin) {
      btnCloudLogin.onclick = async () => {
        const { email, password } = getCredentials();

        if (!email || !password) {
          window.alert("Informe e-mail e senha para entrar.");
          return;
        }

        try {
          await loginCloudAccount(email, password);
          let mergedCount = 0;
          const status = await loadLegacyCloudData({
            resolveConflict: (localOnly, details) => {
              mergedCount = localOnly.total;
              return confirmLocalOnlyMerge(localOnly, details) ? "merge" : "cloud";
            }
          });

          if (status === "empty" || status === "merged") {
            // No usable cloud backup yet, or cloud + local-only items merged: send it up.
            await syncLegacyCloudData(false);
          }

          render();
          updateStatusLine();

          if (status === "loaded") {
            window.alert("Conta conectada e dados carregados da nuvem.");
          } else if (status === "merged") {
            window.alert(`Conta conectada. Juntamos ${mergedCount} item(ns) deste navegador com sua carteira da nuvem.`);
          } else if (status === "empty") {
            window.alert("Conta conectada. Seu backup em nuvem foi iniciado.");
          } else {
            // Error reaching the cloud: do NOT push local data, to avoid
            // overwriting an existing backup with a possibly empty snapshot.
            window.alert("Conta conectada, mas houve um erro ao acessar a nuvem. Seus dados locais NAO foram enviados para nao sobrescrever um backup existente. Tente sincronizar novamente mais tarde.");
          }
        } catch (error) {
          const message = String(error?.message || "Falha ao entrar.");
          const invalidCredentials = message.includes("401") && message.toLowerCase().includes("senha");

          if (invalidCredentials) {
            const shouldCreate = window.confirm("Conta nao encontrada para este e-mail/senha. Deseja criar a conta agora com esses dados?");

            if (shouldCreate) {
              try {
                await registerCloudAccount(email, password);
                await syncLegacyCloudData(false);
                render();
                updateStatusLine();
                window.alert("Conta criada e conectada com sucesso.");
                return;
              } catch (registerError) {
                window.alert(friendlyCloudError(registerError, "Falha ao criar conta apos tentativa de login."));
                return;
              }
            }
          }

          window.alert(friendlyCloudError(message, "Falha ao entrar."));
        }
      };
    }

    const btnCloudLogout = document.getElementById("btnCloudLogout");
    if (btnCloudLogout) {
      btnCloudLogout.onclick = async () => {
        if (!state.session.user && !state.session.token) {
          window.alert("Nenhuma conta conectada neste navegador.");
          return;
        }
        const done = await logoutAndIsolate();
        render();
        updateStatusLine();
        if (done) window.alert("Sessao encerrada. Os dados da conta sairam deste navegador e voltam quando voce entrar de novo.");
      };
    }

    const btnCloudSyncNow = document.getElementById("btnCloudSyncNow");
    if (btnCloudSyncNow) {
      btnCloudSyncNow.onclick = () => {
        const { cloudAutoSync } = Object.fromEntries(new FormData(cloudAuthForm).entries());
        state.settings.cloudAutoSync = cloudAutoSync === "on";
        saveSettings();
        syncLegacyCloudData(true);
      };
    }

    const btnExportBackup = document.getElementById("btnExportBackup");
    if (btnExportBackup) {
      btnExportBackup.onclick = () => exportPortfolioBackup();
    }

    const btnRestoreUpgrade = document.getElementById("btnRestoreUpgrade");
    if (btnRestoreUpgrade) {
      btnRestoreUpgrade.onclick = () => restoreUpgradeBackup();
    }

    const btnImportBackup = document.getElementById("btnImportBackup");
    const inputImportBackup = document.getElementById("inputImportBackup");
    if (btnImportBackup && inputImportBackup) {
      btnImportBackup.onclick = () => inputImportBackup.click();
      inputImportBackup.onchange = async () => {
        const file = inputImportBackup.files && inputImportBackup.files[0];
        await importPortfolioBackup(file);
        inputImportBackup.value = ""; // allow re-importing the same file
      };
    }
  }

  const panelPortfolio = document.getElementById("panel-portfolio");
  if (panelPortfolio) {
    panelPortfolio.querySelectorAll("button[data-action]").forEach((button) => {
      button.onclick = () => handlePortfolioAction(button.dataset.action, button.dataset.id);
    });
    const btnAddAsset = document.getElementById("btnAddAsset");
    if (btnAddAsset) btnAddAsset.onclick = () => openPortfolioForm();
    panelPortfolio.querySelectorAll("[data-radar]").forEach((button) => {
      button.onclick = () => {
        state.radarOnlyBuy = button.dataset.radar === "buy";
        render();
      };
    });
  }

  const panelTop10 = document.getElementById("panel-top10");
  if (panelTop10) {
    const btnRefreshTop10 = document.getElementById("btnRefreshTop10");
    if (btnRefreshTop10) {
      btnRefreshTop10.onclick = () => updateAllData();
    }

    panelTop10.querySelectorAll("button[data-action]").forEach((button) => {
      button.onclick = () => {
        const action = button.dataset.action;
        const ticker = normalizeTicker(button.dataset.ticker);
        const row = state.top10.find((item) => normalizeTicker(item.ticker) === ticker);
        if (!row) return;

        if (action === "add-top10-watchlist") {
          const exists = state.watchlist.some((item) => normalizeTicker(item.ticker) === ticker);
          if (exists) return;

          state.watchlist.push({
            id: uid(),
            ticker,
            name: row.company,
            buyDesiredPrice: Number.isFinite(row.currentPrice) ? row.currentPrice * 0.97 : NaN,
            notes: "Adicionado via Top 10"
          });
          saveWatchlist();
          render();
          return;
        }

        if (action === "add-top10-portfolio") {
          const form = document.getElementById("portfolioForm");
          if (!form) return;
          state.activeTab = "portfolio";
          renderActiveTab();
          form.querySelector('input[name="ticker"]').value = ticker;
          form.querySelector('input[name="name"]').value = row.company;
          form.querySelector('input[name="quantity"]').value = "1";
          form.querySelector('input[name="avgPrice"]').value = Number.isFinite(row.currentPrice) ? row.currentPrice : "";
          form.querySelector('input[name="buyMorePrice"]').value = Number.isFinite(row.currentPrice) ? (row.currentPrice * 0.97).toFixed(2) : "";
          form.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      };
    });
  }

  const panelAlerts = document.getElementById("panel-alerts");
  if (panelAlerts) {
    panelAlerts.querySelectorAll("button[data-action='remove-alert-ticker']").forEach((button) => {
      button.onclick = () => {
        const ticker = normalizeTicker(button.dataset.ticker);
        if (!ticker) return;
        const confirmRemove = window.confirm(`Remover ${ticker} apenas dos alertas?`);
        if (!confirmRemove) return;

        state.alerts = state.alerts.filter((a) => normalizeTicker(a.ticker) !== ticker);
        state.dismissedTickers[ticker] = new Date().toISOString();

        saveAlerts();
        saveDismissedTickers();
        render();
      };
    });

    const btnClearAlerts = document.getElementById("btnClearAlerts");
    if (btnClearAlerts) {
      // Limpa a lista de alertas (ativos e historico), com confirmacao. Nao mexe em
      // ativos, configuracoes nem na lista de tickers removidos: novos alertas continuam
      // surgindo normalmente quando uma condicao voltar a acontecer.
      btnClearAlerts.onclick = () => {
        const total = state.alerts.length;
        if (!total) return;
        if (!window.confirm(`Limpar todos os ${total} alerta(s), ativos e resolvidos?

Sua carteira, watchlist e configuracoes nao mudam, e novos alertas continuam aparecendo quando uma condicao acontecer.`)) return;
        state.alerts = [];
        saveAlerts();
        render();
      };
    }

    const addAlertForm = document.getElementById("addAlertForm");
    if (addAlertForm) {
      attachStockAutocomplete(addAlertForm);

      const btnClearAlertForm = document.getElementById("btnClearAlertForm");
      if (btnClearAlertForm) {
        btnClearAlertForm.onclick = () => {
          addAlertForm.reset();
        };
      }

      addAlertForm.onsubmit = async (e) => {
        e.preventDefault();
        const data = new FormData(addAlertForm);
        const ticker = (data.get("ticker") || "").toUpperCase().trim();
        const type = data.get("type") || "alerta manual";
        const message = (data.get("message") || "").trim();
        const priority = data.get("priority") || "media";
        if (!ticker) return;
        const clean = normalizeTicker(ticker);
        delete state.dismissedTickers[clean];
        saveDismissedTickers();
        addAlert({
          ticker: clean,
          type,
          message: message || `${clean}: ${type}`,
          priority,
          origin: "manual"
        });
        addAlertForm.reset();
        render();
        // Fetch market data for this ticker immediately if not cached
        if (!state.quoteCache.has(clean) || !state.analystCache.has(clean)) {
          await Promise.allSettled([
            fetchStockPrice(clean),
            fetchAnalystData(clean)
          ]);
          render();
        }
      };
    }
  }

  const panelWatchlist = document.getElementById("panel-watchlist");
  if (panelWatchlist) {
    panelWatchlist.querySelectorAll("button[data-action='remove-watch']").forEach((button) => {
      button.onclick = () => {
        const id = button.dataset.id;
        const item = state.watchlist.find((w) => w.id === id);
        if (item && !window.confirm(`Remover ${normalizeTicker(item.ticker)} da watchlist?`)) return;
        state.watchlist = state.watchlist.filter((item) => item.id !== id);
        saveWatchlist();
        render();
      };
    });
  }

  const panelSales = document.getElementById("panel-sales");
  if (panelSales) {
    const salesForm = document.getElementById("salesForm");
    if (salesForm) {
      salesForm.onsubmit = async (event) => {
        event.preventDefault();
        const fd = new FormData(salesForm);
        const assetId = String(fd.get("assetId") || "").trim();
        const quantity = toNumber(fd.get("quantity"), 0);
        const salePrice = toNumber(fd.get("salePrice"), 0);
        const date = String(fd.get("date") || "").trim();
        const note = String(fd.get("note") || "").trim();

        try {
          registerSaleFromPortfolio(assetId, quantity, salePrice, {
            date,
            note,
            source: "manual"
          });
        } catch (error) {
          window.alert(error.message || "Falha ao registrar venda.");
          return;
        }

        salesForm.reset();
        render();
        await updateAllData();
      };
    }

    panelSales.querySelectorAll("button[data-action='remove-sale-record']").forEach((button) => {
      button.onclick = () => {
        const id = button.dataset.id;
        if (!id) return;
        if (!window.confirm("Remover este registro de venda do historico?")) return;
        state.salesHistory = state.salesHistory.filter((item) => item.id !== id);
        saveSalesHistory();
        render();
      };
    });
  }
}

function resetAutoRefresh() {
  if (state.refreshTimer) {
    clearInterval(state.refreshTimer);
  }

  if (state.recoveryTimer) {
    clearTimeout(state.recoveryTimer);
    state.recoveryTimer = null;
  }

  state.refreshTimer = setInterval(() => {
    updateAllData();
  }, Math.max(10000, toNumber(state.settings.autoRefreshMs, 60000)));
}

// Garante que pagina, app.js e modulos sao da mesma versao (cache antigo misturado
// com novo geraria decisoes de motores diferentes). Recarrega uma vez se divergir.
function ensureConsistentVersion() {
  const pageVersion = document.documentElement.getAttribute("data-app-version");
  if (!pageVersion || pageVersion === APP_VERSION) return true;
  const key = "b3app_version_reload";
  try {
    if (sessionStorage.getItem(key) !== pageVersion) {
      sessionStorage.setItem(key, pageVersion);
      window.location.reload();
      return false;
    }
  } catch {
    // sessionStorage indisponivel: segue com o aviso abaixo
  }
  console.warn(`Versoes divergentes: pagina ${pageVersion}, app ${APP_VERSION}`);
  return true;
}

async function boot() {
  if (!ensureConsistentVersion()) return;
  document.addEventListener("click", (event) => {
    const btn = event.target.closest?.("[data-trailing-action]");
    if (btn) {
      resolveTrailingReview(btn.getAttribute("data-ticker"), btn.getAttribute("data-trailing-action"));
      return;
    }
    // Analise individual (mesmo resultado do motor em qualquer tela).
    if (event.target.closest?.("[data-close-trade]")) {
      closeTradeDialog();
      return;
    }
    // Acoes da posicao dentro do painel de detalhes (mesmo tratamento da tabela).
    const overlayAction = event.target.closest?.("#analysisOverlay [data-action]");
    if (overlayAction) {
      closeAssetAnalysis();
      handlePortfolioAction(overlayAction.dataset.action, overlayAction.dataset.id);
      return;
    }
    const goTab = event.target.closest?.("#analysisOverlay [data-goto-tab]");
    if (goTab) {
      closeAssetAnalysis();
      state.activeTab = goTab.getAttribute("data-goto-tab");
      renderActiveTab();
      return;
    }
    if (event.target.closest?.("[data-close-analysis]")) {
      closeAssetAnalysis();
      return;
    }
    const chip = event.target.closest?.("button[data-score]");
    if (chip) {
      openAssetAnalysis(chip.getAttribute("data-score"));
      document.getElementById("scoreSection")?.scrollIntoView({ block: "start" });
      return;
    }
    const sortBtn = event.target.closest?.("[data-score-sort]");
    if (sortBtn) {
      const key = sortBtn.getAttribute("data-score-sort");
      state.scoreSort = { ...(state.scoreSort || {}), [key]: !scoreSortOn(key) };
      localStorage.setItem("b3app_score_sort", JSON.stringify(state.scoreSort));
      render();
      return;
    }
    const analyze = event.target.closest?.("[data-analyze]");
    if (analyze && !event.target.closest("[data-action]")) {
      openAssetAnalysis(analyze.getAttribute("data-analyze"));
      return;
    }
    const goto = event.target.closest?.("[data-goto-tab]");
    if (goto) {
      state.activeTab = goto.getAttribute("data-goto-tab");
      renderActiveTab();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (document.getElementById("tradeOverlay")?.classList.contains("open")) closeTradeDialog();
      else closeAssetAnalysis();
    }
    if (event.key === "Enter" && event.target?.matches?.('[role="button"][data-analyze], [role="button"][data-goto-tab]')) {
      event.preventDefault();
      event.target.click();
    }
  });
  initExternalNoiseShield();
  loadPortfolio();
  loadSalesHistory();
  loadWatchlist();
  loadAlerts();
  loadSettings();
  loadAuthToken();
  loadTrailingHighs();
  loadDecisionHistory();
  loadDismissedTickers();
  snapshotBeforeUpgrade();
  syncPortfolioAlerts();

  createAppLayout();
  initTips();
  initExternalNoiseMonitor();
  render();
  await checkApiHealth();
  updateStatusLine();

  const restored = await restoreCloudSession();
  if (restored) {
    const loadStatus = await loadLegacyCloudData();
    if (loadStatus === "merged" || (loadStatus === "empty" && localHasData())) await syncLegacyCloudData(false);
    await pullDecisionHistory();
    render();
    updateStatusLine();
  }
  flushDecisionHistory();
  // Conexao voltou: reenvia o que ficou pendente.
  window.addEventListener("online", () => {
    flushDecisionHistory();
  });
  // Restaurar padroes do motor (delegado: o painel e re-renderizado).
  document.addEventListener("click", (event) => {
    if (event.target.closest?.("[data-open-account]")) {
      document.querySelector('[data-tab="settings"]')?.click();
      return;
    }
    if (event.target.closest?.("#btnForceRefresh")) {
      forceRefreshMarketData();
      return;
    }
    if (!event.target.closest?.("#btnEngineDefaults")) return;
    Object.assign(state.settings, OPPORTUNITY_DEFAULTS);
    saveSettings();
    render();
  });

  await ensureNotificationPermissionPrompt();

  // Deferred render: fires when user leaves a form field after an update was skipped
  document.addEventListener("focusout", () => {
    if (_renderPending) {
      setTimeout(() => {
        if (!isUserTyping()) {
          _renderPending = false;
          render();
        }
      }, 80);
    }
  });

  await updateAllData();
  resetAutoRefresh();

  setInterval(async () => {
    await checkApiHealth();
    updateStatusLine();
  }, 30000);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      const elapsed = state.lastUpdatedAt ? Date.now() - new Date(state.lastUpdatedAt).getTime() : Infinity;
      if (elapsed > 30000) {
        updateAllData();
        resetAutoRefresh();
      }
    }
  });
}

boot();
