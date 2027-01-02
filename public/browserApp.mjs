import { publicRoleName, publicTeamName } from "../src/constants.mjs";
import { WerewolfGame } from "../src/gameEngine.mjs";
import { HttpResponseProvider, SessionManager } from "./httpResponseProvider.mjs";
import { PseudoResponseProvider } from "../src/responseProvider.mjs";
import { InterpreterShadowClient, shouldObserveInterpreterShadow } from "./interpreterShadowClient.mjs";
import { appendBrowserPublicationNode, consumeLiveActionDisplay, dispatchPlayerActionWithConsumerMode, reconcileBrowserPublicationNodes } from "../src/playerDisplaySink.mjs";
import { createNpcBrowserPublicationSink } from "../src/npcBrowserPublicationSink.mjs";
import { createProductionNpcStructuredDeliveryIntegration } from "../src/npcProductionIntegration.mjs";
import { createNpcProductionObservationLedger, formatNpcProductionObservationRecord } from "../src/npcProductionObservationLedger.mjs";
import { PseudoInterpreterProvider, createLocalInterpreterHttpProvider } from "../src/interpreterTransport.mjs";
import { buildGameLogExport, buildGameLogFilename } from "./logExport.mjs";
import { CAST_ROSTER } from "../src/cast.mjs";

const elements = {
  statusLine: document.querySelector("#statusLine"),
  newGameButton: document.querySelector("#newGameButton"),
  scenarioSelect: document.querySelector("#scenarioSelect"),
  playerGrid: document.querySelector("#playerGrid"),
  askForm: document.querySelector("#askForm"),
  targetSelect: document.querySelector("#targetSelect"),
  questionInput: document.querySelector("#questionInput"),
  askButton: document.querySelector("#askButton"),
  askAllButton: document.querySelector("#askAllButton"),
  voteButton: document.querySelector("#voteButton"),
  playerVoteSelect: document.querySelector("#playerVoteSelect"),
  nightButton: document.querySelector("#nightButton"),
  saveLogButton: document.querySelector("#saveLogButton"),
  logList: document.querySelector("#logList"),
  voteList: document.querySelector("#voteList"),
  devModeToggle: document.querySelector("#devModeToggle"),
  developerPanel: document.querySelector("#developerPanel"),
  portraitStage: document.querySelector("#portraitStage"),
  portraitName: document.querySelector("#portraitName"),
  portraitSubtitle: document.querySelector("#portraitSubtitle"),
  portraitImage: document.querySelector("#portraitImage"),
  portraitExpression: document.querySelector("#portraitExpression")
};

let game;
let snapshot;
let logCursor = 0;
let devLogCursor = 0;
let canRunNight = false;
let isDevMode = false;
let devLogEntries = [];
let devLogFilterKind = "";
let devLogFilterNpc = "";
let runtimeConfig = null;
let sessionManager = new SessionManager();
let currentGameId = 0;
let interpreterShadowClient = null;
let shadowObservations = [];
let playerFacingLog = [];
let playerPublicationDomBookkeeping = new Map();
let npcPublicationDomBookkeeping = new Map();
let pendingBrowserDisplayHandoff = null;
let structuredGameSessionId;
let npcProductionObservationLedger = null;

initializeApp();

async function initializeApp() {
  try {
    const res = await fetch("/api/runtime-config");
    if (!res.ok) throw new Error("Failed to fetch runtime config");
    runtimeConfig = await res.json();
    startNewGame();
  } catch (error) {
    console.error("Initialization error:", error);
    elements.statusLine.textContent = "サーバーに接続できません。";
    alert("初期化エラー: サーバーに接続できません。");
  }
}

elements.devModeToggle.addEventListener("click", () => {
  isDevMode = !isDevMode;
  elements.devModeToggle.setAttribute("aria-pressed", isDevMode);
  elements.devModeToggle.setAttribute("aria-expanded", isDevMode);
  elements.devModeToggle.textContent = `開発者モード：${isDevMode ? "入" : "切"}`;
  elements.developerPanel.hidden = !isDevMode;

  if (isDevMode) {
    refreshDiagnosticsSafely();
  } else {
    try { elements.developerPanel.replaceChildren(); } catch { /* diagnostic isolation */ }
  }
});

elements.newGameButton.addEventListener("click", () => {
  startNewGame();
});

elements.askForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (pendingBrowserDisplayHandoff) {
    const retried = await retryPendingBrowserDisplay();
    if (retried) elements.questionInput.value = "";
    return;
  }
  const target = elements.targetSelect.value;
  const input = elements.questionInput.value.trim();
  if (!target || !input || snapshot.winner) {
    return;
  }

  const gameIdAtSubmit = currentGameId;
  if (shouldObserveInterpreterShadow(runtimeConfig) && interpreterShadowClient) interpreterShadowClient.observe({ snapshot, rawText: input, gameId: gameIdAtSubmit, targetNpcId: target });
  const result = await dispatch({
    type: "ask_npc",
    target,
    input
  });

  if (result && sessionManager.isCurrentGame(gameIdAtSubmit)) {
    elements.questionInput.value = "";
  }
});

elements.askAllButton.addEventListener("click", async () => {
  const input = elements.questionInput.value.trim();
  if (!input || snapshot.winner) {
    return;
  }

  const gameIdAtSubmit = currentGameId;
  const result = await dispatch({
    type: "ask_all",
    input
  });

  if (result && sessionManager.isCurrentGame(gameIdAtSubmit)) {
    elements.questionInput.value = "";
  }
});

elements.voteButton.addEventListener("click", async () => {
  if (snapshot.winner || canRunNight) {
    return;
  }

  const playerTargetId = elements.playerVoteSelect.value || undefined;
  const action = await dispatch({ type: "advance_vote", playerTargetId });
  if (action) {
    canRunNight = !action.result?.revoteRequired && !action.publicSnapshot.winner;
    render(action.publicSnapshot);
  }
});

elements.nightButton.addEventListener("click", async () => {
  if (!canRunNight || snapshot.winner) {
    return;
  }

  canRunNight = false;
  const action = await dispatch({ type: "run_night" });
  if (action) {
    render(action.publicSnapshot);
  }
});

