// Versao do app: deve bater com index.html (data-app-version, import map e ?v=).
// test/versioning.test.js garante a consistencia.
const APP_VERSION = "20261208-6";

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
  { ticker: "ELET3", name: "Eletrobras" },
  { ticker: "ELET6", name: "Eletrobras PNB" },
  { ticker: "EQTL3", name: "Equatorial Energia" },
  { ticker: "LREN3", name: "Lojas Renner" },
  { ticker: "RDOR3", name: "Rede D Or Sao Luiz" },
  { ticker: "B3SA3", name: "B3" },
  { ticker: "VBBR3", name: "Vibra Energia" },
  { ticker: "CPLE6", name: "Copel" },
  { ticker: "CPLE3", name: "Copel ON" },
  { ticker: "VIVT3", name: "Vivo Telefonica" },
  { ticker: "TOTS3", name: "Totvs" },
  { ticker: "HYPE3", name: "Hypera Pharma" },
  { ticker: "SBSP3", name: "Sabesp" },
  { ticker: "CSAN3", name: "Cosan" },
  { ticker: "RADL3", name: "Raia Drogasil" },
  { ticker: "FLRY3", name: "Fleury" },
  { ticker: "BRFS3", name: "BRF" },
  { ticker: "CSNA3", name: "CSN" },
  { ticker: "USIM5", name: "Usiminas" },
  { ticker: "SLCE3", name: "SLC Agricola" },
  { ticker: "AGRO3", name: "BrasilAgro" },
  { ticker: "MRFG3", name: "Marfrig" },
  { ticker: "BEEF3", name: "Minerva Foods" },
  { ticker: "MOVI3", name: "Movida" },
  { ticker: "MGLU3", name: "Magazine Luiza" },
  { ticker: "NTCO3", name: "Natura" },
  { ticker: "EMBR3", name: "Embraer" },
  { ticker: "KLBN11", name: "Klabin" },
  { ticker: "HAPV3", name: "Hapvida" },
  { ticker: "GNDI3", name: "Grupo Notre Dame Intermedica" },
  { ticker: "EGIE3", name: "Engie Brasil" },
  { ticker: "TAEE11", name: "Taesa" },
  { ticker: "TRPL4", name: "ISA CTEEP" },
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
  { ticker: "BCFF11", name: "BTG Pactual Fundo de CRI FII" },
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
  { ticker: "GOLL4", name: "Gol Linhas Aereas" },
  { ticker: "AZUL4", name: "Azul Linhas Aereas" },
  { ticker: "ARZZ3", name: "Arezzo" },
  { ticker: "SOMA3", name: "Grupo Soma" },
  { ticker: "VIVA3", name: "Vivara" },
  { ticker: "TUPY3", name: "Tupy" },
  { ticker: "FRAS3", name: "Frasle Mobility" },
  { ticker: "RAIZ4", name: "Raizen" },
  { ticker: "SIMH3", name: "Simpar" },
  { ticker: "VAMO3", name: "Vamos" },
  { ticker: "PETZ3", name: "Petz" },
  { ticker: "ASAI3", name: "Assai Atacadista" },
  { ticker: "CRFB3", name: "Carrefour Brasil" },
  { ticker: "IRBR3", name: "IRB Brasil Resseguros" },
  { ticker: "QUAL3", name: "Qualicorp" },
  { ticker: "ODPV3", name: "Odontoprev" },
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
  analystCache: new Map(),
  apiHealth: {
    status: "unknown",
    message: ""
  },
  marketSearchCache: new Map(),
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
    cloudSyncTimer: null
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
    : "sem conta conectada";
  if (state.apiHealth.cloudReachable === false) {
    return `${accountText} | nuvem indisponivel (seus dados locais seguem salvos)`;
  }
  const syncText = state.session.lastCloudSyncAt
    ? `${state.session.cloudStatus} em ${fmtDate(state.session.lastCloudSyncAt)}`
    : state.session.cloudStatus;

  return `${accountText} | nuvem ${syncText}`;
}