elements.saveLogButton.addEventListener("click", () => {
  if (!game) {
    return;
  }

  let developerSnapshot = null;
  let developerLogText = null;
  if (isDevMode) {
    try {
      developerSnapshot = game.getDeveloperDiagnostics({ logCursor: 0 }).snapshot;
      developerLogText = game.formatDeveloperLog();
    } catch { /* diagnostic isolation: export the public log only */ }
  }

  const now = new Date();
  const text = buildGameLogExport({
    exportedAt: now,
    snapshot: game.getPublicSnapshot(),
    playerLogText: game.formatPlayerLog(),
    developerSnapshot,
    developerLogText
  });
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = buildGameLogFilename(now);
  link.click();
  URL.revokeObjectURL(url);
});

function startNewGame() {
  const nextGameId = sessionManager.startNewGame();
  game?.destroy?.();
  npcProductionObservationLedger?.reset();
  npcProductionObservationLedger = null;
  structuredGameSessionId = null;
  pendingBrowserDisplayHandoff = null;
  elements.questionInput.value = "";
  for (const node of elements.logList.querySelectorAll("[data-npc-publication-id]")) node.remove();
  npcPublicationDomBookkeeping.clear();
  playerPublicationDomBookkeeping.clear();
  currentGameId = nextGameId;
  typewriterQueue.length = 0;
  typewriterSeenPositions.clear();
  if (elements.portraitName) elements.portraitName.textContent = "";
  if (elements.portraitSubtitle) elements.portraitSubtitle.textContent = "";

  // Always use HttpResponseProvider, delegate selection to server
  const responseProvider = new HttpResponseProvider({
    sessionManager
  });
  interpreterShadowClient = shouldObserveInterpreterShadow(runtimeConfig) ? new InterpreterShadowClient({ provider: responseProvider, sessionManager, observer: (entry) => { shadowObservations = [...shadowObservations.slice(-99), Object.freeze({ ...entry })]; } }) : null;
  shadowObservations = [];

  const capturedGameId = currentGameId;
  // The village members are whoever wandered in: a random draw
  // from the twelve, every game (2026-12-31, user decision; no
  // selection screen, so a game starts immediately).
  const castSize = elements.scenarioSelect?.value === "village9" ? 9 : 5;
  const castIds = typeof document !== "undefined" && document.visibilityState === "visible"
    ? [...CAST_ROSTER].sort(() => Math.random() - 0.5).slice(0, castSize).map((member) => member.id)
    : undefined;
  game = WerewolfGame.create({
    scenario: elements.scenarioSelect?.value ?? "default",
    castIds,
    seed: Date.now(),
    shuffleRoles: true,
    responseProvider,
    interpreterProvider: runtimeConfig?.provider === "pseudo"
      ? createLocalInterpreterHttpProvider(new PseudoInterpreterProvider(), { createServerCorrelationId: () => `server-browser-${globalThis.crypto.randomUUID()}` })
      : responseProvider,
    interpreterValidationEnabled: runtimeConfig?.interpreterValidationMode === true,
    playerConversationCommitEnabled: runtimeConfig?.playerConversationCommitMode === true,
    playerStructuredConsumerEnabled: runtimeConfig?.playerStructuredConsumerMode === true,
    npcStructuredReactionEnabled: runtimeConfig?.npcStructuredReactionMode === true,
    createNpcStructuredProductionIntegration: ({ gameSessionId, authorityPort, deliveryReadPort }) => {
      structuredGameSessionId = gameSessionId;
      const observationLedger = createNpcProductionObservationLedger({ gameSessionId, capacity: 200 });
      const sink = createNpcBrowserPublicationSink({
        getConversationContainer: () => sessionManager.isCurrentGame(capturedGameId) ? elements.logList : null,
        createTextNode: (text) => document.createTextNode(text),
        createMessageNode: ({ textNode, publicationId, deliveryAttemptId }) => {
          const node = document.createElement("div");
          node.className = "log-entry npc-canonical-publication";
          node.dataset.speakerId = pendingBrowserDisplayHandoff?.speakerId;
          node.dataset.npcPublicationId = publicationId;
          node.dataset.deliveryAttemptId = deliveryAttemptId;
          node.dataset.browserGameId = String(capturedGameId);
          node.append(textNode);
          return node;
        }
      });
      try {
        const integration = createProductionNpcStructuredDeliveryIntegration({
          gameSessionId,
          authorityPort,
          deliveryReadPort,
          candidateTransport: Object.freeze({ generateCandidateTransport: responseProvider.generateCandidateTransport.bind(responseProvider) }),
          sink,
          consumer: Object.freeze({ consumerId: "browser-npc-main", sinkType: "browser" }),
          createId: () => globalThis.crypto.randomUUID(),
          nowUtc: () => new Date().toISOString(),
          nowMonotonicMs: () => Math.floor(globalThis.performance.now()),
          scheduleTimer: (callback, delayMs) => globalThis.setTimeout(callback, delayMs),
          cancelTimer: (handle) => globalThis.clearTimeout(handle),
          createAbortController: () => new AbortController(),
          observer: observationLedger.observe
        });
        npcProductionObservationLedger = observationLedger;
        return integration;
      } catch (error) {
        observationLedger.reset();
        throw error;
      }
    },
    interpreterObserver: (entry) => { shadowObservations = [...shadowObservations.slice(-99), entry]; }
  });
  snapshot = game.getPublicSnapshot();
  logCursor = snapshot.playerLog.length;
  playerFacingLog = structuredClone(snapshot.playerLog);
  devLogCursor = 0;
  devLogEntries = [];
  devLogFilterKind = "";
  devLogFilterNpc = "";
  canRunNight = false;
  render(snapshot);
  if (isDevMode) {
    refreshDiagnosticsSafely();
  }
}

async function dispatch(action) {
  const gameIdAtStart = currentGameId;
  setBusy(true);
  try {
    const result = await dispatchPlayerActionWithConsumerMode({ game, action: { ...action, logCursor }, requestedMode: runtimeConfig?.playerStructuredConsumerMode === true ? "structured" : "legacy", consumerId: "browser-main", sinkType: "browser", bookkeeping: playerPublicationDomBookkeeping, writeStructured: writeStructuredPlayerEntry, writeLegacy: writeLegacyPlayerEntry });

    if (!sessionManager.isCurrentGame(gameIdAtStart)) {
      return null;
    }

    render(result.publicSnapshot);
    if (result.result?.structuredNpc?.deliveryStatus === "pending_player_display") {
      pendingBrowserDisplayHandoff = {
        generation: gameIdAtStart,
        action: frozenClone(result),
        playerPublicationId: result.result.conversationCommitResult.playerPublicationId,
        speakerId: action.target,
        playerDisplayed: false
      };
      await continuePendingBrowserDisplay(pendingBrowserDisplayHandoff);
    } else if (result.livePlayerDisplayEntries.length) {
      await consumeLiveActionDisplay({ game, action: result, consumerId: "browser-main", sinkType: "browser", bookkeeping: playerPublicationDomBookkeeping, writeStructured: writeStructuredPlayerEntry, writeLegacy: writeLegacyPlayerEntry });
    }
    if (!sessionManager.isCurrentGame(gameIdAtStart)) return null;
    captureNpcPublicationNodes();
    renderLogs();
    logCursor = result.nextLogCursor;
    if (isDevMode) {
      refreshDiagnosticsSafely();
    }
    return result;
  } catch (error) {
    if (error.name === "AbortError" || !sessionManager.isCurrentGame(gameIdAtStart)) {
      return null;
    }
    throw error;
  } finally {
    if (sessionManager.isCurrentGame(gameIdAtStart)) {
      setBusy(false);
    }
  }
}

async function retryPendingBrowserDisplay() {
  const handoff = pendingBrowserDisplayHandoff;
  if (!handoff || !sessionManager.isCurrentGame(handoff.generation)) return null;
  setBusy(true);
  try { return await continuePendingBrowserDisplay(handoff); }
  finally {
    if (sessionManager.isCurrentGame(handoff.generation)) {
      setBusy(false);
      refreshDiagnosticsSafely();
    }
  }
}

async function continuePendingBrowserDisplay(handoff) {
  if (pendingBrowserDisplayHandoff !== handoff || !sessionManager.isCurrentGame(handoff.generation)) return null;
  if (!handoff.playerDisplayed) {
    await consumeLiveActionDisplay({
      game,
      action: handoff.action,
      consumerId: "browser-main",
      sinkType: "browser",
      bookkeeping: playerPublicationDomBookkeeping,
      writeStructured: writeStructuredPlayerEntry,
      writeLegacy: writeLegacyPlayerEntry
    });
    if (pendingBrowserDisplayHandoff !== handoff || !sessionManager.isCurrentGame(handoff.generation)) return null;
    handoff.playerDisplayed = true;
    logCursor = handoff.action.nextLogCursor;
  }
  const completion = await game.completeNpcStructuredReactionDeliveryAfterPlayerDisplay({
    schemaVersion: 1,
    gameSessionId: structuredGameSessionId,
    playerPublicationId: handoff.playerPublicationId
  });
  if (pendingBrowserDisplayHandoff !== handoff || !sessionManager.isCurrentGame(handoff.generation)) return null;
  if (isTerminalNpcDelivery(completion.deliveryStatus)) pendingBrowserDisplayHandoff = null;
  captureNpcPublicationNodes();
  renderLogs();
  updateControls();
  return handoff.action;
}

async function writeStructuredPlayerEntry(entry, attempt) {
  const node = appendBrowserLogEntry(entry);
  bindBrowserDeliveryNode(node, attempt);
  return stagePlayerFacingEntry(entry, node);
}

async function writeLegacyPlayerEntry(entry, attempt) {
  if (attempt) return appendLegacyPlayerPublication(entry, attempt);
  const node = appendBrowserLogEntry(entry);
  playerFacingLog.push(structuredClone(entry));
  return node;
}

function isTerminalNpcDelivery(status) {
  return ["delivered", "acknowledged_existing", "failed_terminal", "pending_none", "reset"].includes(status);
}

function frozenClone(value) {
  const clone = structuredClone(value);
  const freeze = (entry) => {
    if (!entry || typeof entry !== "object" || Object.isFrozen(entry)) return entry;
    for (const key of Reflect.ownKeys(entry)) {
      const descriptor = Object.getOwnPropertyDescriptor(entry, key);
      if (descriptor && Object.hasOwn(descriptor, "value")) freeze(descriptor.value);
    }
    return Object.freeze(entry);
  };
  return freeze(clone);
}

function render(nextSnapshot) {
  snapshot = nextSnapshot;
  renderStatus();
  renderPlayers();
  renderTargetOptions();
  renderLogs();
  renderVotes();
  updateControls();
}

function refreshDiagnostics() {
  if (!isDevMode) return;

  const diagnostics = game.getDeveloperDiagnostics({ logCursor: devLogCursor });
  devLogCursor = diagnostics.nextLogCursor;
  devLogEntries.push(...diagnostics.developerLogEntries);

  renderDeveloperPanel(diagnostics.snapshot);
}

function refreshDiagnosticsSafely() {
  if (!isDevMode) return;
  try {
    refreshDiagnostics();
  } catch {
    try { renderDeveloperPanelUnavailable(); } catch { /* diagnostic isolation */ }
  }
}

function renderDeveloperPanelUnavailable() {
  const section = document.createElement("div");
  section.className = "dev-section";
  const title = document.createElement("div");
  title.className = "dev-section-title";
  title.textContent = "開発者向け診断";
  const unavailable = document.createElement("div");
  unavailable.className = "empty-state";
  unavailable.textContent = "開発者向け診断を表示できません";
  section.append(title, unavailable);
  elements.developerPanel.replaceChildren(section);
}

function renderDeveloperPanel(devSnapshot) {
  elements.developerPanel.replaceChildren();

  elements.developerPanel.append(
    renderDevSummary(devSnapshot),
    renderNpcInternalStates(devSnapshot),
    renderDevEventLog(),
    renderResponseDiagnostics(),
    renderNpcStructuredObservations()
  );
}