function getApiStatusText() {
  if (state.apiHealth.status === "ok") {
    return "api online";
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
    claimLocalDataFor(payload.user);
    return true;
  } catch (error) {
    const is401 = String(error?.message || "").startsWith("401");
    if (is401) {
      clearAuthSession();
    } else {
      state.session.cloudStatus = "local";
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

    const cloudSync = window.CloudSync;
    if (typeof options.resolveConflict === "function" && cloudSync &&
        typeof cloudSync.findLocalOnlyItems === "function" && typeof cloudSync.mergePayloads === "function") {
      const localPayload = buildLegacyCloudPayload();
      const localOnly = cloudSync.findLocalOnlyItems(localPayload, cloudData);
      if (localOnly.total > 0 && options.resolveConflict(localOnly) === "merge") {
        applyLegacyCloudPayload(cloudSync.mergePayloads(localPayload, cloudData));
        setLegacyCloudAvailability(true);
        state.session.cloudStatus = "pendente";
        return "merged";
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
    state.session.cloudStatus = "erro";
    updateStatusLine();
    if (showMessage) {
      window.alert(`Falha ao salvar dados na nuvem. ${friendlyCloudError(error)}`.trim());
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
    upgradeBackup: readUpgradeBackup()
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

function confirmLocalOnlyMerge(localOnly) {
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

  return window.confirm(
    "Este navegador tem dados que NAO estao na sua nuvem:\n\n- " + parts.join("\n- ") +
    "\n\nOK = juntar com a carteira da nuvem (recomendado)" +
    "\nCancelar = descartar esses itens e usar so os dados da nuvem"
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

        <p class="side-foot">Sinais gerados a partir de consenso de analistas, indicadores tecnicos e da sua posicao. Nao e recomendacao de investimento.</p>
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

function checkBuyMoreSignal(asset, currentPrice) {
  const buyMorePrice = toNumber(asset.buyMorePrice, NaN);
  if (!Number.isFinite(buyMorePrice) || buyMorePrice <= 0 || !Number.isFinite(currentPrice)) return false;
  return currentPrice <= buyMorePrice;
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
    .filter((item) => item.meta && (item.meta.status === "suspect" || item.meta.status === "unverified") &&
      Math.abs(toNumber(item.meta.value, NaN) - item.stored) < 1e-9);
}

function resolveTrailingReview(ticker, action) {
  const clean = normalizeTicker(ticker);
  const asset = state.portfolio.find((a) => normalizeTicker(a.ticker) === clean);
  const meta = state.trailingMeta[clean];
  const stored = toNumber(state.trailingHighs[clean], NaN);
  if (!meta) return;
  if (action === "use-history" && Number.isFinite(toNumber(meta.suggestedHigh, NaN))) {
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









function consensusBadge(consensus) {
  const label = consensus?.label || "-";
  if (!consensus || !consensus.available || label === "-") {
    return '<span class="badge rec-na">-</span>';
  }
  const cls =
    label === "COMPRA FORTE" ? "rec-strong-buy" :
    label === "COMPRA" ? "buy" :
    label === "MANTER" ? "hold" :
    label === "VENDA" ? "reduce" : "sell";
  const arrow = label === "COMPRA FORTE" ? "&#9650; " : label === "VENDA FORTE" ? "&#9660; " : "";
  const c = consensus.components || {};
  const tip = `${Math.round(toNumber(c.analystsCount, 0))} analistas · ` +
    `${Math.round(toNumber(c.agreement, 0) * 100)}% concordam · ` +
    `conviccao ${consensus.conviction}`;
  return `<span class="badge ${cls}" title="${escapeHtml(tip)}">${arrow}${escapeHtml(label)}</span>`;
}

function convictionCell(consensus) {
  if (!consensus || !consensus.available) {
    return '<td class="muted-text">-</td>';
  }
  const v = toNumber(consensus.conviction, 0);
  const cls = v >= 65 ? "positive" : v >= 45 ? "warn-text" : "muted-text";
  const c = consensus.components || {};
  const tip = `Cobertura ${Math.round(toNumber(c.coverage, 0) * 100)}% · ` +
    `Concordancia ${Math.round(toNumber(c.agreement, 0) * 100)}% · ` +
    `Aperto do alvo ${Math.round(toNumber(c.tightness, 0) * 100)}%`;
  return `<td class="${cls}" title="${escapeHtml(tip)}"><strong>${v}</strong></td>`;
}

function recommendationBadge(rec) {
  const raw = String(rec || "").trim();
  const normalizedRaw = raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\-_]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalizedRaw || normalizedRaw.includes("indispon") || normalizedRaw === "-") {
    return '<span class="badge rec-na">-</span>';
  }

  if (normalizedRaw === "strong buy" || normalizedRaw === "strongbuy" || normalizedRaw === "compra forte") {
    return '<span class="badge rec-strong-buy">&#9650; COMPRA FORTE</span>';
  }

  const normalizedClass = normalizeAnalystRecommendation(raw);

  if (normalizedClass === "COMPRAR") {
    return '<span class="badge rec-buy">&#9650; COMPRA</span>';
  }

  if (normalizedClass === "MANTER") {
    return '<span class="badge rec-hold">&#9654; MANTER</span>';
  }

  if (normalizedClass === "REDUZIR") {
    return '<span class="badge rec-reduce">&#9660; REDUZIR</span>';
  }

  if (normalizedClass === "VENDER") {
    return '<span class="badge rec-sell">&#9660; VENDA</span>';
  }

  // Unknown value — show as-is with a neutral badge
  return `<span class="badge rec-hold">${escapeHtml(raw)}</span>`;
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
  } catch (error) {
    state.apiHealth.cloudReachable = null;
    state.apiHealth.status = "error";
    state.apiHealth.message = String(error?.message || "falha ao conectar")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80);
  }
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
        name: String(item.name || "").trim()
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
            <span class="ac-name">${escapeHtml(item.name)}</span>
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
    const data = {
      ticker: cleanTicker,
      name: payload?.quote?.name || cleanTicker,
      price: toNumber(payload?.quote?.regularMarketPrice, NaN),
      variationPct: toNumber(payload?.quote?.regularMarketChangePercent, 0),
      source: "backend",
      priceKind: payload?.quote?.priceKind || "last-trade",
      quoteTime: payload?.quote?.regularMarketTime || null
    };

    if (!Number.isFinite(data.price) || data.price <= 0) {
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
      const cleanTicker = normalizeTicker(quote?.ticker);
      const price = toNumber(quote?.regularMarketPrice, NaN);

      if (!cleanTicker || !Number.isFinite(price) || price <= 0) {
        continue;
      }

      const data = {
        ticker: cleanTicker,
        name: quote?.name || cleanTicker,
        price,
        variationPct: toNumber(quote?.regularMarketChangePercent, 0),
        source: "backend-batch",
        priceKind: quote?.priceKind || "last-trade",
        quoteTime: quote?.regularMarketTime || null
      };

      state.quoteCache.set(cleanTicker, { data, fetchedAt: Date.now() });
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
  state.historicalCache.set(cleanTicker, { data: prev?.data || [], splits: prev?.splits || [], fetchedAt: prev?.fetchedAt || 0, failedAt: Date.now(), retryMs });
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
    if (!prices.length) throw new Error("historico vazio");
    state.historicalCache.set(cleanTicker, { data: prices, splits, fetchedAt: Date.now() });
    return prices;
  } catch {
    // fallback below
  }

  try {
    const yahooSymbol = toYahooTicker(cleanTicker);
    const chart = await fetchJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?range=6mo&interval=1d&events=split`);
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

    if (!prices.length) throw new Error("historico vazio");
    state.historicalCache.set(cleanTicker, { data: prices, splits, fetchedAt: Date.now() });
    return prices;
  } catch {
    return markHistoricalFailure(cleanTicker);
  }
}

async function fetchAnalystData(ticker) {
  const cleanTicker = normalizeTicker(ticker);
  const cache = state.analystCache.get(cleanTicker);
  if (cache && Date.now() - cache.fetchedAt < 240000) {
    return cache.data;
  }

  try {
    const analystBase = String(state.settings.backendAnalystEndpoint || "/api/market/analyst").trim();
    const endpoint = isAbsoluteHttpUrl(analystBase)
      ? `${analystBase.replace(/\/$/, "")}/${encodeURIComponent(cleanTicker)}`
      : `${normalizeApiPath(analystBase)}/${encodeURIComponent(cleanTicker)}`;
    const payload = await fetchApiJson(endpoint);
    const data = {
      ticker: cleanTicker,
      targetMean: toNumber(payload?.targetMean, NaN),
      targetMin: toNumber(payload?.targetMin, NaN),
      targetMax: toNumber(payload?.targetMax, NaN),
      distribution: payload?.distribution && typeof payload.distribution === "object" ? payload.distribution : null,
      recommendation: payload?.recommendation || "-",
      recommendationRaw: payload?.recommendationRaw || "",
      analystsCount: toNumber(payload?.analystsCount, 0),
      stale: payload?.stale === true,
      available: true,
      source: "backend"
    };
    state.analystCache.set(cleanTicker, { data, fetchedAt: Date.now() });
    return data;
  } catch {
    // fallback below
  }

  try {
    const summary = await fetchJson(
      `https://query2.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(toYahooTicker(cleanTicker))}?modules=financialData,recommendationTrend`
    );

    const result = summary?.quoteSummary?.result?.[0] || {};
    const financialData = result.financialData || {};
    const recommendationTrend = result.recommendationTrend?.trend?.[0] || {};
    const strongBuyVotes = toNumber(recommendationTrend.strongBuy, 0);
    const plainBuyVotes = toNumber(recommendationTrend.buy, 0);
    const buy = strongBuyVotes + plainBuyVotes;
    const hold = toNumber(recommendationTrend.hold, 0);
    const sell = toNumber(recommendationTrend.sell, 0) + toNumber(recommendationTrend.strongSell, 0);

    let recommendation = "hold";
    if (strongBuyVotes > 0 && strongBuyVotes >= plainBuyVotes && strongBuyVotes > hold && strongBuyVotes > sell) {
      recommendation = "strong buy";
    } else if (buy > hold && buy > sell) {
      recommendation = "buy";
    } else if (sell > buy && sell > hold) {
      recommendation = "sell";
    }

    const data = {
      ticker: cleanTicker,
      targetMean: toNumber(financialData.targetMeanPrice?.raw, NaN),
      targetMin: toNumber(financialData.targetLowPrice?.raw, NaN),
      targetMax: toNumber(financialData.targetHighPrice?.raw, NaN),
      distribution: {
        strongBuy: strongBuyVotes,
        buy: plainBuyVotes,
        hold,
        sell: toNumber(recommendationTrend.sell, 0),
        strongSell: toNumber(recommendationTrend.strongSell, 0),
      },
      recommendation,
      recommendationRaw: recommendation,
      analystsCount: toNumber(financialData.numberOfAnalystOpinions?.raw, 0),
      stale: false,
      available: true,
      source: "yahoo-summary"
    };

    if (!Number.isFinite(data.targetMean) && !Number.isFinite(data.targetMin) && !Number.isFinite(data.targetMax)) {
      throw new Error("analyst unavailable");
    }

    state.analystCache.set(cleanTicker, { data, fetchedAt: Date.now() });
    return data;
  } catch {
    const unavailable = {
      ticker: cleanTicker,
      targetMean: NaN,
      targetMin: NaN,
      targetMax: NaN,
      recommendation: state.settings.localModeAnalystMessage,
      analystsCount: 0,
      available: false,
      source: "unavailable"
    };
    state.analystCache.set(cleanTicker, { data: unavailable, fetchedAt: Date.now() });
    return unavailable;
  }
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

function getSyncIndicator() {
  if (state.isUpdating) return { tone: "busy", text: "Atualizando" };
  if (state.lastUpdateErrorAt || state.apiHealth.status === "error") return { tone: "bad", text: "Offline" };
  if (state.apiHealth.cloudReachable === false) return { tone: "warn", text: "Nuvem off" };
  if (state.session.user) return { tone: "ok", text: "Sincronizado" };
  return { tone: "warn", text: "So local" };
}

function renderSidebarStatus(stats) {
  const box = document.getElementById("sideStatus");
  if (!box) return;
  const sync = getSyncIndicator();
  const pnlPct = toNumber(stats?.pnlPct, NaN);
  box.innerHTML = `
    <div class="side-status-head">
      <span class="card-label">Carteira</span>
      <span class="sync sync-${sync.tone}">${sync.text}</span>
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

    await prefetchQuotesBatch([...tickers]);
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
        fetchAnalystData(ticker)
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
        : {
            ticker,
            targetMean: NaN,
            targetMin: NaN,
            targetMax: NaN,
            recommendation: state.settings.localModeAnalystMessage,
            analystsCount: 0,
            available: false,
            source: "unavailable"
          };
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
    const analyst = state.analystCache.get(ticker)?.data || {
      targetMean: NaN,
      recommendation: state.settings.localModeAnalystMessage,
      available: false,
      analystsCount: 0
    };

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
  const K = window.Concentration;
  const limits = K ? K.resolveLimits(state.settings) : { maxWeightToBuy: 25, rebalanceWeight: 35 };
  const assessment = K
    ? K.assessConcentration(rows.map((row, index) => ({ id: index, value: row.currentValue })), limits)
    : null;

  return rows.map((row, index) => {
    // Sem o modulo, nao ha como avaliar: bloqueia aumento de posicao (falha segura).
    const conc = assessment ? assessment.byId.get(index) : { weightPct: NaN, kind: "unknown", buyAllowed: false, rebalance: false, applies: true, reason: "modulo de concentracao indisponivel" };
    const withWeight = {
      ...row,
      weightPct: conc.weightPct,
      weightKind: conc.kind,
      concentration: conc,
      concentrationCoverage: assessment ? assessment.coverage : null
    };
    const decision = evaluatePositionRow(withWeight, conc, limits);
    return { ...withWeight, decision, finalSignal: decision.decision, finalSignalReason: decision.headline };
  });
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

function quoteSourceLabel(source) {
  const s = String(source || "");
  if (!s || s === "unavailable") return null;
  if (s.startsWith("historical")) return "Yahoo Finance (historico diario)";
  if (s === "top10") return "Top 10 (servidor)";
  return "Yahoo Finance";
}

function fmtDayKey(key) {
  if (!key) return null;
  const [y, m, d] = String(key).split("-");
  return d && m && y ? `${d}/${m}/${y}` : String(key);
}

function engineQuoteInput(quoteState, quote) {
  return {
    price: quoteState?.price,
    status: quoteState?.status,
    label: quoteState?.label,
    analysisValid: quoteState?.analysisValid === true,
    triggerValid: quoteState?.triggerValid === true,
    quoteTime: quote?.quoteTime ? fmtDate(quote.quoteTime) : null,
    source: quoteSourceLabel(quote?.source),
    sourceDelayMin: toNumber(quoteState?.sourceDelayMin, 15),
    calendarEstimated: quoteState?.calendarEstimated === true
  };
}

function engineHistoryInput(market) {
  const h = market?.historyState || {};
  return {
    usable: market?.technicalFresh === true,
    status: h.status,
    reason: h.reason,
    sma50: market?.sma50,
    rsi: market?.rsi,
    dayChangePct: market?.dayDropPct,
    latestVolume: market?.latestVolume,
    avgVolume: market?.avgVolume,
    sessions: Array.isArray(h.completed) ? h.completed.length : null,
    lastSessionKey: fmtDayKey(h.lastSessionKey)
  };
}

function engineAnalystInput(analyst) {
  const a = analyst || {};
  return {
    available: a.available === true,
    analystsCount: toNumber(a.analystsCount, 0),
    targetMean: toNumber(a.targetMean, NaN),
    targetMin: toNumber(a.targetMin, NaN),
    targetMax: toNumber(a.targetMax, NaN),
    distribution: a.distribution || null,
    recommendationRaw: a.recommendationRaw || a.recommendation || "",
    fetchedAt: a.fetchedAt ? fmtDate(a.fetchedAt) : null,
    source: a.available ? (a.source === "top10" ? "Top 10 (servidor)" : "Yahoo Finance (consenso)") : null
  };
}

function engineTrailingInput(asset, ticker) {
  if (!(toNumber(asset?.trailingStop, NaN) > 0)) return null;
  const meta = state.trailingMeta[ticker];
  const reliable = isTrailingHighReliable(ticker);
  const stored = toNumber(state.trailingHighs[ticker], NaN);
  return {
    reliable,
    status: meta?.status || (reliable ? "none" : "pending"),
    high: reliable ? stored : NaN,
    storedHigh: stored,
    suggestedHigh: toNumber(meta?.suggestedHigh, NaN),
    reason: meta?.reason || (reliable ? "" : "maxima ainda nao validada contra o historico")
  };
}

function noEngineResult(ticker, context) {
  return {
    engineVersion: "-", ticker, context, ruleId: "SEM-MOTOR", decision: "DADOS INSUFICIENTES",
    headline: "Motor de decisao indisponivel: recarregue a pagina", horizon: "-", conditions: [], favorable: [], contrary: [],
    asset: { attractiveness: { level: "indeterminada", label: "Nao avaliada", reason: "-" }, timing: { level: "indeterminado", label: "Nao avaliado", reason: "-" } },
    position: null, risk: { level: "nao-avaliado", label: "Nao avaliado", reason: "-" },
    data: { level: "insuficiente", label: "Insuficiente", reason: "-", used: [], missing: ["motor de decisao"] },
    protections: { triggered: [], pending: [], unverified: [], items: [] }, upsidePct: NaN
  };
}

// Parametros efetivos do motor (padrao recomendado ou ajuste avancado do usuario,
// sempre dentro dos limites seguros). O id vai para o historico de decisoes.
let _engineParamsCache = { key: null, value: null };
function engineParams() {
  const E = window.Engine;
  const user = { minAnalysts: state.settings.engineMinAnalysts, attractiveUpsidePct: state.settings.engineAttractiveUpsidePct };
  const key = JSON.stringify(user);
  if (!E || typeof E.resolveEngineConfig !== "function") return null;
  if (_engineParamsCache.key !== key) _engineParamsCache = { key, value: E.resolveEngineConfig(user) };
  return _engineParamsCache.value;
}

function runEngine(input) {
  const E = window.Engine;
  if (!E || typeof E.evaluate !== "function") return noEngineResult(input.ticker, input.context);
  const p = engineParams();
  return p ? E.evaluate(input, p.config, p.paramsId) : E.evaluate(input);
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

function evaluatePositionRow(row, concentration, limits) {
  const asset = row.asset;
  return runEngine({
    ticker: row.ticker,
    context: "position",
    quote: engineQuoteInput(row.quoteState, row.quote),
    history: engineHistoryInput(row.market),
    analyst: engineAnalystInput(row.analyst),
    position: {
      quantity: toNumber(asset.quantity, NaN),
      avgPrice: toNumber(asset.avgPrice, NaN),
      pnlPct: row.pnlPct,
      buyMorePrice: toNumber(asset.buyMorePrice, NaN),
      stopLossPct: toNumber(asset.stopLoss, NaN),
      trailingPct: toNumber(asset.trailingStop, NaN),
      sellTarget: toNumber(asset.sellTargetPrice, NaN)
    },
    trailing: engineTrailingInput(asset, row.ticker),
    previous: previousProtectionFor(row.ticker),
    concentration,
    limits
  });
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
  const result = runEngine({
    ticker,
    context: "watch",
    quote: engineQuoteInput(quoteState, quote),
    history: engineHistoryInput(market),
    analyst: engineAnalystInput(analyst)
  });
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
  return `<span class="badge ${meta.cls}" title="${escapeHtml(result?.headline || "")}">${escapeHtml(labelOverride || (d === "DADOS INSUFICIENTES" ? "SEM DADOS" : d))}</span>`;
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
      addAlert({ ticker, type: "oportunidade analistas", message: `${ticker}: ${row.decision.headline}`, priority: "media" });
      entry.fired.push("oportunidade analistas");
    }
    reconcileTickerAlerts(ticker, entry.fired, entry.triggerValid);
  }
  recordDecisionHistory(getComputedPortfolioRows(), new Date(Date.now()).toISOString());
}

// --- Central de decisoes (pagina inicial) -----------------------------------

const ATTENTION_RULES = new Set(["R02-PROTECAO-ACIONADA", "R03-PROTECAO-PENDENTE", "R04-TRAILING-NAO-VALIDADO", "R05-ANALISTAS-SAIDA", "R06-ANALISTAS-NEGATIVO", "R07-CONCENTRACAO-EXCESSO", "R08-REALIZACAO"]);
const WAIT_WORTH_SHOWING = new Set(["R10-COMPRA-BLOQ-PROTECAO", "R12-COMPRA-BLOQ-NAO-CONFIRMADA", "R13-COMPRA-AGUARDA-MOMENTO"]);

// Mesma regra para a lista da central e o indicador "Pedem acao".
function needsAttention(result) {
  return ATTENTION_RULES.has(result.ruleId) || result.risk.level === "alto" || result.ruleId === "R01-SEM-PRECO";
}

function hubItem(item, { showSource = true } = {}) {
  const r = item.result;
  const meta = DECISION_META[r.decision] || DECISION_META.MANTER;
  return `
    <li class="hub-item tone-${meta.cls}" data-analyze="${escapeHtml(item.ticker)}" tabindex="0" role="button" title="Ver analise completa">
      <span class="ticker-chip">${escapeHtml(item.ticker)}</span>
      <div class="hub-item-main">
        <div class="hub-item-head">${decisionBadge(r)}${showSource ? `<span class="hub-source">${SOURCE_LABEL[item.source] || ""}</span>` : ""}${quoteTagFor(item.quoteState)}</div>
        <div class="hub-item-text">${escapeHtml(r.headline)}</div>
      </div>
      <div class="hub-item-side">${Number.isFinite(item.price) ? fmtCurrency(item.price) : "-"}</div>
    </li>`;
}

function hubChips(items, emptyText) {
  if (!items.length) return `<span class="muted-text">${escapeHtml(emptyText)}</span>`;
  return items.map((item) => `<button type="button" class="hub-chip" data-analyze="${escapeHtml(item.ticker)}" title="${escapeHtml(item.result.headline)}">${escapeHtml(item.ticker)}</button>`).join("");
}

function renderDecisionHub(rows) {
  const E = window.Engine;
  const index = decisionIndexFor(rows);
  const all = [...index.values()];
  const byRelevance = (a, b) => (E ? E.relevance(a.result) - E.relevance(b.result) : 0) || toNumber(b.row?.weightPct, 0) - toNumber(a.row?.weightPct, 0);
  const positions = all.filter((i) => i.source === "carteira");

  // Atencao: protecoes/saidas, risco alto e posicoes sem dados criticos (nunca escondidos).
  const attention = positions.filter((i) => needsAttention(i.result)).sort(byRelevance);
  const attentionTickers = new Set(attention.map((i) => i.ticker));
  // Revisao do trailing so vira item proprio se o ativo ainda nao esta na lista.
  const reviews = getTrailingReviews().filter((rv) => !attentionTickers.has(rv.ticker));
  const opportunities = all.filter((i) => i.result.decision === "COMPRAR").sort(byRelevance);
  const shown = new Set([...attention, ...opportunities].map((i) => i.ticker));
  const risks = positions.filter((i) => !shown.has(i.ticker) && (i.result.risk.level === "alto" || i.result.risk.level === "moderado"))
    .sort((a, b) => (a.result.risk.level === "alto" ? 0 : 1) - (b.result.risk.level === "alto" ? 0 : 1));
  const waiting = all.filter((i) => !shown.has(i.ticker) && i.result.decision === "AGUARDAR" && (i.source === "carteira" || WAIT_WORTH_SHOWING.has(i.result.ruleId)));
  const hold = positions.filter((i) => i.result.decision === "MANTER");
  const noData = positions.filter((i) => i.result.decision === "DADOS INSUFICIENTES" && !shown.has(i.ticker));
  const watchNoData = all.filter((i) => i.source !== "carteira" && i.result.decision === "DADOS INSUFICIENTES").length;

  const H = window.DecisionHistory;
  const changes = H ? H.changesSince(state.decisionHistory, state.previousVisitAt).filter((c) => index.has(c.ticker)).slice(0, 5) : [];

  const quiet = !attention.length && !opportunities.length && !reviews.length && !risks.length && !noData.length && !state.decisionHistoryWarning;
  // "Nada pede atencao" so quando nao ha protecao, risco, dado critico faltando nem oportunidade.
  const attentionHtml = quiet
    ? `<div class="suggest-empty"><strong>Nada pede sua atencao agora.</strong><span class="muted-text">Nenhuma protecao atingida, nenhum risco relevante, nenhum dado critico faltando e nenhuma oportunidade fundamentada. Nao ha recomendacao so para preencher a lista.</span></div>`
    : !attention.length && !reviews.length
      ? `<p class="muted-text">Nenhuma protecao atingida nem saida recomendada. Veja abaixo os riscos e dados que merecem acompanhamento.</p>`
      : `<ul class="hub-list">${attention.map((i) => hubItem(i, { showSource: false })).join("")}${reviews.map((rv) => `
        <li class="hub-item tone-wait" data-goto-tab="alerts" tabindex="0" role="button">
          <span class="ticker-chip">${escapeHtml(rv.ticker)}</span>
          <div class="hub-item-main"><div class="hub-item-head"><span class="badge wait">REVISAR</span></div>
          <div class="hub-item-text">Maxima do trailing nao confirmada: o trailing deste ativo nao dispara ate voce revisar.</div></div>
          <div class="hub-item-side">Abrir</div>
        </li>`).join("")}</ul>`;

  const changesHtml = changes.length
    ? `<ul class="hub-changes">${changes.map((c) => `<li data-analyze="${escapeHtml(c.ticker)}" tabindex="0" role="button"><span class="mono">${escapeHtml(c.ticker)}</span> ${escapeHtml(c.previousDecision)} &rarr; <strong>${escapeHtml(c.decision)}</strong> <span class="muted-text">${fmtDate(c.at)}</span></li>`).join("")}</ul>`
    : `<span class="muted-text">Nenhuma mudanca de recomendacao desde ${state.previousVisitAt ? `a ultima visita (${fmtDate(state.previousVisitAt)})` : "o primeiro uso"}.</span>`;

  return `
    <div class="hub">
      <section class="surface hub-main">
        <div class="eyebrow">Precisa da sua atencao hoje</div>
        ${state.decisionHistoryWarning ? `<p class="warn-text">${escapeHtml(state.decisionHistoryWarning)}</p>` : ""}
        ${attentionHtml}
        ${opportunities.length ? `<div class="eyebrow hub-sub">Oportunidades fundamentadas</div><ul class="hub-list">${opportunities.slice(0, 5).map((i) => hubItem(i)).join("")}</ul>` : `<div class="eyebrow hub-sub">Oportunidades fundamentadas</div><span class="muted-text">Nenhuma agora: compra so aparece com atratividade alta, momento favoravel e espaco na carteira.</span>`}
        ${risks.length ? `<div class="eyebrow hub-sub">Riscos relevantes</div><ul class="hub-risks">${risks.slice(0, 5).map((i) => `<li data-analyze="${escapeHtml(i.ticker)}" tabindex="0" role="button"><span class="mono">${escapeHtml(i.ticker)}</span> <span class="level-pill tone-${LEVEL_TONE[i.result.risk.level] || "unk"}">Risco ${escapeHtml(i.result.risk.label.toLowerCase())}</span> <span class="muted-text">${escapeHtml(i.result.risk.reason)}</span></li>`).join("")}</ul>` : ""}
        <p class="hub-disclaimer">Cotacoes do Yahoo Finance com atraso de ~15 min. Gatilhos sao identificados com esse atraso: confirme o preco na corretora. O B3 Monitor nao substitui as ordens de stop da sua corretora e nao executa operacoes.</p>
      </section>
      <section class="surface hub-side">
        <div class="eyebrow">O que mudou</div>
        ${changesHtml}
        <div class="eyebrow hub-sub">Manter (${hold.length})</div>
        <div class="hub-chips">${hubChips(hold, "Nenhuma posicao em manter.")}</div>
        <div class="eyebrow hub-sub">Aguardar (${waiting.length})</div>
        <div class="hub-chips">${hubChips(waiting, "Nada aguardando condicao.")}</div>
        <div class="eyebrow hub-sub">Sem dados suficientes (${noData.length})</div>
        <div class="hub-chips">${hubChips(noData, positions.some((i) => i.result.decision === "DADOS INSUFICIENTES") ? "Ja listadas acima em Precisa da sua atencao." : "Todas as posicoes tem dados para avaliar.")}</div>
        ${watchNoData ? `<p class="muted-text">${watchNoData} ativo(s) da watchlist/Top 10 sem dados para avaliar.</p>` : ""}
        ${renderWeightMap(rows)}
      </section>
    </div>`;
}

// --- Analise individual do ativo ---------------------------------------------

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

const PROTECTION_STATE_LABEL = { armada: "Armada", acionada: "Acionada", pendente: "Pendente de confirmacao", "nao-validada": "Maxima nao validada" };

function renderAssetAnalysis(ticker) {
  const rows = getComputedPortfolioRows();
  const item = decisionIndexFor(rows).get(normalizeTicker(ticker));
  if (!item) return "";
  const r = item.result;
  const list = (arr, empty) => (arr.length ? `<ul>${arr.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>` : `<p class="muted-text">${escapeHtml(empty)}</p>`);
  const protections = r.protections.items.length
    ? `<ul class="prot-list">${r.protections.items.map((p) => `<li><strong>${escapeHtml(p.label)}</strong> · <span class="prot-${p.state}">${PROTECTION_STATE_LABEL[p.state] || p.state}</span>${Number.isFinite(p.limit) ? ` · limite ${fmtCurrency(p.limit)}` : ""}${Number.isFinite(p.distancePct) && p.state === "armada" ? ` · ${fmtPct(Math.abs(p.distancePct))} de distancia` : ""}${p.note ? ` <span class="muted-text">(${escapeHtml(p.note)})</span>` : ""}</li>`).join("")}</ul>`
    : `<p class="muted-text">${item.source === "carteira" ? "Nenhuma protecao configurada (stop, trailing ou alvo de venda)." : "Ativo fora da carteira: sem protecoes."}</p>`;
  const H = window.DecisionHistory;
  const past = (state.decisionHistory || []).filter((e) => e.ticker === item.ticker).slice(-5).reverse();

  return `
    <div class="analysis-backdrop" data-close-analysis></div>
    <aside class="analysis-panel" role="dialog" aria-label="Analise de ${escapeHtml(item.ticker)}">
      <header class="analysis-head">
        <div>
          <div class="eyebrow">${SOURCE_LABEL[item.source] || ""} · ${r.context === "watch" ? "avaliacao para entrada" : "avaliacao da sua posicao"}</div>
          <h3>${escapeHtml(item.ticker)} <span class="muted-text">${escapeHtml(item.name || "")}</span></h3>
        </div>
        <button type="button" class="analysis-close" data-close-analysis aria-label="Fechar">&times;</button>
      </header>
      <div class="analysis-decision">
        ${decisionBadge(r)}
        <p class="analysis-headline">${escapeHtml(r.headline)}</p>
        <p class="muted-text">Horizonte: ${escapeHtml(r.horizon)}</p>
      </div>
      <p class="muted-text">A decisao do motor nao e o consenso dos analistas: o consenso entra na atratividade; protecoes, qualidade dos dados, risco e carteira vem antes.</p>
      <div class="dim-grid">
        ${dimensionCard("Atratividade", r.asset.attractiveness, "ativo")}
        ${dimensionCard("Momento de entrada", r.asset.timing, "ativo")}
        ${dimensionCard("Risco", r.risk, r.context === "watch" ? "ativo" : "posicao")}
        ${r.position ? dimensionCard("Adequacao a carteira", r.position.fit, "posicao") : dimensionCard("Adequacao a carteira", { level: "nao-se-aplica", label: "Fora da carteira", reason: "Avaliada quando o ativo entrar na carteira" }, "posicao")}
      </div>
      <div class="analysis-cols">
        <section><h4>A favor</h4>${list(r.favorable, "Nenhum fator favoravel com os dados disponiveis.")}</section>
        <section><h4>Contra</h4>${list(r.contrary, "Nenhum fator contrario com os dados disponiveis.")}</section>
      </div>
      <section><h4>Protecoes</h4>${protections}</section>
      <section><h4>O que pode mudar a decisao</h4>${list(r.conditions, "-")}</section>
      <section>
        <h4>Dados <span class="level-pill tone-${LEVEL_TONE[r.data.level] || "unk"}">${escapeHtml(r.data.label)}</span></h4>
        ${list(r.data.used.map((d) => `${d.label}: ${d.detail}`), "Nenhum dado de mercado disponivel.")}
        ${r.data.missing.length ? `<p class="warn-text">Faltam: ${escapeHtml(r.data.missing.join("; "))}</p>` : ""}
      </section>
      <details class="analysis-tech">
        <summary>Detalhes tecnicos</summary>
        <ul>
          <li>Regra aplicada: <span class="mono">${escapeHtml(r.ruleId)}</span>${window.Engine?.RULES?.[r.ruleId] ? ` — ${escapeHtml(window.Engine.RULES[r.ruleId].summary)}` : ""}</li>
          <li>Versao do motor: <span class="mono">${escapeHtml(r.engineVersion)}</span></li>
          <li>Upside ate o alvo medio: ${fmtPct(r.upsidePct)} · SMA50: ${fmtCurrency(toNumber(r.asset.timing.sma50, NaN))} · RSI: ${Number.isFinite(toNumber(r.asset.timing.rsi, NaN)) ? Math.round(r.asset.timing.rsi) : "-"}</li>
          ${r.asset.attractiveness.consensus?.available ? `<li>Consenso: ${escapeHtml(r.asset.attractiveness.consensus.label)} · conviccao ${r.asset.attractiveness.consensus.conviction}/100 (concordancia e cobertura dos analistas; nao e probabilidade de lucro)</li>` : ""}
          ${past.length ? `<li>Historico: ${past.map((e) => `${fmtDate(e.at)} ${escapeHtml(e.decision)} (${escapeHtml(e.ruleId)})`).join(" · ")}</li>` : ""}
        </ul>
      </details>
      <p class="hub-disclaimer">Apoio a decisao, nao recomendacao de investimento. Nao substitui as ordens de stop da sua corretora.</p>
    </aside>`;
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

// --- Orion: interpreta o resultado do motor; nao decide nada -----------------

function renderOrion(rows) {
  if (!rows.length) {
    return `<section class="orion"><div class="eyebrow">Orion · leitura da carteira</div><p class="muted-text">Cadastre ativos para eu interpretar as decisoes do motor.</p></section>`;
  }
  const E = window.Engine;
  const items = [...decisionIndexFor(rows).values()].filter((i) => i.source === "carteira");
  const count = (d) => items.filter((i) => i.result.decision === d).length;
  const sorted = items.slice().sort((a, b) => (E ? E.relevance(a.result) - E.relevance(b.result) : 0));
  const lead = sorted.filter((i) => ATTENTION_RULES.has(i.result.ruleId) || i.result.decision === "COMPRAR").slice(0, 3);
  const partial = items.filter((i) => i.result.data.level !== "completa");
  const missing = [...new Set(partial.flatMap((i) => i.result.data.missing))].slice(0, 3);

  const sentences = [];
  sentences.push(`Das ${items.length} posicoes: ${["VENDER", "REDUZIR", "AGUARDAR", "COMPRAR", "MANTER", "DADOS INSUFICIENTES"].filter((d) => count(d)).map((d) => `${count(d)} ${DECISION_META[d].label.toLowerCase()}`).join(", ")}.`);
  sentences.push(lead.length
    ? `Prioridade: ${lead.map((i) => `${i.ticker} (${i.result.decision.toLowerCase()})`).join(", ")}.`
    : "Nenhuma posicao pede acao agora; nao ha compra forcada para preencher a lista.");
  if (partial.length) sentences.push(`${partial.length} posicao(oes) com dados parciais${missing.length ? ` — faltam: ${missing.join("; ")}` : ""}.`);

  const actions = lead.map((i) => {
    const id = i.row.asset.id;
    const btn = i.result.decision === "COMPRAR"
      ? `<button class="btn primary" data-action="agent-buy-more" data-id="${id}">Registrar compra</button>`
      : i.result.decision === "VENDER"
        ? `<button class="btn warn" data-action="agent-sell-part" data-id="${id}">Registrar venda parcial</button><button class="btn danger" data-action="agent-sell-all" data-id="${id}">Registrar venda total</button>`
        : i.result.decision === "REDUZIR"
          ? `<button class="btn warn" data-action="agent-sell-part" data-id="${id}">Registrar venda parcial</button>`
          : "";
    return `<li><button type="button" class="link-btn" data-analyze="${escapeHtml(i.ticker)}"><strong>${escapeHtml(i.ticker)}</strong></button> ${decisionBadge(i.result)} <span class="muted-text">${escapeHtml(i.result.headline)}</span> ${btn}</li>`;
  }).join("");

  return `
    <section class="orion">
      <div class="eyebrow">Orion · leitura da carteira</div>
      <p>${sentences.map(escapeHtml).join(" ")}</p>
      ${actions ? `<ul class="orion-actions">${actions}</ul>` : ""}
      <p class="muted-text">O Orion so explica o que o motor decidiu (mesma decisao em todas as telas). Os botoes apenas registram operacoes feitas por voce na corretora.</p>
    </section>`;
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
          <button class="danger small" data-action="remove-alert-ticker" data-ticker="${escapeHtml(ticker)}">Remover ativo</button>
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
    <section class="orion">
      <div class="eyebrow">Orion · Top 10</div>
      <p>${buys.length
        ? `Compra fundamentada agora: ${buys.map((i) => i.ticker).join(", ")}.`
        : "Nenhum ativo do Top 10 atende hoje a todos os criterios de compra (atratividade alta e momento favoravel)."}
        ${waiting.length ? ` Atrativos, aguardando condicao: ${waiting.map((i) => i.ticker).join(", ")}.` : ""}</p>
      <p class="muted-text">Ranking por consenso dos analistas nao e recomendacao: a coluna Decisao vem do mesmo motor da carteira.</p>
    </section>`;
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
    <article class="kpi" title="Posicoes com protecao, risco de saida ou compra fundamentada (motor de decisao)">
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



function renderPortfolioPanel(rows) {
  const panel = document.getElementById("panel-portfolio");
  if (!panel) return;

  const rowsHtml = rows
    .map((row) => {
      const ticker = normalizeTicker(row.asset.ticker);
      const rowConsensus = window.Consensus && window.Consensus.computeConsensus
        ? window.Consensus.computeConsensus(row.analyst)
        : { label: "-", conviction: 0, available: false };
      // Decisao e motivo saem do motor (mesmos da central, alertas, Top 10 e Orion).
      const reasonText = row.decision.headline;
      const tone = (DECISION_META[row.decision.decision] || DECISION_META.MANTER).cls;

      const buyMorePrice = toNumber(row.asset.buyMorePrice, NaN);
      const currentPriceClass = Number.isFinite(row.currentPrice) && Number.isFinite(buyMorePrice) && row.currentPrice <= buyMorePrice
        ? "positive"
        : "";
      const targetMean = toNumber(row.analyst.targetMean, NaN);
      const targetMeanClass = Number.isFinite(row.currentPrice) && Number.isFinite(targetMean)
        ? (targetMean > row.currentPrice ? "positive" : "negative")
        : "";
      const technicalSellClass = Number.isFinite(row.currentPrice) && Number.isFinite(row.technicalSellPrice)
        ? (row.currentPrice >= row.technicalSellPrice ? "warn-text" : "")
        : "";
      // Status da cotacao sempre visivel quando nao e ao vivo.
      const qs = row.quoteState || { status: "unavailable", label: "Indisponivel" };
      // Tag so quando a cotacao NAO vale para gatilho (o atraso normal da fonte fica no title).
      const quoteTag = qs.triggerValid
        ? ""
        : ` <span class="quote-tag quote-${qs.status}">${escapeHtml(qs.label)}</span>`;
      const currentPriceDisplay = Number.isFinite(row.currentPrice)
        ? `${fmtCurrency(row.currentPrice)}${quoteTag}`
        : `-${quoteTag}`;
      const quoteTime = row.quote?.quoteTime ? ` (${fmtDate(row.quote.quoteTime)})` : "";
      const currentPriceTitle = `Cotacao: ${qs.label}${quoteTime}${qs.triggerValid ? "" : qs.analysisValid ? " — vale para analise, nao dispara gatilhos" : " — nao gera sinais"}`;

      return `
        <tr class="portfolio-row tone-${tone}">
          <td class="mono"><button type="button" class="link-btn" data-analyze="${escapeHtml(ticker)}" title="Ver analise">${escapeHtml(ticker)}</button></td>
          <td>${escapeHtml(row.asset.name || row.quote.name || ticker)}</td>
          <td class="decision-cell">${decisionBadge(row.decision)}</td>
          <td>${fmtNumber(toNumber(row.asset.quantity), 0)}</td>
          <td>${fmtCurrency(toNumber(row.asset.avgPrice))}</td>
          <td class="${currentPriceClass}" title="${currentPriceTitle}">${currentPriceDisplay}</td>
          <td>${fmtCurrency(row.investedValue)}</td>
          <td>${fmtCurrency(row.currentValue)}</td>
          <td class="${row.pnlValue >= 0 ? "positive" : "negative"}">${fmtCurrency(row.pnlValue)}</td>
          <td class="${row.pnlPct >= 0 ? "positive" : "negative"}">${fmtPct(row.pnlPct)}</td>
          <td class="${currentPriceClass}">${fmtCurrency(toNumber(row.asset.buyMorePrice, NaN))}</td>
          <td class="${targetMeanClass}">${fmtCurrency(toNumber(row.analyst.targetMean, NaN))}</td>
          <td>${fmtCurrency(toNumber(row.analyst.targetMax, NaN))}</td>
          <td class="consensus-cell">${consensusBadge(rowConsensus)}</td>
          ${convictionCell(rowConsensus)}
          <td class="${toNumber(row.upsidePct, 0) >= 0 ? "positive" : "negative"}">${fmtPct(row.upsidePct)}</td>
          <td class="${technicalSellClass}">${fmtCurrency(row.technicalSellPrice)}</td>
          <td class="signal-reason-cell" title="${escapeHtml(reasonText)}">${escapeHtml(reasonText)}</td>
          <td><button type="button" data-analyze="${escapeHtml(ticker)}">Analise</button></td>
          <td><button class="primary" data-action="buy-more-asset" data-id="${row.asset.id}">Comprei mais</button></td>
          <td><button data-action="edit-asset" data-id="${row.asset.id}">Editar</button></td>
          <td><button class="danger" data-action="remove-asset" data-id="${row.asset.id}">Remover</button></td>
        </tr>
      `;
    })
    .join("");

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
    ${rows.length ? renderDecisionHub(rows) : ""}
    <section class="surface positions">
    <h2 class="panel-title">Posicoes</h2>
    <p class="muted-text table-guidance">Consenso dos analistas e conviccao sao contexto de mercado, nao probabilidade de lucro. A Decisao vem do motor unico e considera protecoes, qualidade dos dados, risco, peso na carteira, atratividade e momento. Clique em Analise para ver o porque.</p>
    ${renderOrion(rows)}
    <form id="portfolioForm">
      <input type="hidden" name="id" />
      <div class="form-grid">
        <div class="field">
          <label>Ticker</label>
          <input name="ticker" required placeholder="PETR4" maxlength="12" />
        </div>
        <div class="field">
          <label>Nome</label>
          <input name="name" required placeholder="Petrobras" />
        </div>
        <div class="field">
          <label>Quantidade</label>
          <input name="quantity" type="number" min="1" step="1" required />
        </div>
        <div class="field">
          <label>Preco medio</label>
          <input name="avgPrice" type="number" min="0" step="0.01" required />
        </div>
        <div class="field">
          <label>Preco para comprar mais</label>
          <input name="buyMorePrice" type="number" min="0" step="0.01" required />
        </div>
        <div class="field">
          <label>Preco de venda desejado (opcional)</label>
          <input name="sellTargetPrice" type="number" min="0" step="0.01" />
        </div>
        <div class="field">
          <label>Trailing stop % (opcional)</label>
          <input name="trailingStop" type="number" min="0" step="0.1" />
        </div>
        <div class="field">
          <label>Stop loss % (opcional)</label>
          <input name="stopLoss" type="number" min="0" step="0.1" />
        </div>
        <div class="field span-4">
          <label>Observacoes</label>
          <textarea name="notes" placeholder="Contexto da sua estrategia"></textarea>
        </div>
      </div>
      <div class="actions">
        <button class="primary" type="submit">Salvar ativo</button>
        <button type="button" id="btnPortfolioClear">Limpar</button>
        <button type="button" id="btnUpdateNow">Atualizar agora</button>
        <button type="button" id="btnRefreshQuotesNow">Recarregar cotacoes</button>
      </div>
    </form>

    <div class="table-wrap">
      <table class="portfolio-table">
        <thead>
          <tr>
            <th>Ticker</th>
            <th>Empresa</th>
            <th class="decision-col">Decisao do motor</th>
            <th>Quantidade</th>
            <th>Preco medio</th>
            <th>Preco atual</th>
            <th>Valor investido</th>
            <th>Valor atual</th>
            <th>Lucro/Prejuizo R$</th>
            <th>Lucro/Prejuizo %</th>
            <th>Preco comprar mais</th>
            <th>Preco-alvo analistas</th>
            <th>Alvo maximo analistas</th>
            <th class="context-col" title="Contexto de mercado; a decisao do motor considera tambem protecoes, dados, risco e carteira">Consenso analistas (contexto)</th>
            <th>Convicção</th>
            <th>Upside ate alvo %</th>
            <th>Preco tecnico venda</th>
            <th>Motivo</th>
            <th>Analise</th>
            <th>Comprei mais</th>
            <th>Editar</th>
            <th>Remover</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || '<tr><td colspan="22" class="empty">Nenhum ativo cadastrado.</td></tr>'}
        </tbody>
      </table>
    </div>
    </section>
  `;
}



function renderTop10Panel(rows = getComputedPortfolioRows()) {
  const panel = document.getElementById("panel-top10");
  if (!panel) return;
  const index = decisionIndexFor(rows);

  const rowsHtml = state.top10
    .map((item) => {
      const upside = calculateUpside(item.currentPrice, item.targetMean);
      const evaluated = index.get(normalizeTicker(item.ticker));
      return `
        <tr>
          <td>${item.rank}</td>
          <td class="mono">${escapeHtml(item.ticker)}</td>
          <td>${escapeHtml(item.company)}</td>
          <td class="decision-cell" title="${escapeHtml(evaluated?.result.headline || "")}">${evaluated ? `${decisionBadge(evaluated.result)}${evaluated.source === "carteira" ? ' <span class="muted-text">na carteira</span>' : ""}` : "-"}</td>
          <td>${fmtCurrency(item.currentPrice)}</td>
          <td>${fmtCurrency(item.targetMean)}</td>
          <td>${fmtCurrency(toNumber(item.targetMax, NaN))}</td>
          <td class="${toNumber(upside, 0) >= 0 ? "positive" : "negative"}">${fmtPct(upside)}</td>
          <td>${recommendationBadge(item.recommendation)}</td>
          <td>${fmtNumber(item.analystsCount, 0)}</td>
          <td><button type="button" data-analyze="${escapeHtml(item.ticker)}">Analise</button></td>
          <td><button data-action="add-top10-watchlist" data-ticker="${item.ticker}">Adicionar</button></td>
          <td><button class="primary" data-action="add-top10-portfolio" data-ticker="${item.ticker}">Adicionar</button></td>
        </tr>
      `;
    })
    .join("");

  panel.innerHTML = `
    <h2 class="panel-title">Top 10 Analistas</h2>
    ${renderTop10Summary(rows)}
    <div class="toolbar">
      <div class="toolbar-note">Fonte: consenso de analistas via camada de servico (backend/API).</div>
      <button id="btnRefreshTop10">Recarregar Top 10</button>
    </div>

    ${state.top10Message ? `<p class="alert-empty">${escapeHtml(state.top10Message)}</p>` : ""}

    <div class="table-wrap">
      <table class="top10-table">
        <thead>
          <tr>
            <th>Ranking</th>
            <th>Ticker</th>
            <th>Empresa</th>
            <th class="decision-col">Decisao</th>
            <th>Preco atual</th>
            <th>Preco-alvo medio</th>
            <th>Alvo maximo</th>
            <th>Upside %</th>
            <th>Recomendacao media</th>
            <th>Numero analistas</th>
            <th>Analise</th>
            <th>Adicionar a watchlist</th>
            <th>Adicionar a carteira</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || '<tr><td colspan="13" class="empty">Nenhum dado de top 10 no momento.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
}

function registerSaleFromPortfolio(assetIdOrTicker, quantityInput, salePriceInput, options = {}) {
  const quantity = Math.floor(toNumber(quantityInput, 0));
  const salePrice = toNumber(salePriceInput, NaN);
  const tickerOrId = String(assetIdOrTicker || "").trim();

  const asset = state.portfolio.find((item) => item.id === tickerOrId)
    || state.portfolio.find((item) => normalizeTicker(item.ticker) === normalizeTicker(tickerOrId));

  if (!asset) {
    throw new Error("Ativo nao encontrado na carteira para registrar venda.");
  }

  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error("Quantidade de venda invalida.");
  }

  const currentQty = Math.floor(toNumber(asset.quantity, 0));
  if (quantity > currentQty) {
    throw new Error("Quantidade de venda maior que a posicao disponivel.");
  }

  if (!Number.isFinite(salePrice) || salePrice <= 0) {
    throw new Error("Preco de venda invalido.");
  }

  const avgCost = toNumber(asset.avgPrice, 0);
  const proceeds = quantity * salePrice;
  const costBasis = quantity * avgCost;
  const pnlValue = proceeds - costBasis;
  const pnlPct = costBasis > 0 ? (pnlValue / costBasis) * 100 : 0;
  const date = String(options.date || new Date().toISOString().slice(0, 10));

  state.salesHistory.unshift({
    id: uid(),
    ticker: normalizeTicker(asset.ticker),
    assetName: asset.name || normalizeTicker(asset.ticker),
    quantity,
    salePrice,
    avgCost,
    proceeds,
    costBasis,
    pnlValue,
    pnlPct,
    date,
    note: String(options.note || "").trim(),
    source: options.source || "manual",
    createdAt: new Date().toISOString()
  });

  if (state.salesHistory.length > 500) {
    state.salesHistory = state.salesHistory.slice(0, 500);
  }

  const nextQty = currentQty - quantity;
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
    <h2 class="panel-title">Vendas</h2>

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
          <input name="date" type="date" value="${new Date().toISOString().slice(0, 10)}" required />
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
    return "Oportunidade analistas: upside atrativo com cobertura de analistas e recomendacao favoravel.";
  }

  if (t === "monitorar") {
    return "Monitorar: ticker acompanhado sem gatilho critico no momento.";
  }

  return "Sinal de monitoramento do agente para apoiar sua decisao.";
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
    const suggested = toNumber(meta.suggestedHigh, NaN);
    return `
      <li class="review-item">
        <div><strong class="mono">${escapeHtml(ticker)}</strong> · maxima do trailing ${fmtCurrency(stored)} nao confirmada</div>
        <div class="muted-text">${escapeHtml(meta.reason || "")}. Enquanto isso, o trailing deste ativo nao dispara.</div>
        <div class="actions">
          ${Number.isFinite(suggested) ? `<button type="button" class="primary" data-trailing-action="use-history" data-ticker="${escapeHtml(ticker)}">Usar maxima do historico (${fmtCurrency(suggested)})</button>` : ""}
          <button type="button" data-trailing-action="keep" data-ticker="${escapeHtml(ticker)}">Manter ${fmtCurrency(stored)}</button>
          <button type="button" data-trailing-action="restart" data-ticker="${escapeHtml(ticker)}">Recomecar pelo preco atual</button>
        </div>
      </li>`;
  }).join("");
  return `<section class="surface review-box"><div class="eyebrow">Revisao necessaria</div><ul class="review-list">${items}</ul></section>`;
}

function renderAlertsPanel(rows = []) {
  const panel = document.getElementById("panel-alerts");
  if (!panel) return;

  const A = window.Alerts;
  const sorted = A ? A.sortAlerts(state.alerts) : state.alerts;
  const active = A ? sorted.filter(A.isActiveAlert) : sorted;
  const resolved = A ? sorted.filter((a) => !A.isActiveAlert(a)) : [];
  const legacyHead = `
    <tr>
      <th>Ticker</th>
      <th>Status</th>
      <th>Prioridade</th>
      <th>Tipo</th>
      <th>Mensagem</th>
      <th>Preco atual</th>
      <th>Alvo analistas</th>
      <th>Alvo maximo</th>
      <th>Upside %</th>
      <th>Orientacao</th>
      <th>Cobertura</th>
      <th>Preco comprar mais</th>
      <th>Visto em</th>
      <th>Acao</th>
    </tr>`;
  void legacyHead;
  // Um bloco por ativo, com a decisao do motor (mesma da carteira e da central).
  const activeHtml = renderAlertGroups(active, rows);
  const reviewsHtml = renderTrailingReviews();
  const resolvedHtml = resolved.map(renderAlertLine).join("");

  panel.innerHTML = `
    <h2 class="panel-title">Alertas</h2>
    <form id="addAlertForm">
      <div class="form-grid">
        <div class="field">
          <label>Buscar por nome</label>
          <input name="name" placeholder="Ex: Petrobras (opcional)" autocomplete="off" />
        </div>
        <div class="field">
          <label>Ticker <span style="color:var(--accent)">(obrigatorio)</span></label>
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
    ${reviewsHtml}
    <div class="alert-groups">${activeHtml}</div>
    <details class="alert-history"${resolved.length ? "" : " hidden"}>
      <summary>Historico de alertas resolvidos (${resolved.length})</summary>
      <div class="actions" style="margin-top:10px">
        <button class="danger" id="btnClearAlerts">Limpar historico</button>
      </div>
      <ul class="alert-lines">${resolvedHtml}</ul>
    </details>
    <p class="toolbar-note" style="margin-top:10px">
      Varios alertas por ativo sao mantidos lado a lado; o mesmo gatilho repetido atualiza o alerta existente.
      "Precisa atualizar": o gatilho aconteceu, mas a cotacao atual nao e confiavel para confirma-lo.
      A decisao de cada ativo e a mesma exibida na carteira e na central (motor unico).
      Cotacoes com atraso de ~15 min: confirme o preco na corretora antes de agir.
    </p>
    <div class="legend-box" style="margin-top:10px">
      <strong style="display:block;margin-bottom:6px">Legenda dos sinais</strong>
      <div class="toolbar-note">RSI extremo: indicador em faixa de sobrecompra, sugerindo movimento esticado.</div>
      <div class="toolbar-note">Perda de tendencia: preco abaixo da media de 50 dias.</div>
      <div class="toolbar-note">Preco-alvo atingido: preco atual chegou no alvo de venda definido.</div>
      <div class="toolbar-note">Trailing stop acionado: preco recuou mais que o limite apos renovar maxima.</div>
      <div class="toolbar-note">Stop loss acionado: preco caiu abaixo do limite de protecao.</div>
      <div class="toolbar-note">Queda com volume: queda relevante com volume acima da media dos pregoes anteriores.</div>
      <div class="toolbar-note">Recompra atingida: preco chegou na faixa para comprar mais definida na carteira (nao e, sozinha, recomendacao de compra).</div>
      <div class="toolbar-note">Oportunidade analistas: emitida so quando o motor decide COMPRAR (atratividade alta, momento favoravel, espaco na carteira e nenhuma protecao pendente).</div>
    </div>
  `;
}

function renderWatchlistPanel(rows = getComputedPortfolioRows()) {
  const panel = document.getElementById("panel-watchlist");
  if (!panel) return;
  const index = decisionIndexFor(rows);

  const rowsHtml = state.watchlist
    .map((item) => {
      const ticker = normalizeTicker(item.ticker);
      const evaluated = index.get(ticker);
      const quote = state.quoteCache.get(ticker)?.data || {};
      const analyst = state.analystCache.get(ticker)?.data || {};
      return `
        <tr>
          <td class="mono">${escapeHtml(ticker)}</td>
          <td>${escapeHtml(item.name || quote.name || ticker)}</td>
          <td class="decision-cell" title="${escapeHtml(evaluated?.result.headline || "")}">${evaluated ? `${decisionBadge(evaluated.result)} ${quoteTagFor(evaluated.quoteState)}` : "-"}</td>
          <td>${fmtCurrency(toNumber(quote.price, NaN))}</td>
          <td>${fmtCurrency(toNumber(item.buyDesiredPrice, NaN))}</td>
          <td>${fmtCurrency(toNumber(analyst.targetMean, NaN))}</td>
          <td>${fmtCurrency(toNumber(analyst.targetMax, NaN))}</td>
          <td>${recommendationBadge(analyst.recommendation || "")}</td>
          <td>${escapeHtml(item.notes || "-")}</td>
          <td><button type="button" data-analyze="${escapeHtml(ticker)}">Analise</button></td>
          <td><button class="danger" data-action="remove-watch" data-id="${item.id}">Remover</button></td>
        </tr>
      `;
    })
    .join("");

  panel.innerHTML = `
    <h2 class="panel-title">Watchlist</h2>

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
        <button class="primary" type="submit">Adicionar watchlist</button>
      </div>
    </form>

    <div class="table-wrap">
      <table class="watch-table">
        <thead>
          <tr>
            <th>Ticker</th>
            <th>Nome</th>
            <th class="decision-col">Decisao</th>
            <th>Preco atual</th>
            <th>Preco compra desejado</th>
            <th>Preco-alvo analistas</th>
            <th>Alvo maximo analistas</th>
            <th>Recomendacao</th>
            <th>Observacao</th>
            <th>Analise</th>
            <th>Remover</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || '<tr><td colspan="11" class="empty">Nenhum item na watchlist.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
}

// Criterios de atratividade: padrao recomendado + ajuste avancado com limites seguros.
function renderEngineSettings() {
  const E = window.Engine;
  const p = engineParams();
  const lim = E?.USER_PARAMS || { minAnalysts: { min: 3, max: 20 }, attractiveUpsidePct: { min: 10, max: 40 } };
  const def = E?.ENGINE_CONFIG || { minAnalysts: 3, attractiveUpsidePct: 15 };
  const status = !p ? "" : p.isDefault ? "Em uso: padrao recomendado" : `Em uso: personalizado (${escapeHtml(p.paramsId)})`;
  return `
    <div class="engine-settings">
      <strong>Criterios de atratividade do motor</strong>
      <p class="toolbar-note">Padrao recomendado: pelo menos ${def.minAnalysts} analistas e alvo medio ${def.attractiveUpsidePct}% acima do preco, com consenso de compra. ${status}. Estes criterios nunca anulam stop, trailing ou alvo de venda, e cada decisao registra os parametros usados.</p>
      <details${p && !p.isDefault ? " open" : ""}>
        <summary>Configuracoes avancadas</summary>
        <div class="form-grid">
          <div class="field">
            <label>Minimo de analistas (${lim.minAnalysts.min} a ${lim.minAnalysts.max})</label>
            <input name="engineMinAnalysts" type="number" min="${lim.minAnalysts.min}" max="${lim.minAnalysts.max}" step="1" placeholder="padrao ${def.minAnalysts}" value="${state.settings.engineMinAnalysts ?? ""}" />
          </div>
          <div class="field">
            <label>Upside minimo para atratividade alta, % (${lim.attractiveUpsidePct.min} a ${lim.attractiveUpsidePct.max})</label>
            <input name="engineAttractiveUpsidePct" type="number" min="${lim.attractiveUpsidePct.min}" max="${lim.attractiveUpsidePct.max}" step="1" placeholder="padrao ${def.attractiveUpsidePct}" value="${state.settings.engineAttractiveUpsidePct ?? ""}" />
          </div>
        </div>
        <button type="button" id="btnEngineDefaults">Restaurar padroes</button>
      </details>
    </div>`;
}

function renderSettingsPanel() {
  const panel = document.getElementById("panel-settings");
  if (!panel) return;

  const cloudStatus = escapeHtml(getCloudStatusText());
  const accountEmail = escapeHtml(state.session.user?.email || "");

  panel.innerHTML = `
    <h2 class="panel-title">Configuracoes</h2>
    <p class="toolbar-note">
      A camada de dados esta pronta para backend/API premium. Se endpoints de analistas nao estiverem disponiveis,
      a aplicacao continua funcionando sem quebrar.
    </p>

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
      <div class="form-grid">
        <div class="field span-2">
          <label>URL base backend/API</label>
          <input name="apiBaseUrl" placeholder="Vazio = mesma URL do site publicado" value="${escapeHtml(state.settings.apiBaseUrl)}" />
        </div>
        <div class="field">
          <label>Refresh automatico (ms)</label>
          <input name="autoRefreshMs" type="number" min="10000" step="1000" value="${toNumber(state.settings.autoRefreshMs, 60000)}" />
        </div>
        <div class="field span-2">
          <label>Endpoint Top 10 analistas</label>
          <input name="backendTop10Endpoint" value="${escapeHtml(state.settings.backendTop10Endpoint)}" />
        </div>
        <div class="field span-2">
          <label>Endpoint analistas por ticker</label>
          <input name="backendAnalystEndpoint" value="${escapeHtml(state.settings.backendAnalystEndpoint)}" />
        </div>
        <div class="field span-2">
          <label style="display:flex;align-items:center;gap:8px">
            <input name="notifySellTarget" type="checkbox" ${state.settings.notifySellTarget ? "checked" : ""} />
            Notificar quando atingir preco esperado de venda
          </label>
        </div>
        <div class="field span-2">
          ${renderEngineSettings()}
        </div>
        <div class="field">
          <label>Teto de peso para aportar (% da carteira)</label>
          <input name="maxWeightToBuy" type="number" min="1" max="100" step="1" value="${toNumber(state.settings.maxWeightToBuy, 25)}" />
        </div>
        <div class="field">
          <label>Peso para sugerir reducao (%)</label>
          <input name="rebalanceWeight" type="number" min="1" max="100" step="1" value="${toNumber(state.settings.rebalanceWeight, 35)}" />
        </div>
        <div class="field span-2">
          <label style="display:flex;align-items:center;gap:8px">
            <input name="opportunityRequireBuy" type="checkbox" ${state.settings.opportunityRequireBuy ? "checked" : ""} />
            Exigir recomendacao favoravel (compra/outperform)
          </label>
        </div>
      </div>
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
      portfolioForm.reset();
      render();
      await updateAllData();
    };
  }

  const btnPortfolioClear = document.getElementById("btnPortfolioClear");
  if (btnPortfolioClear && portfolioForm) {
    btnPortfolioClear.onclick = () => {
      portfolioForm.reset();
      const hidden = portfolioForm.querySelector('input[name="id"]');
      if (hidden) hidden.value = "";
    };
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
      state.settings.autoRefreshMs = Math.max(10000, toNumber(fd.get("autoRefreshMs"), 60000));
      state.settings.backendTop10Endpoint = String(fd.get("backendTop10Endpoint") || "/api/market/top10-analysts").trim();
      state.settings.backendAnalystEndpoint = String(fd.get("backendAnalystEndpoint") || "/api/market/analyst").trim();
      state.settings.cloudAutoSync = fd.get("cloudAutoSync") === "on" ? true : state.settings.cloudAutoSync;
      state.settings.notifySellTarget = fd.get("notifySellTarget") === "on";
      state.settings.opportunityRequireBuy = fd.get("opportunityRequireBuy") === "on";
      if (window.Concentration) {
        // Vazio = padrao recomendado; fora dos limites e ajustado pelo motor (resolveEngineConfig).
        const engineValue = (name) => {
          const raw = String(fd.get(name) ?? "").trim();
          return raw === "" || !Number.isFinite(Number(raw)) ? null : Number(raw);
        };
        state.settings.engineMinAnalysts = engineValue("engineMinAnalysts");
        state.settings.engineAttractiveUpsidePct = engineValue("engineAttractiveUpsidePct");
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
            resolveConflict: (localOnly) => {
              mergedCount = localOnly.total;
              return confirmLocalOnlyMerge(localOnly) ? "merge" : "cloud";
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
      button.onclick = async () => {
        const action = button.dataset.action;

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

        const id = button.dataset.id;
        const asset = state.portfolio.find((a) => a.id === id);
        if (!asset) return;

        if (action === "agent-buy-more") {
          const basePrice = state.quoteCache.get(normalizeTicker(asset.ticker))?.data?.price;
          const qty = promptNumber(`Quantidade a comprar de ${asset.ticker}:`, "1");
          if (qty === null) return;
          if (!Number.isFinite(qty) || qty <= 0) {
            window.alert("Quantidade invalida.");
            return;
          }

          const price = promptNumber("Preco unitario da compra:", Number.isFinite(basePrice) ? String(Number(basePrice).toFixed(2)) : String(toNumber(asset.avgPrice, 0)));
          if (price === null) return;
          if (!Number.isFinite(price) || price <= 0) {
            window.alert("Preco unitario invalido.");
            return;
          }

          const buyQty = Math.floor(qty);
          if (buyQty <= 0) {
            window.alert("Use quantidade inteira maior que zero.");
            return;
          }

          const currentQty = Math.floor(toNumber(asset.quantity, 0));
          const currentAvg = toNumber(asset.avgPrice, 0);
          const nextQty = currentQty + buyQty;
          const nextAvg = ((currentQty * currentAvg) + (buyQty * price)) / nextQty;

          asset.quantity = nextQty;
          asset.avgPrice = Number(nextAvg.toFixed(4));
          asset.updatedAt = new Date().toISOString();

          savePortfolio();
          render();
          await updateAllData();
          return;
        }

        if (action === "agent-sell-part") {
          const currentQty = Math.floor(toNumber(asset.quantity, 0));
          if (currentQty <= 1) {
            window.alert("Ativo com apenas 1 unidade. Use 'Zerar posicao'.");
            return;
          }

          const suggested = Math.max(1, Math.floor(currentQty / 2));
          const qty = promptNumber(`Quantidade a vender de ${asset.ticker} (maximo ${currentQty - 1}):`, String(suggested));
          if (qty === null) return;
          const sellQty = Math.floor(qty);

          if (!Number.isFinite(sellQty) || sellQty <= 0 || sellQty >= currentQty) {
            window.alert("Quantidade invalida para venda parcial.");
            return;
          }

          const quotePrice = toNumber(state.quoteCache.get(normalizeTicker(asset.ticker))?.data?.price, NaN);
          const defaultPrice = Number.isFinite(quotePrice) ? String(Number(quotePrice).toFixed(2)) : String(toNumber(asset.avgPrice, 0));
          const salePrice = promptNumber(`Preco unitario da venda de ${asset.ticker}:`, defaultPrice);
          if (salePrice === null) return;
          if (!Number.isFinite(salePrice) || salePrice <= 0) {
            window.alert("Preco de venda invalido.");
            return;
          }

          try {
            registerSaleFromPortfolio(asset.id, sellQty, salePrice, {
              note: "Venda parcial via agente",
              source: "agent"
            });
          } catch (error) {
            window.alert(error.message || "Falha ao registrar venda parcial.");
            return;
          }

          render();
          await updateAllData();
          return;
        }

        if (action === "agent-sell-all") {
          const confirmed = window.confirm(`Confirmar zeragem total de ${asset.ticker}?`);
          if (!confirmed) return;

          const quotePrice = toNumber(state.quoteCache.get(normalizeTicker(asset.ticker))?.data?.price, NaN);
          const defaultPrice = Number.isFinite(quotePrice) ? String(Number(quotePrice).toFixed(2)) : String(toNumber(asset.avgPrice, 0));
          const salePrice = promptNumber(`Preco unitario para zerar ${asset.ticker}:`, defaultPrice);
          if (salePrice === null) return;
          if (!Number.isFinite(salePrice) || salePrice <= 0) {
            window.alert("Preco de venda invalido.");
            return;
          }

          try {
            registerSaleFromPortfolio(asset.id, Math.floor(toNumber(asset.quantity, 0)), salePrice, {
              note: "Zeragem via agente",
              source: "agent"
            });
          } catch (error) {
            window.alert(error.message || "Falha ao zerar posicao.");
            return;
          }

          render();
          await updateAllData();
          return;
        }

        if (action === "buy-more-asset") {
          const basePrice = state.quoteCache.get(normalizeTicker(asset.ticker))?.data?.price;
          const qty = promptNumber(`Quantidade comprada hoje de ${asset.ticker}:`, "1");
          if (qty === null) return;
          if (!Number.isFinite(qty) || qty <= 0) {
            window.alert("Quantidade invalida.");
            return;
          }

          const price = promptNumber(
            "Preco unitario pago hoje:",
            Number.isFinite(basePrice) ? String(Number(basePrice).toFixed(2)) : String(toNumber(asset.avgPrice, 0))
          );
          if (price === null) return;
          if (!Number.isFinite(price) || price <= 0) {
            window.alert("Preco unitario invalido.");
            return;
          }

          const buyQty = Math.floor(qty);
          if (buyQty <= 0) {
            window.alert("Use quantidade inteira maior que zero.");
            return;
          }

          const currentQty = Math.floor(toNumber(asset.quantity, 0));
          const currentAvg = toNumber(asset.avgPrice, 0);
          const nextQty = currentQty + buyQty;
          const nextAvg = ((currentQty * currentAvg) + (buyQty * price)) / nextQty;

          asset.quantity = nextQty;
          asset.avgPrice = Number(nextAvg.toFixed(4));
          asset.updatedAt = new Date().toISOString();

          savePortfolio();
          render();
          await updateAllData();
          return;
        }

        if (action === "remove-asset") {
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
          form.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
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
      // Limpa so o historico resolvido: alertas ativos nunca sao apagados por aqui.
      btnClearAlerts.onclick = () => {
        if (!window.confirm("Apagar o historico de alertas resolvidos? Os alertas ativos continuam.")) return;
        const A = window.Alerts;
        state.alerts = A ? state.alerts.filter(A.isActiveAlert) : state.alerts;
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
    if (event.target.closest?.("[data-close-analysis]")) {
      closeAssetAnalysis();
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
    if (event.key === "Escape") closeAssetAnalysis();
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
  initExternalNoiseMonitor();
  render();
  await checkApiHealth();
  updateStatusLine();

  const restored = await restoreCloudSession();
  if (restored) {
    await loadLegacyCloudData();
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
    if (!event.target.closest?.("#btnEngineDefaults")) return;
    state.settings.engineMinAnalysts = null;
    state.settings.engineAttractiveUpsidePct = null;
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