function renderDevSummary(devSnapshot) {
  const section = document.createElement("div");
  section.className = "dev-section";

  const title = document.createElement("div");
  title.className = "dev-section-title";
  title.textContent = "ゲームの概要";

  const grid = document.createElement("div");
  grid.className = "dev-grid";

  const data = {
    day: devSnapshot.day,
    phase: formatPhase(devSnapshot.phase),
    winner: devSnapshot.winner ? publicTeamName(devSnapshot.winner) : "なし",
    alivePlayers: devSnapshot.alivePlayers.map(nameFor).join("、"),
    deadPlayers: devSnapshot.deadPlayers.map(nameFor).join("、") || "なし",
    providerName: runtimeConfig.provider,
    model: runtimeConfig.model || "未指定",
    developerLogCount: devLogEntries.length
  };

  for (const [key, value] of Object.entries(data)) {
    grid.append(createDevCard(key, value));
  }

  const forceButton = document.createElement("button");
  forceButton.type = "button";
  forceButton.textContent = "翌朝、白隠しを強制表示（検証用）";
  forceButton.addEventListener("click", () => { dispatch({ type: "dev_force_silence" }); });
  section.append(title, grid, forceButton);
  return section;
}

function renderNpcInternalStates(devSnapshot) {
  const section = document.createElement("div");
  section.className = "dev-section";

  const title = document.createElement("div");
  title.className = "dev-section-title";
  title.textContent = "登場人物の内部状態";

  const grid = document.createElement("div");
  grid.className = "dev-grid";

  for (const player of devSnapshot.players) {
    const card = document.createElement("div");
    card.className = "dev-card";

    const name = document.createElement("div");
    name.className = "dev-card-title";
    name.textContent = `${player.name} (${player.id})`;

    card.append(name);

    const fields = [
      "role", "team", "alive", "knownInfo", "hiddenInfo",
      "suspicionScores", "publicClaims", "privateMemory",
      "voteHistory", "conversationPolicy"
    ];

    for (const field of fields) {
      card.append(createDevLabel(field));
      const value = player[field];
      if (typeof value === "object") {
        card.append(createDevDetails(value));
      } else {
        card.append(createDevValue(value));
      }
    }

    grid.append(card);
  }

  section.append(title, grid);
  return section;
}

function renderDevEventLog() {
  const section = document.createElement("div");
  section.className = "dev-section";

  const title = document.createElement("div");
  title.className = "dev-section-title";
  title.textContent = "イベント履歴";

  const filters = document.createElement("div");
  filters.className = "dev-log-filters";

  const kindFilter = document.createElement("select");
  const kinds = ["", ...new Set(devLogEntries.map(e => e.kind))].sort();
  kinds.forEach(k => {
    const opt = document.createElement("option");
    opt.value = k;
    opt.textContent = k || "すべての種類";
    kindFilter.append(opt);
  });
  kindFilter.value = devLogFilterKind;
  kindFilter.addEventListener("change", (e) => {
    devLogFilterKind = e.target.value;
    refreshDiagnosticsSafely();
  });

  const kindLabel = document.createElement("label");
  kindLabel.className = "dev-label";
  kindLabel.textContent = "種類で絞り込み";
  kindLabel.setAttribute("for", "devLogKindFilter");
  kindFilter.id = "devLogKindFilter";

  const npcFilter = document.createElement("select");
  npcFilter.id = "devLogNpcFilter";
  const npcs = ["", ...snapshot.players.map(p => p.id)].sort();
  npcs.forEach(n => {
    const opt = document.createElement("option");
    opt.value = n;
    opt.textContent = n ? nameFor(n) : "すべての登場人物";
    npcFilter.append(opt);
  });
  npcFilter.value = devLogFilterNpc;
  npcFilter.addEventListener("change", (e) => {
    devLogFilterNpc = e.target.value;
    refreshDiagnosticsSafely();
  });

  const npcLabel = document.createElement("label");
  npcLabel.className = "dev-label";
  npcLabel.textContent = "登場人物で絞り込み";
  npcLabel.setAttribute("for", "devLogNpcFilter");

  filters.append(kindLabel, kindFilter, npcLabel, npcFilter);

  const tableContainer = document.createElement("div");
  tableContainer.className = "dev-log-table-container";

  const table = document.createElement("table");
  table.className = "dev-log-table";

  const thead = document.createElement("thead");
  const headings = document.createElement("tr");
  for (const label of ["日目", "場面", "種類", "詳細"]) headings.append(textElement("th", label));
  thead.append(headings);
  table.append(thead);

  const tbody = document.createElement("tbody");
  const filtered = devLogEntries.filter(e => {
    if (devLogFilterKind && e.kind !== devLogFilterKind) return false;
    if (devLogFilterNpc && !developerLogReferencesNpc(e, devLogFilterNpc)) return false;
    return true;
  });

  if (filtered.length === 0) {
    const tr = document.createElement("tr");
    const cell = textElement("td", "条件に一致する記録はありません", "empty-state");
    cell.colSpan = 4;
    tr.append(cell);
    tbody.append(tr);
  } else {
    for (const entry of filtered) {
      const tr = document.createElement("tr");

      const day = document.createElement("td");
      day.textContent = entry.day;

      const phase = document.createElement("td");
      phase.textContent = formatPhase(entry.phase);

      const kind = document.createElement("td");
      kind.className = "dev-log-entry-kind";
      kind.textContent = entry.kind;

      const detail = document.createElement("td");
      detail.append(createDevDetails(entry.detail));

      tr.append(day, phase, kind, detail);
      tbody.append(tr);
    }
  }

  table.append(tbody);
  tableContainer.append(table);
  section.append(title, filters, tableContainer);
  return section;
}

function renderResponseDiagnostics() {
  const section = document.createElement("div");
  section.className = "dev-section";

  const title = document.createElement("div");
  title.className = "dev-section-title";
  title.textContent = "応答生成の診断";

  const grid = document.createElement("div");
  grid.className = "dev-grid";

  const responseLogs = devLogEntries.filter(e =>
    e.kind === "npc_response_generated" || e.kind === "npc_response_provider_error"
  ).reverse();

  if (responseLogs.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "応答生成の記録はまだありません";
    section.append(title, empty);
    return section;
  }

  for (const entry of responseLogs) {
    const card = document.createElement("div");
    card.className = "dev-card";

    const name = document.createElement("div");
    name.className = "dev-card-title";
    name.textContent = `${entry.detail.npcName} (${entry.detail.npcId})・${entry.day}日目`;

    card.append(name);

    if (entry.kind === "npc_response_generated") {
      card.append(createDevLabel("playerInput"), createDevValue(entry.detail.playerInput));
      card.append(createDevLabel("response"), createDevValue(entry.detail.response));
      card.append(createDevLabel("evidenceUsed"), createDevDetails(entry.detail.evidenceUsed));
      card.append(createDevLabel("disclosedHiddenInfo"), createDevValue(entry.detail.disclosedHiddenInfo));
      card.append(createDevLabel("promptPreview"), createDevDetails(entry.detail.promptPreview));

      const provider = entry.detail.provider || {};
      card.append(createDevLabel("providerName"), createDevValue(provider.providerName));
      card.append(createDevLabel("model"), createDevValue(provider.model));
      card.append(createDevLabel("usage"), createDevDetails(provider.usage));
      card.append(createDevLabel("notes"), createDevDetails(provider.notes));
      if (provider.diagnostics) {
        card.append(createDevLabel("diagnostics"), createDevDetails(provider.diagnostics));
      }
    } else {
      // Error
      card.append(createDevLabel("STATUS"), createDevValue("エラー", "danger"));
      card.append(createDevLabel("playerInput"), createDevValue(entry.detail.playerInput));
      card.append(createDevLabel("providerName"), createDevValue(entry.detail.providerName));
      card.append(createDevLabel("errorType"), createDevValue(entry.detail.errorType));
      card.append(createDevLabel("message"), createDevValue(entry.detail.message));
      if (entry.detail.diagnostics) {
        card.append(createDevLabel("diagnostics"), createDevDetails(entry.detail.diagnostics));
      }
      card.append(createDevLabel("evidenceUsed"), createDevDetails(entry.detail.evidenceUsed));
      card.append(createDevLabel("promptPreview"), createDevDetails(entry.detail.promptPreview));
    }

    grid.append(card);
  }

  section.append(title, grid);
  return section;
}

function renderNpcStructuredObservations() {
  const section = document.createElement("div");
  section.className = "dev-section";
  const title = document.createElement("div");
  title.className = "dev-section-title";
  title.textContent = "登場人物の構造化応答記録";
  section.append(title);

  if (!npcProductionObservationLedger) {
    const unavailable = document.createElement("div");
    unavailable.className = "empty-state";
    unavailable.textContent = "構造化応答記録を表示できません";
    section.append(unavailable);
    return section;
  }

  try {
    const observationSnapshot = npcProductionObservationLedger.getSnapshot({
      schemaVersion: 1,
      gameSessionId: structuredGameSessionId,
      limit: 100
    });
    const summary = document.createElement("div");
    summary.className = "dev-value";
    summary.textContent = `状態：${observationSnapshot.status}　保存：${observationSnapshot.records.length}/${observationSnapshot.capacity}　受理：${observationSnapshot.acceptedCount}　拒否：${observationSnapshot.rejectedCount}　削除：${observationSnapshot.evictedCount}`;
    section.append(summary);
    if (observationSnapshot.records.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "構造化応答記録はまだありません";
      section.append(empty);
    } else {
      for (const record of observationSnapshot.records) {
        const line = document.createElement("div");
        line.className = "dev-value";
        line.textContent = formatNpcProductionObservationRecord(record);
        section.append(line);
      }
    }
  } catch {
    const unavailable = document.createElement("div");
    unavailable.className = "empty-state";
    unavailable.textContent = "構造化応答記録を表示できません";
    section.append(unavailable);
  }
  return section;
}

function createDevCard(label, value) {
  const card = document.createElement("div");
  card.className = "dev-card";
  card.append(createDevLabel(label), createDevValue(value));
  return card;
}

function createDevLabel(text) {
  const label = document.createElement("div");
  label.className = "dev-label";
  label.textContent = ({
    day: "日目", phase: "場面", winner: "勝者", alivePlayers: "生存者", deadPlayers: "死亡者",
    developerLogCount: "イベント数", role: "役職", team: "陣営", alive: "生存状態",
    knownInfo: "既知の情報", hiddenInfo: "非公開情報", suspicionScores: "疑いの強さ",
    publicClaims: "公開したCO", privateMemory: "個人の記憶", voteHistory: "投票履歴",
    conversationPolicy: "会話方針", playerInput: "プレイヤーの入力", response: "応答",
    evidenceUsed: "参照した根拠", disclosedHiddenInfo: "開示した非公開情報", promptPreview: "指示文の抜粋",
    providerName: "提供元", model: "モデル", usage: "使用量", notes: "備考", diagnostics: "診断",
    STATUS: "状態", errorType: "エラーの種類", message: "メッセージ"
  })[text];
  return label;
}

function createDevValue(value, type = "") {
  const div = document.createElement("div");
  div.className = "dev-value";
  if (type === "danger") div.style.color = "#ef4444";
  div.textContent = typeof value === "string" ? value : JSON.stringify(value);
  return div;
}

function createDevDetails(obj) {
  const details = document.createElement("details");
  details.className = "dev-details";
  const summary = document.createElement("summary");
  summary.textContent = "詳細を表示";
  const pre = document.createElement("pre");
  pre.className = "dev-pre";
  pre.textContent = JSON.stringify(obj, null, 2);
  details.append(summary, pre);
  return details;
}

function developerLogReferencesNpc(entry, npcId) {
  if (!npcId) return true;
  const d = entry.detail || {};

  if (d.npcId === npcId) return true;
  if (d.targetId === npcId) return true;
  if (d.actorId === npcId) return true;
  if (d.seerId === npcId) return true;
  if (d.werewolfId === npcId) return true;
  if (d.executedId === npcId) return true;

  if (Array.isArray(d.mentionedIds) && d.mentionedIds.includes(npcId)) return true;
  if (Array.isArray(d.roles) && d.roles.some(p => p.id === npcId)) return true;
  if (Array.isArray(d.votes) && d.votes.some(v => v.voterId === npcId || v.targetId === npcId)) return true;

  // snapshot.players check if the detail IS the snapshot
  if (Array.isArray(d.players) && d.players.some(p => p.id === npcId)) return true;

  return false;
}

function renderStatus() {
  const winner = snapshot.winner ? `・${publicTeamName(snapshot.winner)}の勝利` : "";
  elements.statusLine.textContent = `${snapshot.day}日目・${formatPhase(snapshot.phase)}${winner}`;
}

function renderPlayers() {
  elements.playerGrid.replaceChildren(
    ...snapshot.players.map((player) => {
      const card = document.createElement("article");
      card.className = `player-card${player.alive ? "" : " dead"}`;

      const nameRow = document.createElement("div");
      nameRow.className = "player-name-row";

      const name = document.createElement("div");
      name.className = "player-name";
      name.textContent = player.name;

      const badge = document.createElement("span");
      badge.className = `badge${player.alive ? "" : " dead"}`;
      badge.textContent = player.alive ? "生存" : "死亡";

      nameRow.append(createAvatar(player.name), name, badge);
      card.append(nameRow, renderClaims(player));
      return card;
    })
  );
}

function textElement(tag, text, className = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function createAvatar(name) {
  const avatar = textElement("span", Array.from(name)[0], "avatar");
  avatar.setAttribute("aria-hidden", "true");
  return avatar;
}

function populateCard(node, speaker, message, kind, day, phase) {
  const meta = document.createElement("div");
  meta.className = "log-meta";
  if (speaker) meta.append(createAvatar(speaker), textElement("strong", speaker, "speaker"));
  meta.append(textElement("span", `${day}日目・${formatPhase(phase)}`));
  node.className = `log-entry ${kind}`;
  node.dataset.speakerName = speaker ?? "";
  node.dataset.cardKind = kind;
  node.dataset.cardPhase = phase;
  const fullText = message.replace(/\bnpc\d+\b/g, nameFor);
  const shownText = node.dataset.twFull === fullText && node.dataset.twShown !== undefined
    ? fullText.slice(0, Number(node.dataset.twShown))
    : fullText;
  node.replaceChildren(meta, textElement("div", shownText, "log-message"));
}

function formatLogCard(node, entry) {
  const message = entry.message;
  if (entry.phase === "player_question" || entry.structured) {
    const match = /^あなた -> ([^:]+): ([\s\S]*)$/.exec(message);
    populateCard(node, match ? `あなた → ${match[1]}` : "あなた", match ? match[2] : message, "question", entry.day, entry.phase);
    return;
  }
  const speaker = snapshot.players.find(({ name }) => message.startsWith(name + ": "));
  if (speaker) {
    const claim = snapshot.publicInfo.some((info, index, all) =>
      info.type === "public_claim" && info.actorId === speaker.id && info.day === entry.day &&
      all[index - 1]?.text === message);
    populateCard(node, speaker.name, message.slice(speaker.name.length + 2), claim ? "notice claim" : "speech", entry.day, entry.phase);
    const responseInfo = snapshot.publicInfo.find((info) =>
      info.type === "npc_response" && info.actorId === speaker.id && info.text === message);
    node.dataset.expression = responseInfo?.expression ?? "";
  } else {
    populateCard(node, null, message.replace("人のNPC", "人の登場人物"), "notice", entry.day, entry.phase);
  }
}

function renderClaims(player) {
  const claims = document.createElement("div");
  claims.className = "claim-list";

  if (!player.publicClaims.length) {
    const empty = document.createElement("span");
    empty.className = "player-meta";
    empty.textContent = "COなし";
    claims.append(empty);
    return claims;
  }

  for (const claim of player.publicClaims) {
    const item = document.createElement("span");
    const results = (claim.results ?? [])
      .map((result) => {
        const target = nameFor(result.targetId);
        if (result.result === "guarded") return `${result.night}日目の夜：${target}を護衛`;
        return `${target}は${result.result === "werewolf" ? "人狼判定" : "人狼ではない判定"}`;
      })
      .join("、");
    item.textContent = `${publicRoleName(claim.role)}CO${results ? "：" + results : ""}`;
    claims.append(item);
  }

  return claims;
}

function renderTargetOptions() {
  const previousTarget = elements.targetSelect.value;
  elements.targetSelect.replaceChildren(
    ...snapshot.players.map((player) => {
      const option = document.createElement("option");
      option.value = player.id;
      option.textContent = `${player.name}（${player.alive ? "生存" : "死亡"}）`;
      return option;
    })
  );

  if (snapshot.players.some((player) => player.id === previousTarget)) {
    elements.targetSelect.value = previousTarget;
  }
}

function renderLogs() {
  const entries = playerFacingLog;
  const npcNodes = [...elements.logList.querySelectorAll("[data-npc-publication-id]")];
  const currentNpcNodes = npcNodes.filter((node) => {
    const stored = npcPublicationDomBookkeeping.get(node.dataset.npcPublicationId);
    const current = node.dataset.browserGameId === String(currentGameId) && stored?.node === node;
    if (!current) node.remove();
    return current;
  });
  if (!entries.length) {
    elements.logList.replaceChildren(...(currentNpcNodes.length ? currentNpcNodes : [createEmptyState("投稿はまだありません")]));
    return;
  }

  const playerNodes = reconcileBrowserPublicationNodes({
    document,
    container: elements.logList,
    entries,
    formatPhase
  });
  const merged = [];
  let publicationBackedPlayerCount = 0;
  appendNpcNodesAfterPlayerCount(merged, 0);
  for (const [index, node] of playerNodes.entries()) {
    formatLogCard(node, entries[index]);
    merged.push(node);
    if (Object.hasOwn(node.dataset, "publicationId")) {
      publicationBackedPlayerCount += 1;
      appendNpcNodesAfterPlayerCount(merged, publicationBackedPlayerCount);
    }
  }
  elements.logList.replaceChildren(...merged);
  elements.logList.scrollTop = elements.logList.scrollHeight;
  const nodesByPublication = new Map([...elements.logList.querySelectorAll("[data-publication-id]")].map((node) => [node.dataset.publicationId, node]));
  for (const stored of playerPublicationDomBookkeeping.values()) {
    const identity = stored.identity, node = identity && nodesByPublication.get(identity.publicationId); if (!node) continue;
    node.dataset.gameSessionId = identity.gameSessionId; node.dataset.consumerId = identity.consumerId; node.dataset.consumerGeneration = String(identity.consumerGeneration); node.dataset.deliveryAttemptId = identity.deliveryAttemptId; node.dataset.sinkType = identity.sinkType; node.dataset.deliveryMode = identity.deliveryMode; node.dataset.receiptId = identity.receiptId; stored.value = node;
  }
  queueTypewriterCards(merged);
}

// Typewriter presentation (2026-12-27, user request): new speech
// cards reveal one character at a time, with a pause before the
// next speaker, so chained reactions feel like a live conversation
// instead of appearing all at once. Presentation only; the log
// model is untouched. Skipped when the page is not visible (which
// also keeps the fake-DOM test harness synchronous).
const typewriterQueue = [];
const typewriterSeenPositions = new Set();
let typewriterRunning = false;

function queueTypewriterCards(nodes) {
  if (typeof document === "undefined" || document.visibilityState !== "visible") return;
  for (const [position, node] of nodes.entries()) {
    // Card nodes are recreated on re-render, so "already typed" is
    // tracked by position in the append-only log, not on the node.
    // Every utterance types out: NPC speech, claim announcements
    // (CO), and the player's own questions. System notices such as
    // vote results and day changes stay instant.
    const isUtterance = ["speech", "claim", "question"].some((kind) => node.className?.includes(kind));
    if (!isUtterance || typewriterSeenPositions.has(position)) continue;
    typewriterSeenPositions.add(position);
    const messageNode = node.querySelector?.(".log-message");
    if (!messageNode) continue;
    node.dataset.twQueued = "1";
    node.dataset.twFull = messageNode.textContent;
    node.dataset.twShown = "0";
    messageNode.textContent = "";
    // Hide the whole card until its turn, so the next speaker in a
    // chain is not spoiled by an empty card appearing early.
    node.style.display = "none";
    typewriterQueue.push(node);
  }
  if (!typewriterRunning && typewriterQueue.length) {
    typewriterRunning = true;
    runTypewriterQueue();
  }
}


// Portrait stage: the current speaker stands on the right with
// their line as a subtitle, synced with the typewriter reveal.
// Silhouette placeholder until expression artwork exists; the
// silhouette tint varies by speaker so speakers are tellable apart.
// Expression variants (2026-12-31): normal, smile, anger, confused,
// surprised, executed, attacked. Artwork lives at
// public/portraits/<castId>/<expression>.svg (or .png); until a file exists
// the silhouette stands in and the expression label shows which
// variant the scene chose.
const EXPRESSION_LABELS = {
  normal: "通常", smile: "笑い", anger: "怒り", confused: "困惑",
  surprised: "驚き", executed: "吊られたとき", attacked: "噛まれたとき"
};

function expressionForCard(node, fullText) {
  const phase = node.dataset.cardPhase ?? "";
  const kind = node.dataset.cardKind ?? "";
  if (phase === "execution") return "executed";
  if (phase === "werewolf_attack" || phase === "night") return "attacked";
  // The AI picks the expression for ordinary speech (2026-12-31);
  // keyword cues below are only the fallback when it did not.
  if (node.dataset.expression) return node.dataset.expression;
  if (kind.includes("claim")) return "smile";
  if (/ヒヒッ|イヒヒ|ヘヘヘ|ふっ…|ははっ|笑/.test(fullText)) return "smile";
  if (/なんで|ふざけ|吊られな|許さ|怒/.test(fullText) || (fullText.match(/！/g) ?? []).length >= 2) return "anger";
  if (/えっ|まさか|なんだと|！？/.test(fullText)) return "surprised";
  if (/わから|迷|どうす|判断.*つか|？$/.test(fullText.trim())) return "confused";
  return "normal";
}

function updatePortraitStage(node, subtitleText, fullText = subtitleText) {
  if (!elements.portraitName || !elements.portraitSubtitle) return;
  const speaker = node.querySelector?.(".speaker")?.textContent ?? "";
  elements.portraitName.textContent = speaker;
  elements.portraitSubtitle.textContent = subtitleText;
  const expression = expressionForCard(node, fullText);
  if (elements.portraitExpression) {
    elements.portraitExpression.textContent = speaker ? EXPRESSION_LABELS[expression] : "";
  }
  const member = CAST_ROSTER.find(({ name }) => name === speaker);
  if (elements.portraitImage && member) {
    const src = `portraits/${member.id}/${expression}.svg`;
    if (elements.portraitImage.dataset.src !== src) {
      elements.portraitImage.dataset.src = src;
      elements.portraitImage.hidden = true;
      elements.portraitImage.onload = () => { elements.portraitImage.hidden = false; };
      elements.portraitImage.onerror = () => { elements.portraitImage.hidden = true; };
      elements.portraitImage.src = src;
    }
  } else if (elements.portraitImage) {
    elements.portraitImage.hidden = true;
    elements.portraitImage.dataset.src = "";
  }
  const silhouette = elements.portraitStage?.querySelector?.(".portrait-silhouette");
  if (silhouette && speaker) {
    let hash = 0;
    for (const char of speaker) hash = (hash * 31 + char.codePointAt(0)) % 360;
    silhouette.style.fill = `hsl(${hash} 35% 45%)`;
  }
}

async function runTypewriterQueue() {
  while (typewriterQueue.length) {
    const node = typewriterQueue.shift();
    node.style.display = "";
    updatePortraitStage(node, "", node.querySelector?.(".log-message")?.textContent ?? "");
    elements.logList.scrollTop = elements.logList.scrollHeight;
    const fullText = node.dataset.twFull ?? "";
    for (let shown = 1; shown <= fullText.length; shown += 1) {
      node.dataset.twShown = String(shown);
      const messageNode = node.querySelector?.(".log-message");
      if (messageNode) messageNode.textContent = fullText.slice(0, shown);
      updatePortraitStage(node, fullText.slice(0, shown), fullText);
      elements.logList.scrollTop = elements.logList.scrollHeight;
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    delete node.dataset.twShown;
    delete node.dataset.twFull;
    if (typewriterQueue.length) {
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
  }
  typewriterRunning = false;
}


function captureNpcPublicationNodes() {
  for (const node of elements.logList.querySelectorAll("[data-npc-publication-id]")) {
    if (node.dataset.browserGameId !== String(currentGameId)) {
      node.remove();
      continue;
    }
    const publicationId = node.dataset.npcPublicationId;
    if (!npcPublicationDomBookkeeping.has(publicationId)) {
      const speaker = nameFor(node.dataset.speakerId);
      const message = node.firstChild.textContent;
      populateCard(node, speaker, message, "speech", snapshot.day, "npc_response");
      npcPublicationDomBookkeeping.set(publicationId, {
        node,
        afterPlayerCount: elements.logList.querySelectorAll("[data-publication-id]").length
      });
    }
  }
}

function appendNpcNodesAfterPlayerCount(output, playerCount) {
  for (const value of npcPublicationDomBookkeeping.values()) {
    if (value.afterPlayerCount === playerCount) output.push(value.node);
  }
}


function appendBrowserLogEntry(entry) {
  const node = appendBrowserPublicationNode({ document, container: elements.logList, entry, formatPhase });
  formatLogCard(node, entry);
  return node;
}

function bindBrowserDeliveryNode(node, attempt) { node.dataset.publicationId = attempt.publicationId; node.dataset.gameSessionId = attempt.gameSessionId; node.dataset.consumerId = attempt.consumerId; node.dataset.consumerGeneration = String(attempt.consumerGeneration); node.dataset.deliveryAttemptId = attempt.deliveryAttemptId; node.dataset.sinkType = attempt.sinkType; node.dataset.deliveryMode = attempt.deliveryMode; if (attempt.modeTransitionId) node.dataset.modeTransitionId = attempt.modeTransitionId; }
function appendLegacyPlayerPublication(entry, attempt) { const node = appendBrowserLogEntry(entry); bindBrowserDeliveryNode(node, attempt); return stagePlayerFacingEntry({ ...structuredClone(entry), publicationId: attempt.publicationId }, node); }
function stagePlayerFacingEntry(entry, node) { const modelEntry = structuredClone(entry); playerFacingLog.push(modelEntry); node.rollbackDeliveryModel = () => { const index = playerFacingLog.indexOf(modelEntry); if (index >= 0) playerFacingLog.splice(index, 1); }; return node; }

function renderVotes() {
  if (!snapshot.voteHistory.length) {
    elements.voteList.replaceChildren(createEmptyState("投票はまだありません"));
    return;
  }

  elements.voteList.replaceChildren(
    ...snapshot.voteHistory.map((round) => {
      const row = document.createElement("div");
      row.className = "vote-round";

      const meta = document.createElement("div");
      meta.className = "vote-meta";
      meta.textContent = `${round.day}日目・処刑：${nameFor(round.executedId)}${round.tie ? "（同票）" : ""}`;

      const votes = document.createElement("div");
      votes.className = "vote-items";
      votes.textContent = round.votes
        .map((vote) => `${vote.voterName} → ${vote.targetName}`)
        .join("、");

      row.append(meta, votes);
      return row;
    })
  );
}

function updateControls() {
  const gameOver = Boolean(snapshot.winner);
  const noAlivePlayers = snapshot.players.every((player) => !player.alive);
  const questionAvailable = !gameOver && !noAlivePlayers;

  elements.targetSelect.disabled = !questionAvailable;
  elements.questionInput.disabled = !questionAvailable;
  elements.askButton.textContent = pendingBrowserDisplayHandoff ? "表示を再試行" : "質問する";
  elements.askButton.disabled = !questionAvailable || (!pendingBrowserDisplayHandoff && !elements.questionInput.value.trim());
  elements.askAllButton.disabled = !questionAvailable || !elements.questionInput.value.trim();
  elements.voteButton.disabled = gameOver || canRunNight;
  elements.nightButton.disabled = gameOver || !canRunNight;
  renderPlayerVoteOptions(gameOver);
}

function renderPlayerVoteOptions(gameOver) {
  const alive = snapshot.players.filter((player) => player.alive);
  const previous = elements.playerVoteSelect.value;
  elements.playerVoteSelect.replaceChildren(
    ...alive.map((player) => {
      const option = document.createElement("option");
      option.value = player.id;
      option.textContent = `${player.name}（生存）`;
      return option;
    })
  );
  if (alive.some((player) => player.id === previous)) {
    elements.playerVoteSelect.value = previous;
  }
  elements.playerVoteSelect.disabled = gameOver || canRunNight || alive.length === 0;
}

function setBusy(isBusy) {
  elements.askButton.textContent = pendingBrowserDisplayHandoff ? "表示を再試行" : "質問する";
  elements.askButton.disabled = isBusy || (!pendingBrowserDisplayHandoff && !elements.questionInput.value.trim());
  elements.askAllButton.disabled = isBusy || !elements.questionInput.value.trim();
  elements.voteButton.disabled = isBusy || Boolean(snapshot?.winner) || canRunNight;
  elements.nightButton.disabled = isBusy || Boolean(snapshot?.winner) || !canRunNight;
}

function createEmptyState(text) {
  const empty = document.createElement("div");
  empty.className = "empty-state";
  empty.textContent = text;
  return empty;
}

function nameFor(playerId) {
  return snapshot.players.find((player) => player.id === playerId)?.name ?? "不明";
}

function formatPhase(phase) {
  return ({
    day_discussion: "昼の議論", player_question: "質問", npc_response: "返答",
    vote: "投票", execution: "処刑", night: "夜", seer_action: "占い",
    knight_action: "護衛", werewolf_attack: "襲撃", win_check: "勝敗判定"
  })[phase] ?? "進行中";
}

elements.questionInput.addEventListener("input", updateControls);
