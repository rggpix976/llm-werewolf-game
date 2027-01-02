import { normalizeAddressForms, selectCast } from "./cast.mjs";
import { chooseTopSuspect, claimResultStrengthFor, claimResultStrengthTable, SWAY_MARGIN } from "./personalityStrategy.mjs";
import { assertionFor, persuasionShiftFor } from "./persuasion.mjs";
import { buildBoardAssessmentDecisionRequest, buildPersuasionDecisionRequest } from "./responseGenerator.mjs";
import { contestedClaimGroups } from "./boardAssessment.mjs";
import { buildNpcDecisionRequest, buildNpcResponseRequest, buildProactiveMediumClaim, buildProactiveSeerClaim, buildRescueClaim, claimOpeningFor, claimResultEndingFor, fabricatedMediumSuffixFor, seerClaimClosingFor } from "./responseGenerator.mjs";
import {
  getProviderName,
  PseudoResponseProvider,
  validateProviderResponse
} from "./responseProvider.mjs";
import { PHASES, ROLES, TEAMS, publicRoleName, publicTeamName, teamForRole } from "./constants.mjs";
import { SeededRandom } from "./seededRandom.mjs";
import { compareNames, containsAny, extractMentionedPlayerIds } from "./textUtils.mjs";
import { createPhase3Binding, validatePhase3Response } from "./interpreterValidation.mjs";
import { canonicalJson, sha256Fingerprint } from "./conversation/ids.mjs";
import { ID_PATTERN, SHA256_PATTERN } from "./conversation/domain.mjs";
import { validateCommittedConversationGraph, validatePlayerLegacyDisplayCompatibilityReferences, validateReactionPlanReferences } from "./conversation/references.mjs";
import { validateConversationCommitResult } from "./conversation/validators.mjs";
import { preparePlayerConversationCommit, resolvePlayerConversationCommitPolicy } from "./playerConversationCommit.mjs";
import { projectMappedPlayerEntries, renderUnacknowledgedPlayerPublications, renderPlayerPublication, resolvePlayerStructuredConsumerPolicy } from "./playerStructuredConsumer.mjs";
import { PlayerPublicationDeliveryController } from "./playerPublicationDelivery.mjs";
import { buildNpcKnownInformationProjection } from "./npcKnownInformationProjection.mjs";
import { createLogicalReactionFoundation, createReactionAttemptFoundation, resolveNpcStructuredReactionPolicy } from "./npcReactionFoundation.mjs";
import { createNpcAuthoritativeConversationRegistries, validateNpcAuthoritativeStateFoundation } from "./npcAuthoritativeStateFoundation.mjs";
import { NPC_REACTION_COMMIT_REJECTION_CODES, commitNpcReactionAuthoritatively } from "./npcReactionAuthoritativeCommit.mjs";
import { validateNpcReactionCoordinatorRoot } from "./npcReactionCoordinator.mjs";
import {
  buildNpcReactionCommitTransactionProjection,
  translateNpcReactionCommitReplacementToAuthorizedDelta,
  validateNpcReactionAuthorizedDelta,
  validateNpcReactionCommitTransactionProjection
} from "./npcReactionAuthorityTranslation.mjs";
import {
  NpcStructuredReactionAuthorityPortInvariantError,
  validateNpcStructuredReactionAuthoritySnapshot
} from "./npcStructuredReactionAuthorityPort.mjs";

const SAMPLE_ROLE_BY_ID = {
  npc1: ROLES.SEER,
  npc2: ROLES.CITIZEN,
  npc3: ROLES.WEREWOLF,
  npc4: ROLES.CITIZEN,
  npc5: ROLES.CITIZEN
};

const SAMPLE_SUSPICION = {
  npc1: { npc2: 0, npc3: 1, npc4: 3, npc5: 1 },
  npc2: { npc1: 0, npc3: 1, npc4: 2, npc5: 0 },
  npc3: { npc1: 1, npc2: 0, npc4: 4, npc5: 2 },
  npc4: { npc1: 0, npc2: 1, npc3: 2, npc5: 0 },
  npc5: { npc1: 0, npc2: 0, npc3: 3, npc4: 2 }
};

const ACCUSATORY_QUESTION_KEYWORDS = [
  "怪しい",
  "疑",
  "人狼",
  "矛盾",
  "おかしい",
  "黒",
  "suspicious",
  "suspect",
  "werewolf",
  "wolf",
  "black"
];

// True when the player is mentioned as the one doing the suspecting:
// 「Xに疑われている」「Xに疑い返しされた」 and variants.
function isSuspectorMention(questionText, player) {
  if (!player) return false;
  const labels = [player.name, player.callName, ...(player.aliases ?? [])]
    .filter((label) => typeof label === "string" && label.length > 0)
    .sort((a, b) => b.length - a.length);
  const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    `(?:${labels.map(escape).join("|")})(?:さん|ちゃん|くん|君)?に(?:疑われ|疑い返し|疑っと|疑って)`
  );
  return pattern.test(questionText);
}

const EXECUTE_COMMAND_DECISION = Object.freeze({ disposition: "execute" });
const NPC_STRUCTURED_LIFECYCLE_SETTLED = "settled";
const NPC_STRUCTURED_LIFECYCLE_OWNER_LOST = "owner_lost";
const NPC_STRUCTURED_LIFECYCLE_SETTLEMENT_FAILED = "settlement_failed";

// D-021: when the triggering claim's newest result is a werewolf result on
// the deciding player himself, the counter / follow-up decision offers two
// claim shapes (accuse the claimant who blacked him, or publish white
// results only) instead of the single default shape. A fabricated claim
// never contains a result about the claimant: a real seer cannot divine
// themselves.
function isSelfBlackedClaim(triggeringClaim, actor) {
  const newest = triggeringClaim?.results?.at(-1);
  return newest?.result === "werewolf" && newest?.targetId === actor?.id;
}

function seerClaimCandidates(decisionPoint, selfBlacked) {
  if (decisionPoint === "follow_up_publication") {
    return selfBlacked
      ? [
          { id: "publish_more_accuse", description: "結果を追加で公開し、自分に黒を出した相手を人狼だと主張する" },
          { id: "publish_more_deny", description: "結果を追加で公開し、自分への判定には触れず白い結果だけを出す" },
          { id: "stay_silent", description: "白を引いたが、自分の白が噛まれるのを防ぐために結果を伏せる" }
        ]
      : [
          { id: "publish_more", description: "最新の夜について偽の占い結果を一件公開する" },
          { id: "stay_silent", description: "白を引いたが、自分の白が噛まれるのを防ぐために結果を伏せる" }
        ];
  }
  return selfBlacked
    ? [
        { id: "counter_claim_accuse", description: "占い師として対抗COし、自分に黒を出した相手を人狼だと主張する結果を公開する" },
        { id: "counter_claim_deny", description: "占い師として対抗COし、自分への判定には触れず白い結果だけを公開する" },
        { id: "stay_silent", description: "何も公開しない" }
      ]
    : [
        { id: "counter_claim", description: "今すぐ占い師として対抗COする" },
        { id: "stay_silent", description: "何も公開しない" }
      ];
}

function claimShapeForChoice(choiceId) {
  if (choiceId?.endsWith("_accuse")) return "accuse";
  if (choiceId?.endsWith("_deny")) return "deny";
  return null;
}

export class WerewolfGame {
  static create(options = {}) {
    const createId = options.createId ?? (() => globalThis.crypto.randomUUID());
    const rng = new SeededRandom(options.seed ?? Date.now());
    const playerTemplates = selectCast({ scenario: options.scenario, castIds: options.castIds, pinnedIds: options.pinnedCastIds, rng: () => rng.next() });
    const roles = assignRoles({ rng, shuffleRoles: options.shuffleRoles ?? true, scenario: options.scenario, playerTemplates });
    const players = playerTemplates.map((template) => {
      const role = roles[template.id];
      return createPlayerState(template, role, options.scenario);
    });

    initializeSuspicion(players, rng, options.scenario);
    const npcRegistries = createNpcAuthoritativeConversationRegistries();

    const state = {
      gameSessionId: engineId("game", createId),
      turnId: engineId("turn", createId),
      turnOrder: 0,
      stateVersion: 0,
      day: 1,
      phase: "day_discussion",
      players,
      alivePlayers: players.map((player) => player.id),
      deadPlayers: [],
      publicInfo: [],
      claimContradictions: {},
      claimResultEffects: [],
      voteHistory: [],
      playerVoteTargetId: null,
      voteResolutionPending: false,
      winner: null,
      playerLog: [],
      developerLog: [],
      conversation: {
        inputRecords: [], acceptedSpeechActs: [], claims: [], events: [], displayPlans: [],
        reactionPlans: npcRegistries.reactionPlans,
        publications: [], playerLegacyDisplayCompatibilityRecords: [], commitResults: [], idempotencyRecords: [],
        npcReactionCommitIdempotencyRecords: npcRegistries.npcReactionCommitIdempotencyRecords,
        nextCreatedOrder: 0, nextPublicationSlotOrder: 0, nextRecordAppendOrder: 0
      },
      rng,
      config: {
        seed: options.seed ?? null,
        scenario: options.scenario ?? "default"
      }
    };

    const game = new WerewolfGame(
      state,
      options.responseProvider ?? new PseudoResponseProvider(),
      { createId, interpreterProvider: options.interpreterProvider, interpreterValidationEnabled: options.interpreterValidationEnabled === true, playerConversationCommitEnabled: options.playerConversationCommitEnabled === true, playerStructuredConsumerEnabled: options.playerStructuredConsumerEnabled === true, npcStructuredReactionEnabled: options.npcStructuredReactionEnabled === true, playerStructuredConsumerObserver: options.playerStructuredConsumerObserver, phase4FaultInjector: options.phase4FaultInjector, npcAuthorityFaultInjector: options.npcAuthorityFaultInjector, interpreterObserver: options.interpreterObserver, now: options.now }
    );
    const village9 = options.scenario === "village9";
    game.addPublicInfo({
      type: "setup",
      text: village9
        ? "公開情報: 9人村。内訳は人狼2、占い師1、霊媒師1、騎士1、狂人1、市民3。役職欠けなし。"
        : "公開情報: 5人村。内訳は人狼1、占い師1、市民3。役職欠けなし。"
    });
    game.addPlayerLog(`なぜかこの村に迷い込んだ${players.length}人。村はずれでは、夜な夜な狼の声を聴いたという噂が立っている。あなたは村長として、この村を率いていかなければならない。1日目の昼、議論が始まった。`);
    game.addDeveloperLog("initial_roles", {
      roles: players.map((player) => ({
        id: player.id,
        name: player.name,
        role: player.role,
        team: player.team
      }))
    });
    game.addDeveloperLog("initial_player_states", game.createDeveloperSnapshot());
    if (game.npcStructuredReactionEnabled) {
      if (typeof options.createNpcStructuredProductionIntegration !== "function") {
        throw typedError("npc_structured_integration_required");
      }
      const authorityPort = Object.freeze({
        readNpcStructuredReactionSnapshot: game.readNpcStructuredReactionSnapshot.bind(game),
        commitPreparedNpcReactionAtomically: game.commitPreparedNpcReactionAtomically.bind(game)
      });
      const deliveryReadPort = Object.freeze({
        listCommittedNpcPublicationGraphs: game.listCommittedNpcPublicationGraphs.bind(game),
        getCanonicalRenderingContext: game.getCanonicalRenderingContext.bind(game)
      });
      const integration = options.createNpcStructuredProductionIntegration(Object.freeze({
        gameSessionId: game.state.gameSessionId,
        authorityPort,
        deliveryReadPort
      }));
      if (!exactNpcStructuredIntegration(integration)) {
        throw typedError("invalid_npc_structured_integration");
      }
      game.npcStructuredProductionIntegration = integration;
    }
    return game;
  }

  constructor(state, responseProvider = new PseudoResponseProvider(), options = {}) {
    validateNpcAuthoritativeStateFoundation(state);
    this.state = state;
    this.responseProvider = responseProvider;
    this.createId = options.createId ?? (() => globalThis.crypto.randomUUID());
    this.interpreterProvider = options.interpreterProvider;
    this.interpreterValidationEnabled = options.interpreterValidationEnabled === true;
    this.playerConversationCommitEnabled = resolvePlayerConversationCommitPolicy({ playerConversationCommitMode: options.playerConversationCommitEnabled === true, interpreterValidationMode: this.interpreterValidationEnabled }).enabled;
    this.playerStructuredConsumerEnabled = resolvePlayerStructuredConsumerPolicy({ playerStructuredConsumerMode: options.playerStructuredConsumerEnabled === true, playerConversationCommitMode: this.playerConversationCommitEnabled }).enabled;
    this.npcStructuredReactionEnabled = resolveNpcStructuredReactionPolicy({ npcStructuredReactionMode: options.npcStructuredReactionEnabled === true, playerConversationCommitMode: this.playerConversationCommitEnabled }).enabled;
    this.playerStructuredConsumerObserver = options.playerStructuredConsumerObserver ?? (() => {});
    this.playerPublicationDeliveryController = new PlayerPublicationDeliveryController({ gameSessionId: state.gameSessionId, createId: this.createId, observer: this.playerStructuredConsumerObserver, enabled: this.playerStructuredConsumerEnabled, initialWatermark: 0, isQuiescent: () => !this._commandInProgress && !this.activeNpcReaction && ![...this.pendingInterpreterRequests.values()].some((pending) => pending.status === "pending"), listPublications: () => this.state.conversation.publications.filter((record) => record.recordType === "player_utterance_published").sort((a, b) => a.publicationSlotOrder - b.publicationSlotOrder), resolvePublication: (publicationId, deliveryMode) => deliveryMode === "structured" ? this._displayPlayerPublication(this._renderPlayerPublication(publicationId)) : this._legacyPlayerPublication(publicationId), resolvePreCutoverIdentity: (publicationId) => { const mapping = this.getPlayerLegacyDisplayCompatibilityRecord({ publicationId }); return { compatibilityMappingId: mapping.compatibilityMappingId, legacyEntryId: mapping.legacyEntryId, legacyLogAppendOrder: mapping.legacyLogAppendOrder, legacyEntryFingerprint: mapping.legacyEntryFingerprint }; } });
    this.phase4FaultInjector = options.phase4FaultInjector ?? (() => {});
    this.npcAuthorityFaultInjector = options.npcAuthorityFaultInjector ?? (() => {});
    this.interpreterObserver = options.interpreterObserver ?? (() => {});
    this.now = options.now ?? (() => globalThis.performance?.now?.() ?? Date.now());
    this.pendingInterpreterRequests = new Map();
    this.interpreterTerminalAudit = new Map();
    this.activeNpcReaction = null;
    this._commandInProgress = false;
    this.npcAuthorityCommitInProgress = false;
    this.npcAuthorityCommitOwner = null;
    this.npcStructuredProductionIntegration = null;
    this._npcStructuredDeliveryHandoff = null;
    this._npcStructuredDeliveryGeneration = 0;
    this._destroyed = false;
  }

  getPlayer(idOrName) {
    const normalized = String(idOrName).toLowerCase();
    return this.state.players.find((player) => {
      const labels = [player.id, player.name, ...(player.aliases ?? [])].map((label) => String(label).toLowerCase());
      return labels.includes(normalized);
    });
  }

  getAlivePlayers() {
    return this.state.alivePlayers.map((id) => this.getPlayer(id));
  }

  getDeadPlayers() {
    return this.state.deadPlayers.map((id) => this.getPlayer(id));
  }

  buildNpcKnownInformationProjection(actorId, triggerId) {
    return buildNpcKnownInformationProjection(actorId, triggerId, this.state);
  }

  createNpcReactionFoundation(actorId, triggerId) {
    const projection = this.buildNpcKnownInformationProjection(actorId, triggerId);
    const trigger = projection.public.triggeringInput;
    const logicalReaction = createLogicalReactionFoundation({
      gameSessionId: this.state.gameSessionId,
      triggerRequestId: trigger.requestId,
      inputRecordId: trigger.inputRecordId,
      turnId: trigger.turnId,
      turnOrder: this.state.turnOrder,
      phase: projection.public.phase,
      actorId,
      baseStateVersion: trigger.capturedStateVersion + 1,
      createId: this.createId
    });
    return deepFreeze({ logicalReaction, projection });
  }

  createNpcReactionAttemptFoundation(logicalReaction) {
    return createReactionAttemptFoundation(logicalReaction, this.createId);
  }

  setPhase(phase) {
    if (!PHASES.includes(phase)) {
      throw new Error(`Unknown phase: ${phase}`);
    }
    this.state.phase = phase;
    this.addDeveloperLog("phase_change", { day: this.state.day, phase });
  }

  addPlayerLog(message) {
    this.state.playerLog.push({
      day: this.state.day,
      phase: this.state.phase,
      message
    });
  }

  addDeveloperLog(kind, detail) {
    this.state.developerLog.push({
      day: this.state.day,
      phase: this.state.phase,
      kind,
      detail
    });
  }

  addPublicInfo(info) {
    this.state.publicInfo.push({
      day: this.state.day,
      phase: this.state.phase,
      ...info
    });
  }

  async dispatchPlayerAction(action = {}) {
    const logCursor = Number.isInteger(action.logCursor) ? action.logCursor : this.state.playerLog.length;
    if (action.type === "get_state") return this._actionResult(action.type, null, logCursor);
    if (action.type === "ask_npc" && action.replayRequestId) return this._replayPlayerConversation(action, logCursor);
    if (["pending_player_display", "pending_delivery_retry", "in_progress"].includes(this._npcStructuredDeliveryHandoff?.state)) {
      throw typedError("input_in_progress");
    }
    if (this.playerPublicationDeliveryController.modeState().transitionStatus === "draining_pre_cutover") throw typedError("consumer_mode_transition_pending");
    const decision = validateCommandDecision(this._validateCommand(action));
    if (decision.disposition === "return") return this._actionResult(action.type, decision.result, logCursor);
    if (this._commandInProgress) throw typedError("input_in_progress");
    const closedStructuredSelection = action.type === "ask_npc" && this.npcStructuredReactionEnabled;
    if (!Number.isSafeInteger(this.state.stateVersion) || this.state.stateVersion < 0 || this.state.stateVersion === Number.MAX_SAFE_INTEGER) throw typedError("state_version_exhausted");
    if (closedStructuredSelection && this.state.stateVersion > Number.MAX_SAFE_INTEGER - 2) throw typedError("state_version_exhausted");
    if (!Number.isSafeInteger(this.state.turnOrder) || this.state.turnOrder < 0 || this.state.turnOrder === Number.MAX_SAFE_INTEGER) throw typedError("turn_order_exhausted");
    this._commandInProgress = true;
    const preconditionVersion = this.state.stateVersion;
    const continuation = this._clarificationContinuation(action); if (!continuation) { this.state.turnOrder += 1; this.state.turnId = engineId("turn", this.createId); }
    try {
      let interpreted = null;
      if (action.type === "ask_npc" && this.interpreterValidationEnabled) {
        try { interpreted = await this._observeInterpreter(action); }
        catch (error) {
          if (!closedStructuredSelection) throw error;
          interpreted = null;
        }
      }
      if (this._destroyed) throw abortError();
      if (closedStructuredSelection && interpreted?.outcome?.category !== "validated") {
        return this._actionResult(action.type, closedNpcStructuredInterpreterResult(interpreted?.outcome), logCursor);
      }
      if (action.type === "ask_npc" && this.playerConversationCommitEnabled && interpreted?.outcome?.category === "validated") {
        const result = await this._commitStructuredPlayerQuestion(action, interpreted, preconditionVersion);
        return this._actionResult(action.type, result, logCursor);
      }
      const working = this._workingCopy(), result = await working._executeCompatibilityAction(action);
      if (this._destroyed || this.state.stateVersion !== preconditionVersion || this.state.turnId !== working.state.turnId || this.state.gameSessionId !== working.state.gameSessionId) throw typedError("stale_state_version");
      working.state.stateVersion = preconditionVersion + 1; validateNpcAuthoritativeStateFoundation(working.state); commitState(this.state, working.state);
      return this._actionResult(action.type, result, logCursor);
    } finally { this._commandInProgress = false; }
  }

  async _executeCompatibilityAction(action) {
    if (action.type === "ask_npc") return await this.handlePlayerQuestion(action.targetId ?? action.target ?? action.npcId, action.input ?? action.question);
    if (action.type === "ask_all") return await this.handleBroadcastQuestion(action.input ?? action.question);
    if (action.type === "cast_player_vote") return this.castPlayerVote(action.targetId ?? action.target);
    if (action.type === "advance_vote") return this.runVote(action.playerTargetId ?? action.playerTarget ?? action.targetId);
    if (action.type === "run_night") return this.runNight();
    if (action.type === "dev_force_silence") return this.devForceSilenceLine();
    throw new Error(`Unknown player action type: ${action.type}`);
  }

  _actionResult(actionType, result, logCursor) {
    const playerLogEntries = this.state.playerLog.slice(logCursor); let structuredPlayerEntries = [], playerFacingEntries = structuredClone(playerLogEntries), deliveryPublicationIds = [], livePlayerDisplayEntries = [];
    const historyEntries = this._renderPlayerPublicationIds(this.playerPublicationDeliveryController.historyPublicationIds()); playerFacingEntries = projectMappedPlayerEntries({ legacyEntries: playerLogEntries, legacyLogStartOrder: logCursor, structuredEntries: historyEntries });
    if (actionType !== "get_state" && result?.replayed !== true) { const candidates = this.playerPublicationDeliveryController.discoverCandidates(); deliveryPublicationIds = candidates.map((candidate) => candidate.publicationId); structuredPlayerEntries = this._renderPlayerPublicationIds(candidates.filter((candidate) => candidate.deliveryMode === "structured" && !candidate.acknowledgementOnly).map((candidate) => candidate.publicationId)).map((entry) => this._displayPlayerPublication(entry)); livePlayerDisplayEntries = this._livePlayerDisplayEntries(playerLogEntries, logCursor, candidates); }
    return { ok: true, actionType, result, publicSnapshot: this.getPublicSnapshot(), playerLogEntries, structuredPlayerEntries, deliveryPublicationIds, livePlayerDisplayEntries, playerFacingEntries, nextLogCursor: this.state.playerLog.length };
  }

  _publicParticipantsById() { return Object.fromEntries([["player", { participantId: "player", displayName: "Player" }], ...this.state.players.map((player) => [player.id, { participantId: player.id, displayName: player.name }])]); }
  _renderPlayerPublication(publicationId) { return renderPlayerPublication({ gameSessionId: this.state.gameSessionId, conversation: this.state.conversation, legacyPlayerLog: this.state.playerLog, publicationId, publicParticipantsById: this._publicParticipantsById(), resolveCompatibilityMapping: (id) => this.getPlayerLegacyDisplayCompatibilityRecord({ publicationId: id }) }); }
  _renderPlayerPublicationIds(publicationIds) { return renderUnacknowledgedPlayerPublications({ gameSessionId: this.state.gameSessionId, conversation: this.state.conversation, legacyPlayerLog: this.state.playerLog, publicationIds, publicParticipantsById: this._publicParticipantsById(), resolveCompatibilityMapping: (id) => this.getPlayerLegacyDisplayCompatibilityRecord({ publicationId: id }) }); }
  _displayPlayerPublication(entry) { const legacy = this.state.playerLog[entry.legacyLogAppendOrder]; return Object.freeze({ day: legacy.day, phase: legacy.phase, message: entry.renderedText, actorId: entry.actorId, publicationId: entry.publicationId, structured: true }); }
  _legacyPlayerPublication(publicationId) { const mapping = this.getPlayerLegacyDisplayCompatibilityRecord({ publicationId }), entry = this.state.playerLog[mapping.legacyLogAppendOrder]; return Object.freeze(structuredClone(entry)); }
  _livePlayerDisplayEntries(entries, startOrder, candidates) { const mappings = new Map(this.state.conversation.playerLegacyDisplayCompatibilityRecords.map((mapping) => [mapping.legacyLogAppendOrder, mapping.publicationId])), mappingByPublication = new Map(this.state.conversation.playerLegacyDisplayCompatibilityRecords.map((mapping) => [mapping.publicationId, mapping])), ordered = candidates.map((candidate) => ({ order: mappingByPublication.get(candidate.publicationId).legacyLogAppendOrder, envelope: Object.freeze({ kind: "player_publication_delivery", ...candidate }) }));
    for (let index = 0; index < entries.length; index += 1) { const order = startOrder + index; if (!mappings.has(order)) ordered.push({ order, envelope: Object.freeze({ kind: "legacy_display", entry: structuredClone(entries[index]) }) }); }
    return ordered.sort((left, right) => left.order - right.order).map(({ envelope }) => envelope); }
  getPlayerPublicationDeliveryCandidates() { return this.playerPublicationDeliveryController.discover(); }
  getPlayerPublicationConsumerModeState() { return this.playerPublicationDeliveryController.modeState(); }
  requestPlayerPublicationConsumerMode({ gameSessionId = this.state.gameSessionId, consumerId, sinkType, requestedMode }) { return this.playerPublicationDeliveryController.requestMode({ gameSessionId, consumerId, sinkType, requestedMode, nextPublicationSlotOrder: this.state.conversation.nextPublicationSlotOrder }); }
  getPendingPreCutoverPlayerPublications(value) { return this.playerPublicationDeliveryController.pendingPreCutover(value); }
  completePlayerPublicationConsumerModeTransition(value) { return this.playerPublicationDeliveryController.completeTransition(value); }
  cancelPlayerPublicationConsumerModeTransition(value) { return this.playerPublicationDeliveryController.cancelTransition(value); }
  recordPreCutoverPlayerPublicationEvidence(receipt) { return this.playerPublicationDeliveryController.recordPreCutoverEvidence(receipt); }
  preparePlayerPublicationDelivery(value) { return this.playerPublicationDeliveryController.prepare(value); }
  beginPlayerPublicationSink(value) { return this.playerPublicationDeliveryController.begin(value); }
  completePlayerPublicationSink(capability) { return this.playerPublicationDeliveryController.complete(capability); }
  failPlayerPublicationSink(capability) { return this.playerPublicationDeliveryController.fail(capability); }
  acknowledgePlayerPublication(receipt) { return this.playerPublicationDeliveryController.acknowledge(receipt); }
  getPlayerPublicationSinkReceipt(value) { return this.playerPublicationDeliveryController.receiptFor(value); }

  _replayPlayerConversation(action, logCursor) {
    if (typeof action.replayRequestId !== "string" || !ID_PATTERN.test(action.replayRequestId) || typeof action.replayRequestFingerprint !== "string" || !SHA256_PATTERN.test(action.replayRequestFingerprint)) throw typedError("invalid_replay_identity");
    const record = this.state.conversation?.idempotencyRecords.find((entry) => entry.requestId === action.replayRequestId);
    if (!record) throw typedError("replay_not_found");
    if (action.replayRequestFingerprint !== record.requestFingerprint) throw typedError("idempotency_conflict");
    this._assertReplayCompatibilityMapping(record.result.playerPublicationId);
    return this._actionResult(action.type, { responded: false, replayed: true, conversationCommitResult: structuredClone(record.result) }, logCursor);
  }

  async _commitStructuredPlayerQuestion(action, interpreted, preconditionVersion) {
    const target = this.getPlayer(action.targetId ?? action.target ?? action.npcId);
    const playerCommitRegistryFingerprint = sha256Fingerprint({ claims: this.state.conversation.claims, mappings: this.state.conversation.playerLegacyDisplayCompatibilityRecords, nextCreatedOrder: this.state.conversation.nextCreatedOrder, playerLogLength: this.state.playerLog.length });
    const prepared = preparePlayerConversationCommit({ state: this.state, binding: interpreted.binding, alternative: interpreted.outcome.selectedAlternative, targetNpcId: target.id, createId: this.createId, fault: this.phase4FaultInjector });
    if (prepared.replay) return { responded: false, replayed: true, conversationCommitResult: prepared.result };
    const working = this._workingCopy(), delta = prepared.delta;
    this._assertPlayerCommitCas(interpreted, delta, target.id, preconditionVersion, playerCommitRegistryFingerprint);
    for (const [key, values] of Object.entries(delta.objects)) working.state.conversation[key].push(...structuredClone(values));
    this.phase4FaultInjector("mapping_registry_staged"); working.state.conversation.idempotencyRecords.push(structuredClone(delta.idempotencyRecord)); this.phase4FaultInjector("commit_result_insertion"); Object.assign(working.state.conversation, delta.counters);
    working.state.playerLog.push(structuredClone(delta.legacyDelta.playerLogEntry)); this.phase4FaultInjector("legacy_log_staged"); working.state.publicInfo.push(structuredClone(delta.legacyDelta.publicInfoEntry));
    validateCommittedConversationGraph(this._conversationGraph(working.state)); this.phase4FaultInjector("mapping_graph_validation");
    working.setPhase("player_question"); working.applyQuestionPressure(String(action.input ?? action.question).trim(), target.id);
    await working.applyPlayerPersuasion(String(action.input ?? action.question).trim(), [working.getPlayer(target.id)]);
    await working.resolveBoardAssessments([working.getPlayer(target.id)]);
    this._assertPlayerCommitCas(interpreted, delta, target.id, preconditionVersion, playerCommitRegistryFingerprint);
    this.phase4FaultInjector("final_state_replacement"); working.state.stateVersion = preconditionVersion + 1; validateNpcAuthoritativeStateFoundation(working.state); commitState(this.state, working.state);
    if (this.npcStructuredReactionEnabled) {
      const lifecycleOwner = captureNpcStructuredLifecycleOwner(this.state, {
        triggerRequestId: delta.requestId,
        originatingInputRecordId: delta.inputRecordId,
        targetNpcId: target.id
      });
      let structuredNpc;
      try {
        structuredNpc = await this.npcStructuredProductionIntegration.executeNpcReaction(Object.freeze({
          schemaVersion: 1,
          gameSessionId: this.state.gameSessionId,
          triggerRequestId: delta.requestId,
          originatingInputRecordId: delta.inputRecordId
        }));
      } catch (error) {
        consumeNpcStructuredLifecycleSettlementOutcome(
          this._settleNpcStructuredLifecycleFailure(lifecycleOwner)
        );
        throw error;
      }
      if (!["committed", "committed_cleanup_pending"].includes(structuredNpc?.routeStatus)) {
        consumeNpcStructuredLifecycleSettlementOutcome(
          this._settleNpcStructuredLifecycleFailure(lifecycleOwner)
        );
      }
      if (["committed", "committed_cleanup_pending"].includes(structuredNpc.routeStatus)
          && structuredNpc.deliveryStatus === "pending_player_display") {
        if (["pending_player_display", "pending_delivery_retry", "in_progress"].includes(this._npcStructuredDeliveryHandoff?.state)) {
          throw typedError("input_in_progress");
        }
        this._npcStructuredDeliveryHandoff = {
          schemaVersion: 1,
          generation: this._npcStructuredDeliveryGeneration,
          gameSessionId: this.state.gameSessionId,
          playerPublicationId: prepared.result.playerPublicationId,
          triggerRequestId: delta.requestId,
          originatingInputRecordId: delta.inputRecordId,
          routeStatus: structuredNpc.routeStatus,
          state: "pending_player_display",
          finalResult: structuredNpc
        };
      }
      return {
        responded: structuredNpc.routeStatus === "committed" || structuredNpc.routeStatus === "committed_cleanup_pending",
        structuredNpc,
        conversationCommitResult: structuredClone(prepared.result)
      };
    }
    const reactionBinding = Object.freeze({ gameSessionId: this.state.gameSessionId, turnId: this.state.turnId, turnOrder: this.state.turnOrder, preconditionPhase: this.state.phase, preconditionStateVersion: this.state.stateVersion, targetNpcId: target.id, requestId: delta.requestId, correlationId: delta.correlationId, inputRecordId: delta.inputRecordId, requestFingerprint: delta.requestFingerprint });
    const controller = new AbortController(), active = { binding: reactionBinding, controller }; this.activeNpcReaction = active;
    try {
      const npcWorking = this._workingCopy(), reaction = await npcWorking.handlePlayerQuestion(target.id, action.input ?? action.question, { skipPlayerSide: true, signal: controller.signal });
      this._assertNpcReactionCas(active, npcWorking);
      if (reaction?.reason === "response_provider_error") return { ...reaction, conversationCommitResult: structuredClone(prepared.result) };
      this.phase4FaultInjector("npc_final_state_replacement"); npcWorking.state.stateVersion = preconditionVersion + 2; validateNpcAuthoritativeStateFoundation(npcWorking.state); commitState(this.state, npcWorking.state);
      return { ...reaction, conversationCommitResult: structuredClone(prepared.result) };
    } finally { if (this.activeNpcReaction === active) this.activeNpcReaction = null; }
  }

  _settleNpcStructuredLifecycleFailure(owner) {
    if (!npcStructuredLifecycleOwnerMatches(this.state, owner, this._destroyed)) {
      return NPC_STRUCTURED_LIFECYCLE_OWNER_LOST;
    }
    let finalReplacementStarted = false;
    try {
      this.npcAuthorityFaultInjector("lifecycle_settlement_before_working_copy");
      const working = this._workingCopy();
      working.state.phase = "day_discussion";
      working.state.stateVersion = owner.stateVersion + 1;
      assertNpcStructuredLifecycleSettlementDelta(this.state, working.state);
      validateNpcAuthoritativeStateFoundation(working.state);
      validateCommittedConversationGraph(working._conversationGraph());
      this.npcAuthorityFaultInjector("lifecycle_settlement_before_final_replacement");
      if (!npcStructuredLifecycleOwnerMatches(this.state, owner, this._destroyed)) {
        return NPC_STRUCTURED_LIFECYCLE_OWNER_LOST;
      }
      finalReplacementStarted = true;
      commitState(this.state, working.state);
      return NPC_STRUCTURED_LIFECYCLE_SETTLED;
    } catch {
      if (npcStructuredLifecycleSettlementPostconditionMatches(this.state, owner)) {
        return NPC_STRUCTURED_LIFECYCLE_SETTLED;
      }
      if (!finalReplacementStarted
          && !npcStructuredLifecycleOwnerMatches(this.state, owner, this._destroyed)) {
        return NPC_STRUCTURED_LIFECYCLE_OWNER_LOST;
      }
      return NPC_STRUCTURED_LIFECYCLE_SETTLEMENT_FAILED;
    }
  }

  async completeNpcStructuredReactionDeliveryAfterPlayerDisplay(input) {
    validateNpcStructuredDeliveryHandoffInput(input);
    if (this._destroyed || input.gameSessionId !== this.state.gameSessionId) throw typedError("stale_session");
    const handoff = this._npcStructuredDeliveryHandoff;
    if (!handoff || handoff.generation !== this._npcStructuredDeliveryGeneration
        || handoff.gameSessionId !== this.state.gameSessionId) throw typedError("publication_not_found");
    if (input.playerPublicationId !== handoff.playerPublicationId) throw typedError("publication_not_found");
    if (handoff.state === "settled") return handoff.finalResult;
    if (handoff.state === "abandoned") throw typedError("stale_session");
    if (handoff.state === "in_progress") throw typedError("input_in_progress");
    const previousState = handoff.state;
    const playerDeliveryState = this.playerPublicationDeliveryController.stateFor(handoff.playerPublicationId);
    if (!["acknowledged", "evidence_recorded"].includes(playerDeliveryState)) return handoff.finalResult;

    handoff.state = "in_progress";
    try {
      const result = await this.npcStructuredProductionIntegration.pumpNpcPublicationAfterPlayerDisplay(Object.freeze({
        schemaVersion: 1,
        gameSessionId: this.state.gameSessionId
      }));
      if (this._destroyed || this._npcStructuredDeliveryHandoff !== handoff
          || handoff.generation !== this._npcStructuredDeliveryGeneration || handoff.state === "abandoned") {
        return result;
      }
      handoff.finalResult = result;
      if (["retry_required", "delivery_failed"].includes(result?.deliveryStatus)) {
        handoff.state = "pending_delivery_retry";
      } else if (result?.routeStatus === "reset"
          || ["delivered", "acknowledged_existing", "failed_terminal", "pending_none", "reset"].includes(result?.deliveryStatus)) {
        handoff.state = "settled";
      } else {
        handoff.state = previousState;
        throw typedError("invalid_npc_structured_integration");
      }
      return result;
    } catch (error) {
      if (!this._destroyed && this._npcStructuredDeliveryHandoff === handoff
          && handoff.generation === this._npcStructuredDeliveryGeneration && handoff.state === "in_progress") {
        handoff.state = previousState;
      }
      throw error;
    }
  }

  _assertPlayerCommitCas(interpreted, delta, targetNpcId, version, playerCommitRegistryFingerprint) {
    const binding = interpreted.binding, terminal = this.interpreterTerminalAudit.get(binding.requestId), target = this.getPlayer(targetNpcId);
    const identityMatches = binding.requestId === delta.requestId && binding.correlationId === delta.correlationId && binding.inputRecordId === delta.inputRecordId && binding.actorId === "player" && binding.requestFingerprint === delta.requestFingerprint && binding.targetNpcId === targetNpcId && binding.request.requestId === binding.requestId && binding.request.correlationId === binding.correlationId && binding.request.inputRecordId === binding.inputRecordId && sha256Fingerprint(binding.request) === binding.requestFingerprint;
    const terminalMatches = terminal?.status === "completed" && terminal.responseFingerprint === interpreted.responseFingerprint && terminal.outcome?.category === "validated";
    const mapping = delta.objects.playerLegacyDisplayCompatibilityRecords[0];
    const liveRegistryFingerprint = sha256Fingerprint({ claims: this.state.conversation.claims, mappings: this.state.conversation.playerLegacyDisplayCompatibilityRecords, nextCreatedOrder: this.state.conversation.nextCreatedOrder, playerLogLength: this.state.playerLog.length });
    const liveMatches = !this._destroyed && this.state.stateVersion === version && this.state.turnId === delta.turnId && this.state.turnOrder === binding.turnOrder && this.state.phase === delta.preconditionPhase && this.state.gameSessionId === delta.gameSessionId && target?.id === targetNpcId && liveRegistryFingerprint === playerCommitRegistryFingerprint && mapping?.legacyLogAppendOrder === this.state.playerLog.length;
    if (!identityMatches || !terminalMatches || !liveMatches) throw typedError("stale_commit_precondition");
  }

  _conversationGraph(state = this.state) { return { ...state.conversation, gameSessionId: state.gameSessionId, legacyPlayerLog: state.playerLog }; }

  listCommittedNpcPublicationGraphs({ gameSessionId } = {}) {
    if (this._destroyed || gameSessionId !== this.state.gameSessionId) throw typedError("stale_session");
    validateNpcAuthoritativeStateFoundation(this.state);
    validateCommittedConversationGraph(this._conversationGraph());
    const conversation = this.state.conversation;
    const graphs = conversation.npcReactionCommitIdempotencyRecords.map((idempotencyRecord) => {
      const reactionPlan = exactOne(conversation.reactionPlans, "reactionPlanId", idempotencyRecord.reactionPlanId);
      const commitResult = exactOne(conversation.commitResults.filter((value) => value.commitType === "npc_reaction"), "requestId", idempotencyRecord.commitResultRequestId);
      const publication = exactOne(conversation.publications, "publicationId", idempotencyRecord.npcPublicationId);
      const claims = commitResult.createdClaimIds.map((id) => exactOne(conversation.claims, "claimId", id));
      const events = commitResult.createdEventIds.map((id) => exactOne(conversation.events, "eventId", id));
      const graph = {
        schemaVersion: 1,
        contextType: "committed_graph",
        reactionPlan,
        idempotencyRecord,
        commitResult,
        publication,
        claims,
        events,
        segments: reactionPlan.canonicalSegments
      };
      validateReactionPlanReferences(reactionPlan, graph);
      return structuredClone(graph);
    }).sort((left, right) => left.publication.publicationSlotOrder - right.publication.publicationSlotOrder);
    return deepFreeze(graphs);
  }

  getCanonicalRenderingContext({ gameSessionId, publicationId } = {}) {
    if (this._destroyed || gameSessionId !== this.state.gameSessionId
        || typeof publicationId !== "string" || !ID_PATTERN.test(publicationId)) throw typedError("stale_session");
    const publication = exactOne(this.state.conversation.publications, "publicationId", publicationId);
    if (publication.recordType !== "npc_canonical_published") throw typedError("invalid_npc_publication");
    return deepFreeze({ locale: publication.locale, publicParticipantsById: this._publicParticipantsById() });
  }

  _assertReplayCompatibilityMapping(publicationId) {
    const matches = this.state.conversation.playerLegacyDisplayCompatibilityRecords.filter((record) => record.publicationId === publicationId);
    if (matches.length === 0) throw typedError("replay_mapping_missing");
    if (matches.length !== 1) throw typedError("replay_mapping_conflict");
    try { validatePlayerLegacyDisplayCompatibilityReferences(this.state.conversation.playerLegacyDisplayCompatibilityRecords, this._conversationGraph()); }
    catch { throw typedError("replay_mapping_conflict"); }
  }

  getPlayerLegacyDisplayCompatibilityRecord({ publicationId, compatibilityMappingId, gameSessionId = this.state.gameSessionId } = {}) {
    if (gameSessionId !== this.state.gameSessionId) throw typedError("stale_session");
    if ((publicationId === undefined) === (compatibilityMappingId === undefined)) throw typedError("invalid_mapping_lookup");
    const key = publicationId ?? compatibilityMappingId; if (typeof key !== "string" || !ID_PATTERN.test(key)) throw typedError("invalid_mapping_lookup");
    validatePlayerLegacyDisplayCompatibilityReferences(this.state.conversation.playerLegacyDisplayCompatibilityRecords, this._conversationGraph());
    const matches = this.state.conversation.playerLegacyDisplayCompatibilityRecords.filter((record) => publicationId ? record.publicationId === publicationId : record.compatibilityMappingId === compatibilityMappingId);
    if (matches.length === 0) throw typedError("mapping_not_found"); if (matches.length !== 1) throw typedError("mapping_conflict");
    return deepFreeze(structuredClone(matches[0]));
  }

  _assertNpcReactionCas(active, npcWorking) {
    const binding = active.binding, target = this.getPlayer(binding.targetNpcId), record = this.state.conversation.idempotencyRecords.find((entry) => entry.requestId === binding.requestId);
    const identityMatches = this.activeNpcReaction === active && !active.controller.signal.aborted && record?.requestFingerprint === binding.requestFingerprint && record.result.correlationId === binding.correlationId && record.result.inputRecordId === binding.inputRecordId;
    const liveMatches = !this._destroyed && this.state.gameSessionId === binding.gameSessionId && this.state.turnId === binding.turnId && this.state.turnOrder === binding.turnOrder && this.state.phase === binding.preconditionPhase && this.state.stateVersion === binding.preconditionStateVersion && target?.id === binding.targetNpcId && npcWorking.state.gameSessionId === binding.gameSessionId && npcWorking.state.turnId === binding.turnId;
    if (!identityMatches || !liveMatches) throw typedError("stale_reaction");
  }

  _validateCommand(action) {
    if (!["ask_npc", "ask_all", "cast_player_vote", "advance_vote", "run_night", "get_state", "dev_force_silence"].includes(action.type)) throw new Error(`Unknown player action type: ${action.type}`);
    if (this.state.winner) {
      if (action.type === "ask_npc") return returnCommandDecision({ responded: false, reason: "game_already_finished" });
      if (action.type === "ask_all") return returnCommandDecision({ responded: false, reason: "game_already_finished" });
      if (action.type === "cast_player_vote") return returnCommandDecision({ cast: false, reason: "game_already_finished" });
      if (action.type === "advance_vote") return returnCommandDecision(null);
      if (action.type === "run_night") return returnCommandDecision({ skipped: true, reason: "game_already_finished" });
    }
    if (action.type === "ask_npc") { const target = action.targetId ?? action.target ?? action.npcId; if (!this.getPlayer(target)) throw new Error(`Unknown NPC: ${target}`); if (!String(action.input ?? action.question ?? "").trim()) throw new TypeError("Player input is required"); }
    if (action.type === "ask_all") { if (!String(action.input ?? action.question ?? "").trim()) throw new TypeError("Player input is required"); }
    if (action.type === "cast_player_vote") { const target = action.targetId ?? action.target; if (!this.getPlayer(target)) throw new Error(`Unknown NPC: ${target}`); }
    if (action.type === "advance_vote") { const target = action.playerTargetId ?? action.playerTarget ?? action.targetId; if (target !== undefined && target !== null && target !== "" && !this.getPlayer(target)) throw new Error(`Unknown NPC: ${target}`); }
    if (action.clarificationRequestId && !this._clarificationContinuation(action)) throw typedError("invalid_clarification_continuation");
    return EXECUTE_COMMAND_DECISION;
  }

  _clarificationContinuation(action) { if (action.type !== "ask_npc" || !action.clarificationRequestId) return false; const prior = this.interpreterTerminalAudit.get(action.clarificationRequestId); return prior?.outcome?.category === "clarification" && prior.turnId === this.state.turnId; }

  readNpcStructuredReactionSnapshot(input) {
    if (this._destroyed || this.npcAuthorityCommitInProgress) throw npcAuthorityInvariant("invalid_npc_structured_authority_state");
    const request = reconstructNpcAuthorityReadInput(input);
    if (request.gameSessionId !== this.state.gameSessionId) throw npcAuthorityInvariant("invalid_npc_structured_trigger_graph");
    try { validateNpcAuthoritativeStateFoundation(this.state); validateCommittedConversationGraph(this._conversationGraph()); }
    catch { throw npcAuthorityInvariant("invalid_npc_structured_authority_state"); }
    this.npcAuthorityFaultInjector("read_before_trigger_resolution");
    const trigger = resolveNpcStructuredTrigger(this.state, request);
    this.npcAuthorityFaultInjector("read_after_trigger_resolution");
    const replay = resolveNpcStructuredCommittedReplay(this.state, trigger);
    if (replay.status === "replayed") return buildNpcAuthorityReplayReadResult(this.state, request, replay);
    if (replay.status === "conflict") return buildNpcAuthorityConflictReadResult(this.state, request, replay.code);
    if (!isNpcStructuredTriggerCurrentlyApplicable(this.state, trigger)) {
      return buildNpcAuthorityConflictReadResult(this.state, request, "stale_trigger");
    }
    const actor = this.state.players.find((player) => player.id === trigger.targetNpcId);
    if (!actor) throw npcAuthorityInvariant("invalid_npc_structured_trigger_graph");
    let knownInformationProjection;
    try {
      knownInformationProjection = buildNpcKnownInformationProjection(actor.id, trigger.result.requestId, this.state);
    } catch { throw npcAuthorityInvariant("invalid_npc_structured_authority_snapshot"); }
    const preparation = buildNpcPreparationAuthorityContext(this.state, actor);
    const snapshot = {
      schemaVersion: 1,
      snapshotType: "npc_structured_reaction_authority",
      gameSessionId: this.state.gameSessionId,
      turnId: this.state.turnId,
      turnOrder: this.state.turnOrder,
      currentPhase: this.state.phase,
      stateVersion: this.state.stateVersion,
      triggeringCommitResult: structuredClone(trigger.result),
      originatingInputRecord: structuredClone(trigger.input),
      triggeringEvents: structuredClone(trigger.events),
      targetNpcId: actor.id,
      knownInformationProjection: structuredClone(knownInformationProjection),
      currentRoster: structuredClone(preparation.currentRoster),
      actorApplicability: structuredClone(preparation.actorApplicability),
      currentAuthorization: structuredClone(preparation.currentAuthorization),
      currentTargetIds: structuredClone(preparation.currentTargetIds),
      existingClaims: structuredClone(this.state.conversation.claims),
      existingEvents: structuredClone(this.state.conversation.events),
      nextOrderEvidence: {
        nextCreatedOrder: this.state.conversation.nextCreatedOrder,
        nextPublicationSlotOrder: this.state.conversation.nextPublicationSlotOrder,
        nextRecordAppendOrder: this.state.conversation.nextRecordAppendOrder
      },
      occupiedArtifactIds: collectNpcAuthorityIds(this.state),
      publicParticipantsById: buildNpcPublicParticipants(this.state),
      committedReplay: structuredClone(replay)
    };
    try { validateNpcStructuredReactionAuthoritySnapshot(snapshot); }
    catch { throw npcAuthorityInvariant("invalid_npc_structured_authority_snapshot"); }
    this.npcAuthorityFaultInjector("read_before_snapshot_freeze");
    return deepFreeze(snapshot);
  }

  commitPreparedNpcReactionAtomically(input) {
    if (this._destroyed || this.npcAuthorityCommitInProgress) throw npcAuthorityInvariant("invalid_npc_structured_authority_state");
    const request = reconstructNpcAuthorityCommitInput(input);
    if (request.gameSessionId !== this.state.gameSessionId) throw npcAuthorityInvariant("invalid_npc_structured_commit_input");
    if (request.expectedStateVersion !== this.state.stateVersion) {
      return deepFreeze({
        schemaVersion: 1,
        status: "conflict",
        gameSessionId: this.state.gameSessionId,
        expectedStateVersion: request.expectedStateVersion,
        currentStateVersion: this.state.stateVersion
      });
    }
    this.npcAuthorityCommitInProgress = true;
    const transactionOwner = Object.freeze({});
    this.npcAuthorityCommitOwner = transactionOwner;
    try {
      try { validateNpcAuthoritativeStateFoundation(this.state); validateCommittedConversationGraph(this._conversationGraph()); }
      catch { throw npcAuthorityInvariant("invalid_npc_structured_authority_state"); }
      const livePrecondition = captureNpcAuthorityLivePrecondition(this.state);
      this.npcAuthorityFaultInjector("commit_before_working_copy");
      const working = this._workingCopy();
      this.npcAuthorityFaultInjector("commit_after_working_copy");
      try { validateNpcAuthoritativeStateFoundation(working.state); validateCommittedConversationGraph(working._conversationGraph()); }
      catch { throw npcAuthorityInvariant("invalid_npc_structured_working_state"); }
      let currentProjection;
      try { currentProjection = buildNpcReactionCommitTransactionProjection(working.state); validateNpcReactionCommitTransactionProjection(currentProjection); }
      catch { throw npcAuthorityInvariant("invalid_npc_structured_commit_projection"); }
      this.npcAuthorityFaultInjector("commit_after_projection");
      const binding = request.preparedReaction?.delta?.binding;
      if (!binding || binding.gameSessionId !== working.state.gameSessionId) {
        throw npcAuthorityInvariant("invalid_npc_structured_commit_input");
      }
      const actor = working.state.players.find((player) => player.id === binding.npcId);
      const preparation = buildNpcPreparationAuthorityContext(working.state, actor, binding.npcId);
      const liveValidationContext = {
        schemaVersion: 1,
        contextType: "npc_reaction_commit_live",
        gameSessionId: working.state.gameSessionId,
        turnId: working.state.turnId,
        turnOrder: working.state.turnOrder,
        currentPhase: working.state.phase,
        currentStateVersion: working.state.stateVersion,
        actorApplicability: preparation.actorApplicability,
        currentAuthorization: preparation.currentAuthorization,
        currentTargetIds: preparation.currentTargetIds
      };
      try {
        validateNpcReactionCoordinatorRoot(request.coordinatorRoot);
        validateReactionPlanReferences(request.preparedReaction.delta.plan, request.preCommitReferenceContext);
      } catch { throw npcAuthorityInvariant("invalid_npc_structured_commit_input"); }
      this.npcAuthorityFaultInjector("commit_before_pure_commit");
      const commitResult = commitNpcReactionAuthoritatively({
        schemaVersion: 1,
        currentState: currentProjection,
        preparedReaction: request.preparedReaction,
        preCommitReferenceContext: request.preCommitReferenceContext,
        coordinatorRoot: request.coordinatorRoot,
        liveValidationContext
      });
      this.npcAuthorityFaultInjector("commit_after_pure_commit");
      validateNpcAuthorityCommitPrimitiveResult(commitResult, request.preparedReaction, request.expectedStateVersion);
      if (commitResult.status === "replayed" || commitResult.status === "rejected") return deepFreeze(structuredClone(commitResult));
      let authorizedDelta;
      try {
        validateNpcReactionCommitTransactionProjection(commitResult.replacementState);
        this.npcAuthorityFaultInjector("commit_before_translation");
        authorizedDelta = translateNpcReactionCommitReplacementToAuthorizedDelta({
          currentProjection,
          replacementProjection: commitResult.replacementState,
          preparedReaction: request.preparedReaction
        });
        this.npcAuthorityFaultInjector("commit_after_translation");
        validateNpcReactionAuthorizedDelta(authorizedDelta);
      } catch { throw npcAuthorityInvariant("invalid_npc_structured_authorized_delta"); }
      const beforeWorking = cloneState(working.state);
      this.npcAuthorityFaultInjector("commit_before_delta_apply");
      applyNpcAuthorizedDelta(working.state, authorizedDelta);
      this.npcAuthorityFaultInjector("commit_after_delta_apply");
      assertNpcAuthorityForbiddenPathsPreserved(beforeWorking, working.state, authorizedDelta);
      this.npcAuthorityFaultInjector("commit_before_working_validation");
      try {
        validateNpcAuthoritativeStateFoundation(working.state);
        validateCommittedConversationGraph(working._conversationGraph());
        validateNpcReactionCommitTransactionProjection(buildNpcReactionCommitTransactionProjection(working.state));
      } catch { throw npcAuthorityInvariant("invalid_npc_structured_working_state"); }
      if (working.state.stateVersion !== request.expectedStateVersion + 1) throw npcAuthorityInvariant("invalid_npc_structured_state_replacement");
      this.npcAuthorityFaultInjector("commit_after_working_validation");
      const finalResult = deepFreeze({
        schemaVersion: 1,
        status: "committed",
        result: structuredClone(commitResult.result),
        coordinatorCleanupHandoff: structuredClone(commitResult.coordinatorCleanupHandoff)
      });
      validateNpcAuthorityFinalCommittedResult(finalResult, request.preparedReaction, request.expectedStateVersion);
      this.npcAuthorityFaultInjector("commit_before_final_replacement");
      assertNpcAuthorityLivePrecondition(this, livePrecondition, transactionOwner);
      commitState(this.state, working.state);
      return finalResult;
    } finally {
      this.npcAuthorityCommitInProgress = false;
      this.npcAuthorityCommitOwner = null;
    }
  }

  _workingCopy() { validateNpcAuthoritativeStateFoundation(this.state); const clonedState = cloneState(this.state); validateNpcAuthoritativeStateFoundation(clonedState); const working = Object.create(Object.getPrototypeOf(this)); Object.assign(working, this); working.state = clonedState; working.interpreterValidationEnabled = false; return working; }

  async _observeInterpreter(action) {
    if (!this.interpreterProvider?.interpretPlayerInput) return null;
    const rawText = String(action.input ?? action.question).trim(), targetNpcId = this.getPlayer(action.targetId ?? action.target ?? action.npcId).id;
    const binding = createPhase3Binding({ state: this.state, rawText, targetNpcId, createId: this.createId }), controller = new AbortController(), started = this.now();
    const pending = { status: "pending", binding, controller, responseFingerprint: null, outcome: null }; this.pendingInterpreterRequests.set(binding.requestId, pending);
    let observation;
    try { const response = await this.interpreterProvider.interpretPlayerInput(binding.request, { targetNpcId, signal: controller.signal }); pending.attemptCount = response?.result?.diagnostics?.attemptCount ?? 1; observation = this.acceptInterpreterResponse(binding.requestId, response); }
    catch (error) { observation = { category: "failure", reasonCode: error?.name === "AbortError" ? "transport_aborted" : error?.code ?? "provider_failure", stale: this._destroyed, alternativeCount: 0, candidateCount: 0 }; }
    finally {
      pending.status = pending.status === "aborting" || observation?.category === "failure" ? "failed" : "completed"; pending.outcome = observation; this.pendingInterpreterRequests.delete(binding.requestId); this._rememberTerminal(binding.requestId, pending);
      const redacted = Object.freeze({ correlationId: binding.correlationId, inputRecordId: binding.inputRecordId, turnId: binding.turnId, capturedStateVersion: binding.preconditionStateVersion, outcomeCategory: observation?.category ?? "failure", candidateCount: observation?.candidateCount ?? 0, alternativeCount: observation?.alternativeCount ?? 0, reasonCode: observation?.reasonCode ?? "observer_failure", stale: observation?.stale === true, latencyMs: Math.max(0, this.now() - started), retryAttempt: pending.attemptCount ?? 1, terminalStatus: pending.status });
      try { this.interpreterObserver(redacted); } catch {}
    }
    return { binding, outcome: observation, responseFingerprint: pending.responseFingerprint };
  }

  _rememberTerminal(requestId, pending) { const { selectedAlternative: _private, ...safeOutcome } = pending.outcome ?? {}; this.interpreterTerminalAudit.set(requestId, Object.freeze({ status: pending.status, turnId: pending.binding.turnId, responseFingerprint: pending.responseFingerprint, outcome: Object.freeze(safeOutcome) })); while (this.interpreterTerminalAudit.size > 100) this.interpreterTerminalAudit.delete(this.interpreterTerminalAudit.keys().next().value); }

  acceptInterpreterResponse(requestId, response) {
    const fingerprint = sha256Fingerprint(response), pending = this.pendingInterpreterRequests.get(requestId);
    if (!pending) { const terminal = this.interpreterTerminalAudit.get(requestId); if (!terminal) return { category: "stale", reasonCode: "stale_no_pending", stale: true, alternativeCount: 0, candidateCount: 0 }; if (!terminal.responseFingerprint) return { category: "stale", reasonCode: "stale_late_response", stale: true, alternativeCount: 0, candidateCount: 0 }; if (terminal.responseFingerprint === fingerprint) return { ...terminal.outcome, duplicate: true, reasonCode: "duplicate_response" }; return { category: "conflict", reasonCode: "duplicate_response_conflict", stale: false, alternativeCount: 0, candidateCount: 0 }; }
    if (pending.status !== "pending") return { category: "stale", reasonCode: "stale_late_response", stale: true, alternativeCount: 0, candidateCount: 0 };
    const outcome = validatePhase3Response(response, pending.binding, this.state); pending.responseFingerprint = fingerprint; return outcome;
  }

  destroy() { this._destroyed = true; this._npcStructuredDeliveryGeneration += 1; if (this._npcStructuredDeliveryHandoff && this._npcStructuredDeliveryHandoff.state !== "settled") this._npcStructuredDeliveryHandoff.state = "abandoned"; this.playerPublicationDeliveryController.invalidate(); try { this.npcStructuredProductionIntegration?.reset(); } catch {} for (const pending of this.pendingInterpreterRequests.values()) { pending.status = "aborting"; pending.controller.abort(abortError()); } this.activeNpcReaction?.controller.abort(abortError()); }

  async handlePlayerQuestion(targetIdOrName, playerInput, options = {}) {
    if (this.state.winner) {
      return {
        responded: false,
        reason: "game_already_finished"
      };
    }

    const npc = this.getPlayer(targetIdOrName);
    if (!npc) {
      throw new Error(`Unknown NPC: ${targetIdOrName}`);
    }

    const questionText = String(playerInput ?? "").trim();
    if (!options.skipPlayerSide) {
      this.setPhase("player_question");
      this.addPlayerLog(`あなた -> ${npc.name}: ${questionText}`);
      this.addPublicInfo({ type: "player_question", actorId: "player", targetId: npc.id, text: `プレイヤーが${npc.name}に質問: ${questionText}` });
      this.applyQuestionPressure(questionText, npc.id);
      await this.applyPlayerPersuasion(questionText, [npc]);
      await this.resolveBoardAssessments([npc]);
    }

    this.setPhase("npc_response");
    if (!npc.alive) {
      this.addPlayerLog(`${npc.name}は死亡しているため、返答しません。`);
      this.addDeveloperLog("dead_npc_blocked", {
        targetId: npc.id,
        targetName: npc.name,
        playerInput: questionText
      });
      return {
        responded: false,
        reason: "dead_npc"
      };
    }

    const prepared = buildNpcResponseRequest(npc, this.state, questionText);
    const providerName = getProviderName(this.responseProvider);
    let providerResult;

    try {
      if (prepared.publicClaim) {
        // D-036: a prepared claim announcement is engine-published text
        // (the claimant's set phrases), exactly like the day-start and
        // rescue claims. It is delivered verbatim and never routed
        // through provider composition, so a claim can never register
        // without being announced in the conversation (playtest 26:
        // the genuine medium's claim registered behind an answer that
        // never mentioned it, while the dashboard, the contradiction
        // model and the other NPCs' materials all treated her as
        // claimed).
        providerResult = validateProviderResponse({ text: prepared.claimText, providerName: "engine-claim-announcement" }, providerName);
      } else if (typeof this.responseProvider?.generateResponse !== "function") {
        throw new TypeError("Response provider must implement generateResponse(request)");
      } else {
        const rawProviderResult = await this.responseProvider.generateResponse(prepared.request, { signal: options.signal });
        providerResult = validateProviderResponse(rawProviderResult, providerName);
      }
    } catch (error) {
      this.addPlayerLog(`${npc.name}から回答を得られませんでした。`);
      this.addPublicInfo({
        type: "npc_response_error",
        actorId: npc.id,
        actorName: npc.name,
        text: `${npc.name}から回答を得られませんでした。`
      });
      this.addDeveloperLog("npc_response_provider_error", {
        npcId: npc.id,
        npcName: npc.name,
        playerInput: questionText,
        providerName: error?.diagnostics?.providerName || providerName,
        errorType: error?.type ?? error?.name ?? "Error",
        message: error?.message ?? String(error),
        diagnostics: error?.diagnostics,
        evidenceUsed: prepared.evidenceUsed,
        promptPreview: prepared.promptPreview
      });
      this.setPhase("day_discussion");
      return {
        responded: false,
        reason: "response_provider_error"
      };
    }

    const result = {
      responded: true,
      // D-039: provider-composed speech is normalized to the speaker's
      // canonical address forms; engine claim announcements (D-036)
      // stay verbatim, full-name result lines included.
      text: prepared.publicClaim
        ? providerResult.text
        : normalizeAddressForms(npc, this.state.players, providerResult.text),
      evidenceUsed: prepared.evidenceUsed,
      promptPreview: prepared.promptPreview,
      publicClaim: prepared.publicClaim,
      declaredVoteTargetId: prepared.declaredVoteTargetId,
      disclosedHiddenInfo: prepared.disclosedHiddenInfo,
      provider: providerResult
    };
    this.addPlayerLog(`${npc.name}: ${result.text}`);
    this.addPublicInfo({
      type: "npc_response",
      actorId: npc.id,
      actorName: npc.name,
      text: `${npc.name}: ${result.text}`,
      expression: providerResult.expression ?? null
    });
    npc.privateMemory.push({
      day: this.state.day,
      type: "conversation",
      playerInput: questionText,
      response: result.text
    });

    if (result.publicClaim) {
      npc.publicClaims.push(result.publicClaim);
      this.addPublicInfo({
        type: "public_claim",
        actorId: npc.id,
        actorName: npc.name,
        text: `${npc.name}が${publicRoleName(result.publicClaim.role)}COをした。`,
        claim: result.publicClaim
      });
      this.addDeveloperLog("public_claim_registered", result.publicClaim);
      this.applyClaimToSuspicion(result.publicClaim);
    }

    this.addDeveloperLog("npc_response_generated", {
      npcId: npc.id,
      npcName: npc.name,
      playerInput: questionText,
      response: result.text,
      evidenceUsed: result.evidenceUsed,
      disclosedHiddenInfo: result.disclosedHiddenInfo,
      promptPreview: result.promptPreview,
      provider: result.provider
    });

    // D-050/D-051: on an individual question, a living player named
    // in the answer (or declared against) speaks in reaction, and the
    // chain continues while new names keep appearing, up to four
    // chained speakers. A player who already spoke in this chain is
    // not pulled in again, so the conversation cannot loop between
    // the same people. Broadcast already chains by order and does
    // not start a reaction chain.
    const chainSpokenIds = options.chainSpokenIds ?? (!options.skipPlayerSide ? [npc.id] : null);
    if (this.state.config.scenario === "village9" && chainSpokenIds && chainSpokenIds.length <= 4 && !this.state.winner) {
      const mentioned = this.state.players.find((player) => player.alive && !chainSpokenIds.includes(player.id)
        && (player.id === result.declaredVoteTargetId
          || [player.name, player.callName, ...(player.aliases ?? [])]
            .filter((label) => typeof label === "string" && label.length >= 2)
            .some((label) => result.text.includes(label))));
      if (mentioned) {
        const reaction = await this.handlePlayerQuestion(
          mentioned.id,
          `${npc.name}の今の発言についてどう思う？`,
          { skipPlayerSide: true, chainSpokenIds: [...chainSpokenIds, mentioned.id] }
        );
        result.chainedReaction = { npcId: mentioned.id, npcName: mentioned.name, ...reaction };
      }
    }

    return result;
  }

  async handleBroadcastQuestion(playerInput) {
    if (this.state.winner) {
      return {
        responded: false,
        reason: "game_already_finished"
      };
    }

    const questionText = String(playerInput ?? "").trim();
    if (!questionText) {
      throw new TypeError("Player input is required");
    }

    // D-049: broadcast speaking order follows the conversation. The
    // first speaker comes from priority tiers judged from public
    // information only — a player blacked today speaks first (their
    // reaction is the natural trigger), then claimants, then everyone
    // else, shuffled within a tier. After each speech, the player the
    // speaker declared against speaks next when they have not spoken
    // yet, so suspicion is answered in turn instead of everyone
    // speaking at once. Hidden information (an unpublished black, a
    // knight's guard record) must not move the order, or the order
    // itself would leak it.
    const blackedTodayIds = new Set(this.state.players.flatMap((player) => player.publicClaims
      .filter((claim) => claim.day === this.state.day)
      .flatMap((claim) => (claim.results ?? []).filter((result) => result.result === "werewolf").map((result) => result.targetId))));
    const speechTier = (player) => {
      if (blackedTodayIds.has(player.id)) return 0;
      if (player.publicClaims.length > 0) return 1;
      return 2;
    };
    const targets = this.state.rng.shuffle(this.state.players.filter((player) => player.alive))
      .sort((a, b) => speechTier(a) - speechTier(b));
    this.setPhase("player_question");
    this.addPlayerLog(`あなた -> 全員: ${questionText}`);
    this.addPublicInfo({ type: "player_question", actorId: "player", targetId: "all", text: `プレイヤーが全員に質問: ${questionText}` });
    this.applyQuestionPressure(questionText);
    await this.applyPlayerPersuasion(questionText, targets);
    await this.resolveBoardAssessments(targets);
    this.addDeveloperLog("broadcast_question", {
      playerInput: questionText,
      targetIds: targets.map((player) => player.id)
    });

    const responses = [];
    const remaining = [...targets];
    while (remaining.length > 0) {
      const npc = remaining.shift();
      const result = await this.handlePlayerQuestion(npc.id, questionText, { skipPlayerSide: true });
      responses.push({ npcId: npc.id, npcName: npc.name, ...result });
      const declaredIndex = remaining.findIndex((player) => player.id === result.declaredVoteTargetId);
      if (declaredIndex > 0) remaining.unshift(remaining.splice(declaredIndex, 1)[0]);
    }
    await this.applyDeclarationWaves(responses);

    return {
      responded: responses.some((response) => response.responded),
      broadcast: true,
      responses
    };
  }

  async applyPlayerPersuasion(text, listeners) {
    const assertion = assertionFor(text, this.state.players);
    if (!assertion) return;
    const exchange = { day: this.state.day, ...assertion, sourceKind: "player", results: {} };
    this.state.lastPersuasion = exchange;
    for (const listener of listeners) {
      if (!listener.alive || listener.id === assertion.targetId) continue;
      const result = await this.resolvePersuasion(listener, { ...assertion, text, sourceKind: "player", sourceId: "player", sourceName: "あなた" });
      if (result) exchange.results[listener.id] = result;
    }
  }

  async resolveBoardAssessments(observers) {
    for (const group of contestedClaimGroups(this.state)) {
      for (const observer of observers) await this.resolveBoardAssessment(observer, group);
    }
  }

  async resolveBoardAssessment(observer, group) {
    if (!observer.alive || group.claimantIds.includes(observer.id)) return;
    const key = `${observer.id}:${group.role}`;
    const assessments = this.state.boardAssessments ??= {};
    if (assessments[key]?.day === this.state.day) return;
    const request = buildBoardAssessmentDecisionRequest(observer, this.state, group);
    let result = null;
    let fallbackReason = null;
    if (typeof this.responseProvider?.chooseAction !== "function") fallbackReason = "method_missing";
    else {
      try { result = await this.responseProvider.chooseAction(request); }
      catch { fallbackReason = "provider_error"; }
    }
    if (!fallbackReason && !request.candidates.some(({ id }) => id === result?.choiceId)) fallbackReason = "invalid_choice";
    const choiceId = fallbackReason ? "no_preference" : result.choiceId;
    assessments[key] = { day: this.state.day, firstChoiceId: choiceId === "no_preference" ? null : choiceId.slice("execute_first_".length) };
    this.addDeveloperLog("board_assessment_decision", {
      observerId: observer.id, role: group.role, decisionPoint: "board_assessment", choiceId, fallbackReason,
      providerName: result?.providerName ?? getProviderName(this.responseProvider)
    });
  }

  async resolvePersuasion(listener, evidence) {
    const { targetId, direction, sourceKind, sourceId } = evidence;
    // Cap decisions, including rejections and failures, across every ask today.
    const key = JSON.stringify([this.state.day, listener.id, targetId, sourceKind, direction]);
    const decisions = this.state.persuasionDecisions ??= {};
    if (decisions[key]) return null;
    const target = this.getPlayer(targetId);
    const wasTopBefore = chooseTopSuspect(listener, this.state)?.id === targetId;
    const request = buildPersuasionDecisionRequest(listener, this.state, { ...evidence, targetName: target.name });
    let result = null;
    let fallbackReason = null;
    if (typeof this.responseProvider?.chooseAction !== "function") fallbackReason = "method_missing";
    else {
      try { result = await this.responseProvider.chooseAction(request); }
      catch { fallbackReason = "provider_error"; }
    }
    if (!fallbackReason && !request.candidates.some(({ id }) => id === result?.choiceId)) fallbackReason = "invalid_choice";
    const choiceId = fallbackReason ? "reject_persuasion" : result.choiceId;
    const accepted = choiceId === "accept_persuasion";
    decisions[key] = { accepted };
    const detail = {
      speakerId: sourceId, listenerId: listener.id, targetId, direction, sourceKind,
      decisionPoint: "persuasion", choiceId, fallbackReason,
      providerName: result?.providerName ?? getProviderName(this.responseProvider)
    };
    this.addDeveloperLog("persuasion_decision", detail);
    if (accepted) {
      const shift = persuasionShiftFor(direction, sourceKind);
      listener.suspicionScores[targetId] = (listener.suspicionScores[targetId] ?? 0) + shift;
      this.addDeveloperLog("persuasion_applied", { ...detail, shift });
    }
    return { accepted, wasTopBefore };
  }

  async applyDeclarationWaves(responses) {
    const declarations = new Map();
    for (const response of responses) {
      if (response.responded && response.declaredVoteTargetId && !declarations.has(response.declaredVoteTargetId)) {
        declarations.set(response.declaredVoteTargetId, response.npcId);
      }
    }
    for (const [targetId, sourceId] of declarations) {
      const source = this.getPlayer(sourceId);
      for (const listener of this.getAlivePlayers()) {
        if (listener.id === sourceId || listener.id === targetId) continue;
        const top = chooseTopSuspect(listener, this.state);
        const topScore = Math.max(...this.getAlivePlayers().filter((p) => p.id !== listener.id).map((p) => listener.suspicionScores[p.id] ?? 0));
        if (!top || top.id === targetId || topScore - (listener.suspicionScores[targetId] ?? 0) > SWAY_MARGIN) continue;
        await this.resolvePersuasion(listener, {
          targetId, direction: "black", sourceKind: "npc", sourceId, sourceName: source.name,
          text: `${source.name}の投票意向: ${this.getPlayer(targetId).name}`
        });
      }
    }
  }

  applyQuestionPressure(questionText, addresseeId = null) {
    const mentionedIds = extractMentionedPlayerIds(questionText, this.state.players);
    if (!mentionedIds.length) {
      return;
    }

    const isAccusatory = containsAny(questionText, ACCUSATORY_QUESTION_KEYWORDS);
    if (!isAccusatory) {
      return;
    }

    // Direction matters (playtest 2026-12-26): 「サッちゃんに疑われているよ」
    // makes Saeko the suspector, not the suspected. A mentioned player in
    // the 「Xに疑われ…」 shape does not take pressure; the addressee of an
    // individual question does instead. In a broadcast there is no single
    // addressee, so nobody takes it.
    const targetIds = [];
    let suspectorMentioned = false;
    for (const mentionedId of mentionedIds) {
      if (isSuspectorMention(questionText, this.getPlayer(mentionedId))) {
        suspectorMentioned = true;
      } else {
        targetIds.push(mentionedId);
      }
    }
    if (suspectorMentioned && addresseeId && !targetIds.includes(addresseeId)) {
      targetIds.push(addresseeId);
    }
    if (!targetIds.length) {
      return;
    }

    for (const npc of this.getAlivePlayers()) {
      for (const targetId of targetIds) {
        if (targetId === npc.id) {
          continue;
        }
        npc.suspicionScores[targetId] = (npc.suspicionScores[targetId] ?? 0) + 1;
      }
    }

    this.addDeveloperLog("question_pressure_applied", {
      questionText,
      mentionedIds,
      targetIds,
      effect: "alive NPC suspicion +1 for mentioned targets"
    });
  }

  castPlayerVote(targetIdOrName) {
    if (this.state.winner) {
      return { cast: false, reason: "game_already_finished" };
    }
    const target = this.getPlayer(targetIdOrName);
    if (!target) {
      throw new Error(`Unknown NPC: ${targetIdOrName}`);
    }
    if (!target.alive) {
      return { cast: false, reason: "target_not_alive" };
    }
    this.state.playerVoteTargetId = target.id;
    this.addDeveloperLog("player_vote_cast", {
      targetId: target.id,
      targetName: target.name
    });
    return { cast: true, targetId: target.id, targetName: target.name };
  }

  buildPlayerVoteEntry(targetId) {
    const target = this.getPlayer(targetId);
    return {
      voterId: "player",
      voterName: "あなた",
      targetId: target.id,
      targetName: target.name,
      reasonPublic: "プレイヤーの投票",
      reasonDeveloper: "player vote (simultaneous, D-018)"
    };
  }

  collectVotes() {
    const votes = this.getAlivePlayers().map((voter) => this.chooseVote(voter));
    if (this.state.playerVoteTargetId) {
      const target = this.getPlayer(this.state.playerVoteTargetId);
      if (target?.alive) {
        votes.push(this.buildPlayerVoteEntry(target.id));
      }
    }
    this.applyVoteSurvival(votes);
    return votes;
  }

  // D-052: in the endgame (four or fewer living NPCs), a voter who
  // would be executed reads the votes and switches to another target
  // when that saves them, preferring the most suspected saving
  // target. A human in that seat does exactly this; without it, a
  // wolf who could tie the vote by aligning with the player simply
  // voted their top suspect and died (playtest 2026-12-27).
  applyVoteSurvival(votes) {
    const alive = this.getAlivePlayers();
    if (alive.length > 4) return;
    for (const vote of votes) {
      if (vote.voterId === "player") continue;
      if (this.resolveVote(votes).executedId !== vote.voterId) continue;
      const voter = this.getPlayer(vote.voterId);
      const saving = alive
        .filter((player) => player.id !== vote.voterId && player.id !== vote.targetId)
        .filter((player) => {
          const trial = votes.map((entry) => entry === vote
            ? { ...entry, targetId: player.id, targetName: player.name }
            : entry);
          return this.resolveVote(trial).executedId !== vote.voterId;
        })
        .sort((a, b) => (voter.suspicionScores[b.id] ?? 0) - (voter.suspicionScores[a.id] ?? 0)
          || compareNames(a.name, b.name))[0];
      if (saving) {
        vote.targetId = saving.id;
        vote.targetName = saving.name;
        vote.reasonPublic = "生き残るための投票";
        vote.reasonDeveloper = "vote survival (D-052)";
        this.addDeveloperLog("vote_survival_switch", { voterId: vote.voterId, targetId: saving.id });
      }
    }
  }

  async runVote(playerTargetIdOrName) {
    if (this.state.winner) {
      return null;
    }
    if (playerTargetIdOrName !== undefined && playerTargetIdOrName !== null && playerTargetIdOrName !== "") {
      const castResult = this.castPlayerVote(playerTargetIdOrName);
      if (!castResult.cast) {
        throw new Error(`Invalid player vote target: ${playerTargetIdOrName}`);
      }
    }

    this.setPhase("vote");
    await this.resolveBoardAssessments(this.getAlivePlayers());
    let votes = this.collectVotes();
    let result = this.resolveVote(votes);

    // Rescue claims (D-015): a power role about to be executed may claim
    // before the execution is finalised; the vote is then re-cast with the
    // claim's suspicion effects applied. When the player holds a vote
    // (D-018), the re-cast pauses instead, so the player may change their
    // vote first; without a player vote the re-cast stays in this call.
    for (;;) {
      const candidate = this.getPlayer(result.executedId);
      if (!candidate?.alive || candidate.publicClaims.length > 0) {
        break;
      }
      if (candidate.role !== ROLES.SEER && candidate.role !== ROLES.MEDIUM && candidate.role !== ROLES.KNIGHT) {
        break;
      }
      const claim = this.registerRescueClaim(candidate);
      if (!claim) {
        break;
      }
      if (candidate.role === ROLES.SEER && claim.results.length > 0) {
        await this.resolveWerewolfSeerDecision(claim, { allowFollowUp: false });
        await this.resolveMadmanSeerDecision(claim);
      }
      if (candidate.role === ROLES.MEDIUM && claim.results.length > 0) {
        await this.resolveWerewolfMediumDecision(claim, "rescue_counter_claim");
        await this.resolveMadmanMediumDecision(claim, "rescue_counter_claim");
      }
      if (candidate.role === ROLES.KNIGHT && claim.results.length > 0) {
        await this.resolveWerewolfKnightDecision(claim, "rescue_counter_claim");
      }
      if (this.state.playerVoteTargetId) {
        this.state.voteResolutionPending = true;
        this.setPhase("day_discussion");
        this.addDeveloperLog("vote_paused_for_player_revote", {
          claimedBy: candidate.id,
          claimRole: candidate.role
        });
        return {
          votes: null,
          executedId: null,
          winner: null,
          revoteRequired: true,
          claimedBy: candidate.id,
          claimedRole: candidate.role
        };
      }
      await this.resolveBoardAssessments(this.getAlivePlayers());
      votes = this.collectVotes();
      result = this.resolveVote(votes);
    }

    const playerVoted = votes.some((vote) => vote.voterId === "player");
    this.state.playerVoteTargetId = null;
    this.state.voteResolutionPending = false;

    for (const vote of votes) {
      if (vote.voterId === "player") {
        continue;
      }
      const voter = this.getPlayer(vote.voterId);
      voter.voteHistory.push({
        day: this.state.day,
        targetId: vote.targetId,
        reasonPublic: vote.reasonPublic,
        reasonDeveloper: vote.reasonDeveloper
      });
    }

    this.state.voteHistory.push({
      day: this.state.day,
      votes,
      executedId: result.executedId,
      tie: result.tie
    });

    const voteSummary = votes.map((vote) => `${vote.voterName}->${vote.targetName}`).join("、");

    this.addPlayerLog(`投票結果: ${voteSummary}`);
    this.addPublicInfo({
      type: "vote_result",
      text: `投票結果: ${voteSummary}`,
      votes: votes.map(({ voterId, targetId }) => ({ voterId, targetId }))
    });
    this.addDeveloperLog("vote_resolved", {
      votes,
      counts: result.counts,
      tie: result.tie,
      executedId: result.executedId,
      executedName: this.getPlayer(result.executedId).name
    });

    this.setPhase("execution");
    const executed = this.getPlayer(result.executedId);
    this.emitFinalWords(executed, "execution");
    this.killPlayer(result.executedId, "execution");
    this.addPlayerLog(`${executed.name}が処刑されました。`);
    this.addPublicInfo({
      type: "execution",
      targetId: executed.id,
      targetName: executed.name,
      text: `${executed.name}が処刑された。`
    });
    this.addDeveloperLog("execution", {
      executedId: executed.id,
      executedName: executed.name,
      role: executed.role,
      team: executed.team
    });
    this.recordMediumResults(executed);

    this.setPhase("win_check");
    this.checkWin("after_execution");
    return {
      votes,
      executedId: result.executedId,
      winner: this.state.winner,
      playerVoted
    };
  }

  chooseVote(voter) {
    const top = chooseTopSuspect(voter, this.state);
    const chosen = top.player;
    const privateReason = findPrivateVoteReason(voter, chosen);
    const reasonDeveloper = privateReason
      ? `${privateReason}; suspicionScore=${top.score}`
      : `highest suspicionScore=${top.score}`;

    return {
      voterId: voter.id,
      voterName: voter.name,
      targetId: chosen.id,
      targetName: chosen.name,
      reasonPublic: "最も疑いが強い相手に投票",
      reasonDeveloper
    };
  }

  resolveVote(votes) {
    const counts = {};
    for (const vote of votes) {
      counts[vote.targetId] = (counts[vote.targetId] ?? 0) + 1;
    }

    const maxVotes = Math.max(...Object.values(counts));
    const tiedIds = Object.entries(counts)
      .filter(([, count]) => count === maxVotes)
      .map(([id]) => id);

    if (tiedIds.length === 1) {
      return {
        executedId: tiedIds[0],
        counts,
        tie: false
      };
    }

    const aggregateSuspicion = tiedIds.map((id) => {
      const total = this.getAlivePlayers().reduce((sum, voter) => {
        if (voter.id === id) {
          return sum;
        }
        return sum + (voter.suspicionScores[id] ?? 0);
      }, 0);
      return { id, total };
    }).sort((a, b) => b.total - a.total || compareNames(a.name, b.name));

    return {
      executedId: aggregateSuspicion[0].id,
      counts,
      tie: true,
      tieBreak: "aggregate_suspicion"
    };
  }

  async runNight() {
    if (this.state.winner) {
      return {
        skipped: true,
        reason: "game_already_finished"
      };
    }
    if (this.state.voteResolutionPending) {
      return {
        skipped: true,
        reason: "vote_in_progress"
      };
    }

    this.setPhase("night");
    this.addPlayerLog("夜になりました。");

    this.setPhase("seer_action");
    const seerResult = this.runSeerAction();

    this.setPhase("knight_action");
    const privateKnightResult = this.runKnightAction();

    this.setPhase("werewolf_attack");
    const decidedAttackTargetId = await this.resolveWerewolfAttackDecision();
    const attackResult = this.runWerewolfAttack(privateKnightResult?.targetId, decidedAttackTargetId);

    this.setPhase("win_check");
    this.checkWin("after_werewolf_attack");

    if (!this.state.winner) {
      this.state.day += 1;
      this.setPhase("day_discussion");
      this.addPlayerLog(`${this.state.day}日目の昼。議論を再開します。`);
      this.addPublicInfo({
        type: "day_start",
        text: `${this.state.day}日目の昼が始まった。`
      });
      const triggeringClaim = this.emitProactiveSeerClaim();
      if (triggeringClaim) {
        await this.resolveWerewolfSeerDecision(triggeringClaim);
        await this.resolveMadmanSeerDecision(triggeringClaim);
      } else if (!this.hasPublicSeerClaim()) {
        await this.resolveWerewolfSeerDecision(null);
      } else {
        // D-047: the genuine seer published nothing this morning (often
        // dead), but an existing fake claimant still gets the choice to
        // publish a follow-up result, like a human fake seer would.
        // Without this, silence alone exposed the fake (playtest
        // 2026-12-26).
        await this.resolveWerewolfSeerDecision(null, { followUpOnly: true });
        await this.resolveMadmanSeerDecision(null, { followUpOnly: true });
      }
      if (attackResult?.prevented && !this.hasPublicKnightClaim()) {
        const fakeClaim = await this.resolveWerewolfKnightDecision(null, "gj_morning_first_claim");
        if (fakeClaim) await this.resolveRealKnightCounterDecision(fakeClaim);
      }
      const mediumClaim = await this.resolveMediumClaimDecision();
      await this.resolveWerewolfMediumDecision(mediumClaim);
      await this.resolveMadmanMediumDecision(mediumClaim);
    }

    return {
      seerResult,
      knightResult: { acted: Boolean(privateKnightResult) },
      attackResult,
      winner: this.state.winner
    };
  }

  hasPublicSeerClaim() {
    return this.state.players.some((player) => player.publicClaims.some((claim) => claim.role === ROLES.SEER));
  }

  hasPublicKnightClaim() {
    return this.state.players.some((player) => player.publicClaims.some((claim) => claim.role === ROLES.KNIGHT));
  }

  hasPublicMediumClaim() {
    return this.state.players.some((player) => player.publicClaims.some((claim) => claim.role === ROLES.MEDIUM));
  }

  async resolveWerewolfSeerDecision(triggeringClaim, { allowFollowUp = true, followUpOnly = false } = {}) {
    if (this.state.config.scenario !== "village9") return null;
    const werewolves = this.state.players.filter((player) => player.role === ROLES.WEREWOLF);
    const claimant = werewolves.find((player) => player.publicClaims.some((claim) => claim.role === ROLES.SEER));
    if (claimant && !claimant.alive) return null;
    if (followUpOnly && !claimant) return null;
    if (claimant && !triggeringClaim && !followUpOnly) return null;
    if (claimant && !allowFollowUp) return null;
    const werewolf = claimant ?? werewolves.find((player) => player.alive && player.publicClaims.length === 0);
    if (!werewolf) return null;

    const hasClaim = Boolean(claimant);
    const decisionPoint = hasClaim
      ? "follow_up_publication"
      : triggeringClaim ? "first_counter_claim" : "uncontested_first_claim";
    const candidates = decisionPoint === "uncontested_first_claim"
      ? [{ id: "claim_seer", description: "まだ占い師COがないため今すぐ占い師としてCOする" }, { id: "stay_silent", description: "何も公開しない" }]
      : seerClaimCandidates(decisionPoint, isSelfBlackedClaim(triggeringClaim, werewolf));
    const request = buildNpcDecisionRequest(werewolf, this.state, triggeringClaim, candidates, decisionPoint);
    let result = null;
    let fallbackReason = null;
    if (typeof this.responseProvider.chooseAction !== "function") fallbackReason = "method_missing";
    else {
      try { result = await this.responseProvider.chooseAction(request); }
      catch { fallbackReason = "provider_error"; }
    }
    const offered = new Set(candidates.map(({ id }) => id));
    if (!fallbackReason && (!result || typeof result !== "object" || !offered.has(result.choiceId))) fallbackReason = "invalid_choice";
    let choiceId = fallbackReason ? "stay_silent" : result.choiceId;
    let claim = null;
    if (choiceId !== "stay_silent") {
      claim = this.registerFabricatedSeerClaim(werewolf, triggeringClaim, hasClaim, { werewolf: true, uncontested: !triggeringClaim, claimShape: claimShapeForChoice(choiceId) });
      if (!claim) {
        choiceId = "stay_silent";
        fallbackReason = "fabrication_impossible";
      }
    }
    if (choiceId === "stay_silent" && hasClaim) this.emitClaimSilenceLine(werewolf);
    this.addDeveloperLog("werewolf_seer_decision", {
      werewolfId: werewolf.id, decisionPoint, candidates: candidates.map(({ id }) => id), choiceId,
      fallbackReason, providerName: result?.providerName ?? getProviderName(this.responseProvider),
      model: result?.model ?? null, reason: typeof result?.reason === "string" ? result.reason : null
    });
    return claim;
  }

  async resolveWerewolfKnightDecision(triggeringClaim, decisionPoint) {
    if (this.state.config.scenario !== "village9") return null;
    if (this.state.players.some((p) => p.role === ROLES.WEREWOLF && p.publicClaims.some((c) => c.role === ROLES.KNIGHT))) return null;
    const werewolf = this.state.players.find((p) => p.role === ROLES.WEREWOLF && p.alive && p.publicClaims.length === 0);
    if (!werewolf) return null;
    const candidates = [{ id: triggeringClaim ? "counter_claim" : "claim_knight", description: "騎士としてCOする" }, { id: "stay_silent", description: "何も公開しない" }];
    const { choiceId, fallbackReason, result } = await this.chooseSafeAction(werewolf, triggeringClaim, candidates, decisionPoint);
    let claim = null;
    let finalChoice = choiceId;
    let finalFallback = fallbackReason;
    if (choiceId !== "stay_silent") {
      claim = this.registerFabricatedKnightClaim(werewolf);
      if (!claim) { finalChoice = "stay_silent"; finalFallback = "fabrication_impossible"; }
    }
    this.addDeveloperLog("werewolf_knight_decision", { werewolfId: werewolf.id, decisionPoint, candidates: candidates.map((c) => c.id), choiceId: finalChoice, fallbackReason: finalFallback, providerName: result?.providerName ?? getProviderName(this.responseProvider), model: result?.model ?? null, reason: typeof result?.reason === "string" ? result.reason : null });
    return claim;
  }

  async resolveRealKnightCounterDecision(triggeringClaim) {
    const knight = this.state.players.find((p) => p.role === ROLES.KNIGHT && p.alive && p.publicClaims.length === 0);
    if (!knight) return null;
    const candidates = [{ id: "counter_claim", description: "真の護衛記録とともに対抗COする" }, { id: "stay_silent", description: "何も公開しない" }];
    const { choiceId, fallbackReason, result } = await this.chooseSafeAction(knight, triggeringClaim, candidates, "real_knight_counter_claim");
    this.addDeveloperLog("real_knight_counter_decision", { knightId: knight.id, decisionPoint: "real_knight_counter_claim", candidates: candidates.map((c) => c.id), choiceId, fallbackReason, providerName: result?.providerName ?? getProviderName(this.responseProvider), model: result?.model ?? null, reason: typeof result?.reason === "string" ? result.reason : null });
    return choiceId === "counter_claim" ? this.registerRescueClaim(knight, { announce: false }) : null;
  }

  async chooseSafeAction(actor, triggeringClaim, candidates, decisionPoint) {
    const request = buildNpcDecisionRequest(actor, this.state, triggeringClaim, candidates, decisionPoint);
    let result = null; let fallbackReason = null;
    if (typeof this.responseProvider.chooseAction !== "function") fallbackReason = "method_missing";
    else { try { result = await this.responseProvider.chooseAction(request); } catch { fallbackReason = "provider_error"; } }
    if (!fallbackReason && (!result || typeof result !== "object" || !candidates.some((c) => c.id === result.choiceId))) fallbackReason = "invalid_choice";
    return { choiceId: fallbackReason ? "stay_silent" : result.choiceId, fallbackReason, result };
  }

  registerFabricatedKnightClaim(claimant) {
    const attacks = this.state.developerLog.filter((entry) => entry.kind === "werewolf_attack" && entry.detail?.targetId && !entry.detail?.skipped);
    const results = []; let previousTargetId = null;
    for (const attack of attacks) {
      const night = attack.day;
      let target = null;
      if (attack.detail.guarded) target = this.getPlayer(attack.detail.targetId);
      else {
        const eligible = this.state.players.filter((player) => {
          if (player.id === claimant.id || player.id === attack.detail.targetId || player.id === previousTargetId) return false;
          const death = player.privateMemory.find((item) => item.type === "death");
          return !death || death.day > night || (death.day === night && death.cause === "werewolf_attack");
        });
        target = eligible.sort((a, b) => (claimant.suspicionScores[a.id] ?? 0) - (claimant.suspicionScores[b.id] ?? 0) || compareNames(a.name, b.name))[0];
      }
      if (!target || target.id === previousTargetId) return null;
      results.push({ night, targetId: target.id, result: "guarded" }); previousTargetId = target.id;
    }
    if (results.length !== Math.max(0, this.state.day - 1)) return null;
    const text = `${claimOpeningFor(claimant, ROLES.KNIGHT)}${results.map(({ night, targetId }) => `${night}日目の夜は${this.getPlayer(targetId).name}を護衛`).join("、")}しました。`;
    const claim = { day: this.state.day, actorId: claimant.id, actorName: claimant.name, role: ROLES.KNIGHT, results };
    this.addPlayerLog(`${claimant.name}: ${text}`); this.addPublicInfo({ type: "npc_response", actorId: claimant.id, actorName: claimant.name, text: `${claimant.name}: ${text}` });
    claimant.publicClaims.push(claim); this.addPublicInfo({ type: "public_claim", actorId: claimant.id, actorName: claimant.name, text: `${claimant.name}が${publicRoleName(ROLES.KNIGHT)}COをした。`, claim });
    claimant.privateMemory.push({ day: this.state.day, type: "fabricated_knight_claim", results: structuredClone(results) });
    this.addDeveloperLog("public_claim_registered", claim); this.addDeveloperLog("fabricated_knight_claim", { werewolfId: claimant.id, results }); this.applyClaimToSuspicion(claim); return claim;
  }

  async resolveMadmanSeerDecision(triggeringClaim, { followUpOnly = false } = {}) {
    const madman = this.state.players.find((player) => player.role === ROLES.MADMAN && player.alive);
    if (!madman) return null;
    const hasClaim = madman.publicClaims.some((claim) => claim.role === ROLES.SEER);
    if (followUpOnly && !hasClaim) return null;
    if (!hasClaim && madman.publicClaims.length > 0) return null;
    const decisionPoint = hasClaim ? "follow_up_publication" : "first_counter_claim";
    const candidates = seerClaimCandidates(decisionPoint, isSelfBlackedClaim(triggeringClaim, madman));
    const request = buildNpcDecisionRequest(madman, this.state, triggeringClaim, candidates, decisionPoint);
    let result = null;
    let fallbackReason = null;
    if (typeof this.responseProvider.chooseAction !== "function") fallbackReason = "method_missing";
    else {
      try { result = await this.responseProvider.chooseAction(request); }
      catch { fallbackReason = "provider_error"; }
    }
    const offered = new Set(candidates.map(({ id }) => id));
    if (!fallbackReason && (!result || typeof result !== "object" || !offered.has(result.choiceId))) fallbackReason = "invalid_choice";
    const choiceId = fallbackReason ? "stay_silent" : result.choiceId;
    this.addDeveloperLog("madman_seer_decision", {
      madmanId: madman.id, decisionPoint, candidates: candidates.map(({ id }) => id), choiceId,
      fallbackReason, providerName: result?.providerName ?? getProviderName(this.responseProvider),
      model: result?.model ?? null, reason: typeof result?.reason === "string" ? result.reason : null
    });
    if (choiceId === "stay_silent") { if (hasClaim) this.emitClaimSilenceLine(madman); return null; }
    return this.registerFabricatedSeerClaim(madman, triggeringClaim, hasClaim, { uncontested: !triggeringClaim, claimShape: claimShapeForChoice(choiceId) });
  }

  async resolveWerewolfMediumDecision(triggeringClaim, forcedDecisionPoint = null) {
    if (this.state.config.scenario !== "village9") return null;
    const wolves = this.state.players.filter((player) => player.role === ROLES.WEREWOLF);
    const claimant = wolves.find((player) => player.publicClaims.some((claim) => claim.role === ROLES.MEDIUM));
    const actor = claimant ?? wolves.find((player) => player.alive && player.publicClaims.length === 0);
    return this.resolveFakeMediumDecision(actor, claimant, triggeringClaim, "werewolf", forcedDecisionPoint);
  }

  async resolveMadmanMediumDecision(triggeringClaim, forcedDecisionPoint = null) {
    const actor = this.state.players.find((player) => player.role === ROLES.MADMAN && player.alive);
    const claimant = actor?.publicClaims.some((claim) => claim.role === ROLES.MEDIUM) ? actor : null;
    if (!claimant && actor?.publicClaims.length) return null;
    return this.resolveFakeMediumDecision(actor, claimant, triggeringClaim, "madman", forcedDecisionPoint);
  }

  async resolveFakeMediumDecision(actor, claimant, triggeringClaim, kind, forcedDecisionPoint) {
    if (this.state.config.scenario !== "village9" || !actor?.alive) return null;
    const executions = this.executedPlayerIds();
    const published = new Set((claimant?.publicClaims ?? []).flatMap((claim) => claim.results ?? []).map((r) => r.targetId));
    let decisionPoint = forcedDecisionPoint;
    if (!decisionPoint) {
      if (claimant) {
        if (!executions.some((id) => !published.has(id))) return null;
        decisionPoint = "follow_up_publication";
      } else if (triggeringClaim || this.hasPublicMediumClaim()) decisionPoint = "counter_claim";
      else if (executions.length) decisionPoint = "preemptive_first_claim";
      else return null;
    }
    const action = decisionPoint === "follow_up_publication" ? "publish_more"
      : decisionPoint === "preemptive_first_claim" ? "claim_medium" : "counter_claim";
    const candidates = [{ id: action, description: "霊媒師として結果を公開する" }, { id: "stay_silent", description: "何も公開しない" }];
    const { choiceId, fallbackReason, result } = await this.chooseSafeAction(actor, triggeringClaim, candidates, decisionPoint);
    const claim = choiceId === action ? this.registerFabricatedMediumClaim(actor) : null;
    this.addDeveloperLog(`${kind}_medium_decision`, {
      [`${kind}Id`]: actor.id, decisionPoint, candidates: candidates.map((c) => c.id),
      choiceId: claim ? choiceId : "stay_silent", fallbackReason: choiceId !== "stay_silent" && !claim ? "fabrication_impossible" : fallbackReason,
      providerName: result?.providerName ?? getProviderName(this.responseProvider), model: result?.model ?? null,
      reason: typeof result?.reason === "string" ? result.reason : null
    });
    return claim;
  }

  executedPlayerIds() {
    return this.state.voteHistory.map((vote) => vote.executedId).filter(Boolean);
  }

  registerFabricatedMediumClaim(claimant) {
    const oldResults = claimant.publicClaims.filter((claim) => claim.role === ROLES.MEDIUM).flatMap((claim) => claim.results ?? []);
    const published = new Set(oldResults.map((result) => result.targetId));
    const candidates = this.executedPlayerIds().filter((id) => !published.has(id)).map((targetId, order) => {
      const seerResult = this.state.publicInfo
        .filter((info) => info.type === "public_claim" && info.claim?.role === ROLES.SEER)
        .flatMap((info) => info.claim.results ?? []).find((result) => result.targetId === targetId);
      const result = seerResult ? (seerResult.result === "werewolf" ? "not_werewolf" : "werewolf")
        : (this.getPlayer(targetId)?.role === ROLES.WEREWOLF ? "not_werewolf" : "werewolf");
      return { targetId, result, contradictionBlack: Boolean(seerResult && result === "werewolf"), order };
    });
    if (!candidates.length) return null;
    let blackSlots = oldResults.some((result) => result.result === "werewolf") ? 0 : 1;
    for (const item of [...candidates].sort((a, b) => Number(b.contradictionBlack) - Number(a.contradictionBlack) || a.order - b.order)) {
      if (item.result === "werewolf") {
        if (blackSlots) blackSlots -= 1;
        else item.result = "not_werewolf";
      }
    }
    const results = candidates.sort((a, b) => a.order - b.order).map(({ targetId, result }) => ({ targetId, result }));
    const followUp = oldResults.length > 0;
    const lines = results.map(({ targetId, result }) => `${this.getPlayer(targetId).name}は${result === "werewolf" ? "人狼" : "人狼ではない"}`);
    const text = `${claimOpeningFor(claimant, ROLES.MEDIUM, followUp)}${lines.join("、")}${fabricatedMediumSuffixFor(claimant, lines.join("、"))}`;
    const claim = { day: this.state.day, actorId: claimant.id, actorName: claimant.name, role: ROLES.MEDIUM, results };
    this.addPlayerLog(`${claimant.name}: ${text}`);
    this.addPublicInfo({ type: "npc_response", actorId: claimant.id, actorName: claimant.name, text: `${claimant.name}: ${text}` });
    claimant.publicClaims.push(claim);
    this.addPublicInfo({ type: "public_claim", actorId: claimant.id, actorName: claimant.name, text: `${claimant.name}が${publicRoleName(ROLES.MEDIUM)}COをした。`, claim });
    claimant.privateMemory.push({ day: this.state.day, type: "fabricated_medium_claim", results: structuredClone(results) });
    this.addDeveloperLog("public_claim_registered", claim);
    this.addDeveloperLog("fabricated_medium_claim", { claimantId: claimant.id, results });
    this.applyClaimToSuspicion(claim);
    return claim;
  }

  registerFabricatedSeerClaim(claimant, triggeringClaim, isFollowUp, options = {}) {
    // D-031: follow-up publications share the same night budget as
    // every other fabricated result — the claimant's published seer
    // results never exceed the nights that have passed (day - 1).
    if (isFollowUp) {
      const publishedSeerResults = claimant.publicClaims
        .filter((claim) => claim.role === ROLES.SEER)
        .reduce((count, claim) => count + (claim.results?.length ?? 0), 0);
      if (publishedSeerResults >= this.state.day - 1) {
        return null;
      }
    }
    const priorTargets = new Set(claimant.publicClaims.flatMap((claim) => claim.results ?? []).map(({ targetId }) => targetId));
    const newest = triggeringClaim?.results.at(-1);
    const aliveOthers = this.getAlivePlayers().filter((player) => player.id !== claimant.id);
    const fillerExcludedIds = new Set();
    let newestTarget;
    let newestResult;
    if (options.uncontested) {
      newestTarget = aliveOthers.filter((player) => player.role !== ROLES.WEREWOLF && !priorTargets.has(player.id))
        .sort((a, b) => (claimant.suspicionScores[b.id] ?? 0) - (claimant.suspicionScores[a.id] ?? 0) || compareNames(a.name, b.name))[0]
        ?? aliveOthers.filter((player) => player.role !== ROLES.WEREWOLF)
          .sort((a, b) => (claimant.suspicionScores[b.id] ?? 0) - (claimant.suspicionScores[a.id] ?? 0) || compareNames(a.name, b.name))[0];
      newestResult = newestTarget ? "werewolf" : null;
    } else if (!newest) {
      return null;
    } else if (newest.result === "werewolf" && newest.targetId !== claimant.id) {
      newestTarget = this.getPlayer(newest.targetId);
      newestResult = "not_werewolf";
    } else if (newest.result === "werewolf") {
      // D-021: the newest black is on the claimant himself, so the mirrored
      // white would be a self-divination, which a real seer can never
      // produce. The claim shape chosen at the decision point replaces it:
      // accuse blacks the claimant who blacked him; deny publishes white
      // results only and never mentions the accuser or the claimant.
      const accuser = triggeringClaim.actorId ? this.getPlayer(triggeringClaim.actorId) : null;
      const accuseAvailable = Boolean(accuser?.alive) && !(options.werewolf && accuser.role === ROLES.WEREWOLF);
      if (options.claimShape === "accuse" && accuseAvailable) {
        newestTarget = accuser;
        newestResult = "werewolf";
      } else if (isFollowUp) {
        newestTarget = aliveOthers
          .filter((player) => player.id !== accuser?.id && !priorTargets.has(player.id))
          .sort((a, b) => compareNames(a.name, b.name))[0];
        newestResult = newestTarget ? "not_werewolf" : null;
      } else if (accuser) {
        fillerExcludedIds.add(accuser.id);
      }
    } else {
      const eligible = (player) => player.id !== newest.targetId && (!options.werewolf || player.role !== ROLES.WEREWOLF);
      newestTarget = aliveOthers.filter((player) => eligible(player) && !priorTargets.has(player.id))
        .sort((a, b) => (claimant.suspicionScores[b.id] ?? 0) - (claimant.suspicionScores[a.id] ?? 0) || compareNames(a.name, b.name))[0]
        ?? aliveOthers.filter(eligible)
          .sort((a, b) => (claimant.suspicionScores[b.id] ?? 0) - (claimant.suspicionScores[a.id] ?? 0) || compareNames(a.name, b.name))[0];
      newestResult = "werewolf";
    }
    const results = newestTarget?.alive ? [{ targetId: newestTarget.id, result: newestResult }] : [];
    if (!isFollowUp) {
      const needed = Math.max(0, this.state.day - 1 - results.length);
      const used = new Set(results.map(({ targetId }) => targetId));
      results.unshift(...this.state.players.filter((player) => player.id !== claimant.id && !used.has(player.id) && !fillerExcludedIds.has(player.id)).sort((a, b) => compareNames(a.name, b.name)).slice(0, needed)
        .map((player) => ({ targetId: player.id, result: "not_werewolf" })));
    }
    if (results.length === 0) return null;
    const resultLines = results.map(({ targetId, result }) => `${this.getPlayer(targetId).name}は${result === "werewolf" ? "人狼判定" : "人狼ではない判定"}`);
    const text = isFollowUp
      ? `${claimOpeningFor(claimant, ROLES.SEER, true)}${resultLines.join("、")}${claimResultEndingFor(claimant)}。`
      : `${claimOpeningFor(claimant, ROLES.SEER)}${resultLines.join("、")}${claimResultEndingFor(claimant)}。${seerClaimClosingFor(claimant)}`;
    const claim = { day: this.state.day, actorId: claimant.id, actorName: claimant.name, role: ROLES.SEER, results };
    this.addPlayerLog(`${claimant.name}: ${text}`);
    this.addPublicInfo({ type: "npc_response", actorId: claimant.id, actorName: claimant.name, text: `${claimant.name}: ${text}` });
    claimant.publicClaims.push(claim);
    this.addPublicInfo({ type: "public_claim", actorId: claimant.id, actorName: claimant.name, text: `${claimant.name}が${publicRoleName(ROLES.SEER)}COをした。`, claim });
    claimant.privateMemory.push({ day: this.state.day, type: "fabricated_seer_claim", results: structuredClone(results) });
    this.addDeveloperLog("public_claim_registered", claim);
    this.addDeveloperLog("fabricated_seer_claim", {
      claimantId: claimant.id,
      ...(claimant.role === ROLES.MADMAN ? { madmanId: claimant.id } : { werewolfId: claimant.id }),
      results
    });
    this.applyClaimToSuspicion(claim);
    return claim;
  }

  registerRescueClaim(player, { announce = true } = {}) {
    const built = buildRescueClaim(player, this.state);
    if (!built) {
      return null;
    }

    // The "just before the vote" narration belongs to the vote-time rescue
    // claim (D-015) only. The genuine knight's counter-claim reuses this
    // registration during day discussion, where the vote framing is wrong
    // (playtest 33); it announces like every other day-start claim, with
    // the claim line alone.
    if (announce) {
      this.addPlayerLog(`投票が固まる直前、${player.name}が名乗り出た。`);
    }
    this.addPlayerLog(`${player.name}: ${built.text}`);
    this.addPublicInfo({
      type: "npc_response",
      actorId: player.id,
      actorName: player.name,
      text: `${player.name}: ${built.text}`
    });
    player.publicClaims.push(built.publicClaim);
    this.addPublicInfo({
      type: "public_claim",
      actorId: player.id,
      actorName: player.name,
      text: `${player.name}が${publicRoleName(built.publicClaim.role)}COをした。`,
      claim: built.publicClaim
    });
    player.privateMemory.push({
      day: this.state.day,
      type: "rescue_claim",
      response: built.text
    });
    this.addDeveloperLog("public_claim_registered", built.publicClaim);
    this.addDeveloperLog("rescue_claim", {
      playerId: player.id,
      playerName: player.name,
      role: player.role,
      day: this.state.day
    });
    this.applyClaimToSuspicion(built.publicClaim);
    return built.publicClaim;
  }

  // A public claim is believed by default (D-015): it lowers suspicion of
  // the claimant and shifts suspicion according to any published seer
  // results. A seer claim made while another seer claim is already public
  // is contested instead: both claimants become more suspicious and the
  // results count for less.
  applyClaimToSuspicion(claim) {
    const rivalSeerClaimantIds = (claim.role === ROLES.SEER || claim.role === ROLES.KNIGHT || claim.role === ROLES.MEDIUM)
      ? [...new Set(
        this.state.publicInfo
          .filter((info) => info.type === "public_claim" && info.claim?.role === claim.role && info.actorId !== claim.actorId)
          .map((info) => info.actorId)
      )]
      : [];
    const contested = rivalSeerClaimantIds.length > 0;
    // D-040: the later a claim arrives, the more it is doubted. The first
    // claimant keeps the -3 bonus; each later claimant is charged +2 per
    // claimant already public, and existing claimants are never charged
    // again when a new rival appears. (The previous scheme charged every
    // existing rival +2 on each new claim, which made the second claimant
    // the most suspected of three regardless of content — playtest 34.)
    // D-041: the order charge applies only to an actor's first claim of
    // the role. Follow-up publications are free, so publishing results
    // never costs suspicion and staying silent never gains it (the
    // genuine seer publishes every morning by engine rule, while fakes
    // could choose silence and let the genuine claimant accumulate
    // charges alone).
    const isFollowUp = this.state.publicInfo.some((info) => info.type === "public_claim"
      && info.actorId === claim.actorId && info.claim?.role === claim.role && info.claim !== claim);
    const claimantDelta = isFollowUp ? 0 : contested ? 2 * rivalSeerClaimantIds.length : -3;
    const resultStrength = contested ? 2 : 4;

    const applyDelta = (npc, targetId, delta) => {
      npc.suspicionScores[targetId] = (npc.suspicionScores[targetId] ?? 0) + delta;
    };

    // D-038 ledger: every applied seer-result shift is recorded with its
    // exact per-observer deltas, so a later rivalry can cancel it exactly.
    this.state.claimResultEffects ??= [];
    const appliedResults = new Map();

    for (const npc of this.getAlivePlayers()) {
      if (npc.id === claim.actorId) {
        continue;
      }
      applyDelta(npc, claim.actorId, claimantDelta);
      for (const { targetId, result } of claim.role === ROLES.SEER ? (claim.results ?? []) : []) {
        if (targetId === npc.id) {
          continue;
        }
        // D-038: a result aimed at a rival claimant of the same role
        // restates the rivalry itself and carries no new information,
        // so it never moves suspicion (the claimant charge above is
        // how the rivalry is priced).
        if (rivalSeerClaimantIds.includes(targetId)) {
          continue;
        }
        // D-037: the result's weight depends on the observer's trust
        // in seer results; every other claim effect stays uniform.
        const strength = claimResultStrengthFor(npc, contested);
        const delta = result === "werewolf" ? strength : -strength;
        applyDelta(npc, targetId, delta);
        const key = `${targetId}|${result}`;
        const entry = appliedResults.get(key) ?? { targetId, result, deltas: {} };
        entry.deltas[npc.id] = delta;
        appliedResults.set(key, entry);
      }
    }

    for (const { targetId, result, deltas } of appliedResults.values()) {
      this.state.claimResultEffects.push({ actorId: claim.actorId, role: claim.role, targetId, result, deltas, reversed: false });
    }

    this.addDeveloperLog("claim_suspicion_applied", {
      actorId: claim.actorId,
      role: claim.role,
      contested,
      followUp: isFollowUp,
      claimantDelta,
      resultStrength,
      trustStrengths: claimResultStrengthTable(contested)
    });

    // D-038: when this claim puts its actor into a rivalry, results the
    // rivals published on the actor back when the actor was still an
    // unclaimed gray are re-read as rivalry statements and cancelled.
    // The trigger is a public event (the actor's own claim), never a
    // hidden truth; votes and waves already resolved keep their outcome.
    if (contested) {
      for (const entry of this.state.claimResultEffects) {
        if (entry.reversed || entry.role !== claim.role || entry.targetId !== claim.actorId || !rivalSeerClaimantIds.includes(entry.actorId)) {
          continue;
        }
        entry.reversed = true;
        for (const [observerId, delta] of Object.entries(entry.deltas)) {
          const observer = this.state.players.find((player) => player.id === observerId);
          if (observer) {
            observer.suspicionScores[entry.targetId] = (observer.suspicionScores[entry.targetId] ?? 0) - delta;
          }
        }
        this.addDeveloperLog("claim_result_reversed", {
          actorId: entry.actorId,
          targetId: entry.targetId,
          result: entry.result,
          reversedBy: claim.actorId,
          deltas: entry.deltas
        });
      }
    }

    this.applyClaimContradictions(claim);
  }

  applyClaimContradictions(claim) {
    for (const { targetId } of claim.results ?? []) {
      const entries = [];
      for (const player of this.state.players) for (const publicClaim of player.publicClaims) {
        if (publicClaim.role !== ROLES.SEER && publicClaim.role !== ROLES.MEDIUM) continue;
        const result = (publicClaim.results ?? []).find((item) => item.targetId === targetId)?.result;
        if (result && !entries.some((entry) => entry.claimantId === publicClaim.actorId)) entries.push({ claimantId: publicClaim.actorId, result, role: publicClaim.role });
      }
      if (!entries.some((entry) => entry.role === ROLES.MEDIUM) || new Set(entries.map((entry) => entry.result)).size < 2) continue;
      const record = (this.state.claimContradictions[targetId] ??= { involvedClaimantIds: [], chargedClaimantIds: [], announced: false });
      record.involvedClaimantIds = [...new Set([...record.involvedClaimantIds, ...entries.map((entry) => entry.claimantId)])];
      const charged = [];
      for (const entry of entries) {
        if (record.chargedClaimantIds.includes(entry.claimantId)) continue;
        record.chargedClaimantIds.push(entry.claimantId);
        const claimant = this.getPlayer(entry.claimantId);
        if (!claimant?.alive) continue;
        charged.push(entry.claimantId);
        for (const observer of this.getAlivePlayers()) if (observer.id !== entry.claimantId) {
          observer.suspicionScores[entry.claimantId] = (observer.suspicionScores[entry.claimantId] ?? 0) + 4;
        }
      }
      if (!record.announced) {
        const first = entries[0]; const other = entries.find((entry) => entry.result !== first.result);
        const target = this.getPlayer(targetId);
        this.addPlayerLog(`${target?.name ?? targetId}について、${this.getPlayer(first.claimantId)?.name}の結果「${first.result === "werewolf" ? "人狼" : "人狼ではない"}」と${this.getPlayer(other.claimantId)?.name}の結果「${other.result === "werewolf" ? "人狼" : "人狼ではない"}」が食い違っている。`);
        record.announced = true;
      }
      this.addDeveloperLog("claim_contradiction", { targetId, claimants: entries, chargedClaimantIds: charged });
    }
  }

  devForceSilenceLine() {
    this.state.devForceSilenceNextMorning = true;
    return { armed: true };
  }

  emitClaimSilenceLine(player) {
    const text = "白を引いたが、結果は伏せる。自分の白が噛まれるのを防ぎたい。";
    this.addPlayerLog(`${player.name}: ${text}`);
    this.addPublicInfo({ type: "npc_response", actorId: player.id, actorName: player.name, text: `${player.name}: ${text}` });
    if (!player.publicClaims.some((claim) => claim.role === ROLES.SEER)) {
      const claim = { day: this.state.day, actorId: player.id, actorName: player.name, role: ROLES.SEER, results: [] };
      player.publicClaims.push(claim);
      this.addPublicInfo({ type: "public_claim", actorId: player.id, actorName: player.name, text: `${player.name}が${publicRoleName(ROLES.SEER)}COをした。`, claim });
      this.addDeveloperLog("public_claim_registered", claim);
      this.applyClaimToSuspicion(claim);
    }
  }

  emitProactiveSeerClaim() {
    if (this.state.devForceSilenceNextMorning) {
      this.state.devForceSilenceNextMorning = false;
      const claimant = this.state.players.find((player) => player.alive && player.publicClaims.some((claim) => claim.role === ROLES.SEER))
        ?? this.state.players.find((player) => player.alive && player.role === ROLES.SEER);
      if (claimant) this.emitClaimSilenceLine(claimant);
      return null;
    }
    const seer = this.state.players.find((player) => player.role === ROLES.SEER && player.alive);
    if (!seer) {
      return null;
    }

    const claim = buildProactiveSeerClaim(seer, this.state);
    if (!claim) {
      return null;
    }

    // D-048: the genuine seer occasionally withholds a morning result
    // (user choice 2026-12-26), judged from the board rather than a
    // flat rate: never with a black result in hand (there is someone
    // to execute), never while a rival seer claimant is public
    // (credibility must be defended), and only with 5% probability on
    // a white-only morning. A silent morning is then suspicious but
    // no longer proof of a fake. Unpublished results accumulate and
    // are announced together the next morning.
    const hasBlack = claim.publicClaim.results.some((result) => result.result === "werewolf");
    const rivalClaimant = this.state.players.some((player) => player.id !== seer.id
      && player.publicClaims.some((publicClaim) => publicClaim.role === ROLES.SEER));
    if (!hasBlack && !rivalClaimant && this.state.rng.next() < 0.05) {
      this.addDeveloperLog("genuine_seer_silence", { seerId: seer.id, day: this.state.day });
      if (seer.publicClaims.some((c) => c.role === ROLES.SEER)) this.emitClaimSilenceLine(seer);
      return null;
    }

    this.addPlayerLog(`${seer.name}: ${claim.text}`);
    this.addPublicInfo({
      type: "npc_response",
      actorId: seer.id,
      actorName: seer.name,
      text: `${seer.name}: ${claim.text}`
    });
    seer.privateMemory.push({
      day: this.state.day,
      type: "proactive_claim",
      response: claim.text
    });

    seer.publicClaims.push(claim.publicClaim);
    this.addPublicInfo({
      type: "public_claim",
      actorId: seer.id,
      actorName: seer.name,
      text: `${seer.name}が${publicRoleName(claim.publicClaim.role)}COをした。`,
      claim: claim.publicClaim
    });
    this.addDeveloperLog("public_claim_registered", claim.publicClaim);
    this.addDeveloperLog("proactive_seer_claim", {
      seerId: seer.id,
      seerName: seer.name,
      results: claim.publicClaim.results,
      evidenceUsed: claim.evidenceUsed
    });
    this.applyClaimToSuspicion(claim.publicClaim);

    return claim.publicClaim;
  }

  // D-023: the medium's proactive publication is gated on a decisive
  // situation — an executed player who had been blacked by a public seer
  // claim (registered no later than the execution day) while the medium
  // still holds that result unpublished. A white result then exposes the
  // claiming "seer" as fake; a black result corroborates the claim.
  decisiveMediumTrigger(medium) {
    const claimedTargetIds = new Set(medium.publicClaims.flatMap((claim) => claim.results ?? []).map(({ targetId }) => targetId));
    const freshResults = medium.knownInfo.filter((info) => info.type === "medium_result" && !claimedTargetIds.has(info.targetId));
    for (const result of freshResults) {
      const seerClaim = this.state.players.flatMap((player) => player.publicClaims)
        .find((claim) => claim.role === ROLES.SEER && claim.day <= result.day
          && (claim.results ?? []).some((entry) => entry.targetId === result.targetId && entry.result === "werewolf"));
      if (seerClaim) return { result, seerClaim };
    }
    return null;
  }

  async resolveMediumClaimDecision() {
    if (this.state.config.scenario !== "village9") return null;
    const medium = this.state.players.find((player) => player.role === ROLES.MEDIUM && player.alive);
    if (!medium) return null;
    const trigger = this.decisiveMediumTrigger(medium);
    if (!trigger) return null;
    const candidates = [
      { id: "claim_medium", description: "霊媒師としてCOし、未公開の霊媒結果を公開する" },
      { id: "stay_silent", description: "何も公開しない" }
    ];
    const { choiceId, fallbackReason, result } = await this.chooseSafeAction(medium, trigger.seerClaim, candidates, "medium_proactive_claim");
    this.addDeveloperLog("medium_claim_decision", {
      mediumId: medium.id, decisionPoint: "medium_proactive_claim",
      candidates: candidates.map(({ id }) => id), choiceId, fallbackReason,
      providerName: result?.providerName ?? getProviderName(this.responseProvider),
      model: result?.model ?? null, reason: typeof result?.reason === "string" ? result.reason : null
    });
    if (choiceId !== "claim_medium") return null;
    return this.emitProactiveMediumClaim();
  }

  emitProactiveMediumClaim() {
    const medium = this.state.players.find((player) => player.role === ROLES.MEDIUM && player.alive);
    if (!medium) {
      return null;
    }

    const claim = buildProactiveMediumClaim(medium, this.state);
    if (!claim) {
      return null;
    }

    this.addPlayerLog(`${medium.name}: ${claim.text}`);
    this.addPublicInfo({
      type: "npc_response",
      actorId: medium.id,
      actorName: medium.name,
      text: `${medium.name}: ${claim.text}`
    });
    medium.privateMemory.push({
      day: this.state.day,
      type: "proactive_claim",
      response: claim.text
    });

    medium.publicClaims.push(claim.publicClaim);
    this.addPublicInfo({
      type: "public_claim",
      actorId: medium.id,
      actorName: medium.name,
      text: `${medium.name}が${publicRoleName(claim.publicClaim.role)}COをした。`,
      claim: claim.publicClaim
    });
    this.addDeveloperLog("public_claim_registered", claim.publicClaim);
    this.addDeveloperLog("proactive_medium_claim", {
      mediumId: medium.id,
      mediumName: medium.name,
      results: claim.publicClaim.results,
      evidenceUsed: claim.evidenceUsed
    });
    this.applyClaimToSuspicion(claim.publicClaim);

    return claim.publicClaim;
  }

  runSeerAction() {
    const seer = this.state.players.find((player) => player.role === ROLES.SEER && player.alive);
    if (!seer) {
      this.addDeveloperLog("seer_action", {
        skipped: true,
        reason: "seer_dead_or_missing"
      });
      return null;
    }

    const alreadyChecked = new Set(
      seer.knownInfo
        .filter((info) => info.type === "seer_result")
        .map((info) => info.targetId)
    );
    const candidates = this.getAlivePlayers()
      .filter((player) => player.id !== seer.id)
      .filter((player) => !alreadyChecked.has(player.id));

    if (!candidates.length) {
      this.addDeveloperLog("seer_action", {
        skipped: true,
        reason: "no_valid_target"
      });
      return null;
    }

    const target = candidates
      .map((candidate) => ({
        candidate,
        score: seer.suspicionScores[candidate.id] ?? 0
      }))
      .sort((a, b) => b.score - a.score || compareNames(a.candidate.name, b.candidate.name))[0].candidate;

    const result = target.role === ROLES.WEREWOLF ? "werewolf" : "not_werewolf";
    seer.knownInfo.push({
      day: this.state.day,
      type: "seer_result",
      visibility: "private",
      shareable: false,
      targetId: target.id,
      targetName: target.name,
      result,
      text: `占い結果: ${target.name}は${result === "werewolf" ? "人狼" : "人狼ではない"}。`
    });
    seer.privateMemory.push({
      day: this.state.day,
      type: "seer_action",
      targetId: target.id,
      result
    });
    seer.suspicionScores[target.id] = result === "werewolf" ? 8 : -2;

    this.addDeveloperLog("seer_action", {
      seerId: seer.id,
      seerName: seer.name,
      targetId: target.id,
      targetName: target.name,
      result,
      publicInfoAdded: false,
      savedTo: "seer.knownInfo"
    });

    return {
      seerId: seer.id,
      targetId: target.id,
      result
    };
  }

  runKnightAction() {
    const knight = this.state.players.find((player) => player.role === ROLES.KNIGHT && player.alive);
    if (!knight) {
      this.addDeveloperLog("knight_action", { skipped: true, reason: "knight_dead_or_missing" });
      return null;
    }
    const candidates = this.getAlivePlayers().filter((player) => player.id !== knight.id);
    if (!candidates.length) return null;
    const publicSeer = this.state.publicInfo
      .filter((info) => info.type === "public_claim" && info.claim?.role === ROLES.SEER)
      .map((info) => this.getPlayer(info.actorId))
      .find((player) => player?.alive && player.id !== knight.id);
    const ordered = candidates
      .map((candidate) => ({ candidate, score: knight.suspicionScores[candidate.id] ?? 0 }))
      .sort((a, b) => a.score - b.score || compareNames(a.candidate.name, b.candidate.name))
      .map(({ candidate }) => candidate);
    if (publicSeer) {
      ordered.splice(ordered.indexOf(publicSeer), 1);
      ordered.unshift(publicSeer);
    }
    const previous = [...knight.privateMemory].reverse().find((info) => info.type === "knight_action");
    const target = ordered.find((candidate) => candidate.id !== previous?.targetId) ?? ordered[0];
    knight.privateMemory.push({ day: this.state.day, type: "knight_action", targetId: target.id });
    knight.knownInfo.push({ day: this.state.day, type: "knight_guard", visibility: "private", shareable: false, targetId: target.id, targetName: target.name, text: `護衛記録: ${target.name}を守った。` });
    this.addDeveloperLog("knight_action", { knightId: knight.id, targetId: target.id, targetName: target.name });
    return { knightId: knight.id, targetId: target.id };
  }

  recordMediumResults(executed) {
    for (const medium of this.state.players.filter((player) => player.role === ROLES.MEDIUM && player.alive)) {
      const result = executed.role === ROLES.WEREWOLF ? "werewolf" : "not_werewolf";
      medium.knownInfo.push({ day: this.state.day, type: "medium_result", visibility: "private", shareable: false, targetId: executed.id, targetName: executed.name, result, text: `霊媒結果: ${executed.name}は${result === "werewolf" ? "人狼" : "人狼ではない"}。` });
      this.addDeveloperLog("medium_result", { mediumId: medium.id, targetId: executed.id, result });
    }
  }

  // D-022: on a night when a knight claim is public, the acting werewolf
  // chooses whether to attack a knight claimant or attack as usual. The
  // request carries public claims only (never the night's guard target);
  // any provider failure falls back to the usual targeting rule.
  async resolveWerewolfAttackDecision() {
    if (this.state.config.scenario !== "village9") return null;
    const werewolf = this.state.players.find((player) => player.role === ROLES.WEREWOLF && player.alive);
    if (!werewolf) return null;
    const knightClaims = this.state.publicInfo.filter((info) => info.type === "public_claim" && info.claim?.role === ROLES.KNIGHT);
    const claimantIds = [];
    for (const info of knightClaims) {
      if (!claimantIds.includes(info.actorId)) claimantIds.push(info.actorId);
    }
    const claimants = claimantIds
      .map((id) => this.getPlayer(id))
      .filter((player) => player?.alive && player.id !== werewolf.id && player.role !== ROLES.WEREWOLF);
    if (!claimants.length) return null;
    const candidates = [
      ...claimants.map((player) => ({ id: `attack_knight_${player.id}`, description: `騎士COしている${player.name}を襲撃する` })),
      { id: "attack_as_usual", description: "騎士COの相手は狙わず、いつも通りの基準で襲撃する" }
    ];
    const triggeringClaim = knightClaims.find((info) => info.actorId === claimants[0].id)?.claim ?? null;
    const { choiceId, fallbackReason, result } = await this.chooseSafeAction(werewolf, triggeringClaim, candidates, "night_attack_target");
    const chosen = claimants.find((player) => `attack_knight_${player.id}` === choiceId) ?? null;
    this.addDeveloperLog("werewolf_attack_decision", {
      werewolfId: werewolf.id, decisionPoint: "night_attack_target",
      candidates: candidates.map(({ id }) => id),
      choiceId: chosen ? choiceId : "attack_as_usual",
      fallbackReason, providerName: result?.providerName ?? getProviderName(this.responseProvider),
      model: result?.model ?? null, reason: typeof result?.reason === "string" ? result.reason : null,
      targetId: chosen?.id ?? null
    });
    return chosen?.id ?? null;
  }

  runWerewolfAttack(guardedTargetId = null, decidedTargetId = null) {
    const werewolves = this.state.players.filter((player) => player.role === ROLES.WEREWOLF && player.alive);
    if (!werewolves.length) {
      this.addDeveloperLog("werewolf_attack", {
        skipped: true,
        reason: "no_alive_werewolf"
      });
      return null;
    }

    const werewolf = werewolves[0];
    // Werewolves are never attack targets on any path: not the acting
    // wolf himself and not his partner.
    const candidates = this.getAlivePlayers().filter((player) => player.role !== ROLES.WEREWOLF);
    if (!candidates.length) {
      this.addDeveloperLog("werewolf_attack", {
        skipped: true,
        reason: "no_valid_target"
      });
      return null;
    }

    const publicSeerClaim = this.state.publicInfo.find((info) => info.type === "public_claim" && info.claim?.role === ROLES.SEER);
    // The claimed-seer branch must stay inside the candidate set: when
    // the first public seer claim belongs to a werewolf (his own fake
    // claim, playtest 30), it is not a target and the fallback applies.
    const claimedSeer = publicSeerClaim ? candidates.find((player) => player.id === publicSeerClaim.actorId) ?? null : null;
    const decidedTarget = decidedTargetId ? candidates.find((player) => player.id === decidedTargetId) : null;
    const target = decidedTarget ?? (claimedSeer?.alive
      ? claimedSeer
      : candidates
        .map((candidate) => ({
          candidate,
          score: werewolf.suspicionScores[candidate.id] ?? 0
        }))
        .sort((a, b) => a.score - b.score || compareNames(a.candidate.name, b.candidate.name))[0].candidate);

    if (target.id === guardedTargetId) {
      this.addPlayerLog("夜が明けました。昨夜の犠牲者はいませんでした。");
      this.addPublicInfo({ type: "night_no_death", text: "昨夜の犠牲者はいなかった。" });
      this.addDeveloperLog("werewolf_attack", { werewolfId: werewolf.id, targetId: target.id, guarded: true, ...(decidedTarget ? { reason: "attacked_public_knight_claim" } : {}) });
      return { werewolfId: werewolf.id, prevented: true };
    }
    // The reason must be decided before the kill: afterwards the claimed
    // seer is dead, and a seer kill can no longer be told apart from a
    // lowest-suspicion kill in the developer log.
    const reason = decidedTarget
      ? "attacked_public_knight_claim"
      : claimedSeer?.alive && target.id === claimedSeer.id
        ? "attacked_public_seer_claim"
        : "lowest_suspicion_target_to_keep_suspects_alive";
    this.killPlayer(target.id, "werewolf_attack");
    this.addPlayerLog(`夜が明けました。${target.name}が無残な姿で発見されました。`);
    this.addPublicInfo({
      type: "night_death",
      targetId: target.id,
      targetName: target.name,
      text: `${target.name}が夜に死亡した。`
    });
    this.emitFinalWords(target, "werewolf_attack");
    this.addDeveloperLog("werewolf_attack", {
      werewolfId: werewolf.id,
      werewolfName: werewolf.name,
      targetId: target.id,
      targetName: target.name,
      targetRole: target.role,
      reason
    });

    return {
      werewolfId: werewolf.id,
      targetId: target.id
    };
  }

  // D-044: deterministic per-character final words. The line is chosen from
  // cast data only (never from the hidden role), so it cannot leak whether
  // the dying NPC was a genuine claimant, a fake, or a wolf. A public
  // claimant uses the claimed variant; everyone else rotates through the
  // execution variants by day and cast number, without consuming the rng.
  emitFinalWords(player, cause) {
    const words = player.finalWords;
    if (!words) return null;
    let line;
    let variant;
    if (cause === "werewolf_attack") {
      line = words.attack;
      variant = "attack";
    } else if (player.publicClaims.length > 0) {
      line = words.claimed;
      variant = "claimed";
    } else {
      const castNumber = Number(player.id.replace("npc", "")) || 0;
      const index = (this.state.day + castNumber) % words.execution.length;
      line = words.execution[index];
      variant = `execution_${index + 1}`;
    }
    if (!line) return null;
    const text = `${player.name}: ${line}`;
    this.addPlayerLog(text);
    this.addPublicInfo({ type: "final_words", actorId: player.id, actorName: player.name, deathCause: cause, text });
    this.addDeveloperLog("final_words", { playerId: player.id, playerName: player.name, deathCause: cause, variant, text: line });
    return line;
  }

  killPlayer(playerId, cause) {
    const player = this.getPlayer(playerId);
    if (!player || !player.alive) {
      throw new Error(`Cannot kill invalid or dead player: ${playerId}`);
    }

    player.alive = false;
    this.state.alivePlayers = this.state.alivePlayers.filter((id) => id !== playerId);
    this.state.deadPlayers.push(playerId);
    player.privateMemory.push({
      day: this.state.day,
      type: "death",
      cause
    });
  }

  checkWin(source) {
    const alive = this.getAlivePlayers();
    const werewolfCount = alive.filter((player) => player.team === TEAMS.WEREWOLF).length;
    const villageCount = alive.filter((player) => player.team === TEAMS.VILLAGE).length;
    let winner = null;

    if (werewolfCount === 0) {
      winner = TEAMS.VILLAGE;
    } else if (werewolfCount >= villageCount) {
      winner = TEAMS.WEREWOLF;
    }

    this.addDeveloperLog("win_check", {
      source,
      werewolfCount,
      villageCount,
      winner
    });

    if (winner) {
      this.state.winner = winner;
      const label = publicTeamName(winner);
      this.addPlayerLog(`勝敗結果: ${label}の勝利です。`);
      this.addPublicInfo({
        type: "winner",
        winner,
        text: `${label}が勝利した。`
      });
    }

    return winner;
  }

  createDeveloperSnapshot() {
    return structuredClone({
      day: this.state.day,
      phase: this.state.phase,
      alivePlayers: this.state.alivePlayers,
      deadPlayers: this.state.deadPlayers,
      winner: this.state.winner,
      players: this.state.players.map((player) => ({
        id: player.id,
        name: player.name,
        role: player.role,
        team: player.team,
        alive: player.alive,
        knownInfo: player.knownInfo,
        hiddenInfo: player.hiddenInfo,
        suspicionScores: player.suspicionScores,
        publicClaims: player.publicClaims,
        privateMemory: player.privateMemory,
        voteHistory: player.voteHistory,
        conversationPolicy: player.conversationPolicy
      }))
    });
  }

  getDeveloperSnapshot() {
    return this.createDeveloperSnapshot();
  }

  getDeveloperDiagnostics(options = {}) {
    let logCursor = Number.isInteger(options.logCursor) ? options.logCursor : 0;
    if (logCursor < 0) logCursor = 0;
    if (logCursor > this.state.developerLog.length) logCursor = this.state.developerLog.length;

    const entries = this.state.developerLog.slice(logCursor);

    return {
      snapshot: this.createDeveloperSnapshot(),
      developerLogEntries: structuredClone(entries),
      nextLogCursor: this.state.developerLog.length
    };
  }

  getPublicSnapshot() {
    return {
      day: this.state.day,
      phase: this.state.phase,
      alivePlayers: [...this.state.alivePlayers],
      deadPlayers: [...this.state.deadPlayers],
      winner: this.state.winner,
      players: this.state.players.map((player) => ({
        id: player.id,
        name: player.name,
        aliases: [...(player.aliases ?? [])],
        alive: player.alive,
        personality: player.personality,
        speechStyle: player.speechStyle,
        publicClaims: player.publicClaims.map((claim) => ({
          day: claim.day,
          actorId: claim.actorId,
          actorName: claim.actorName,
          role: claim.role,
          results: claim.results
        })),
        voteHistory: player.voteHistory.map((vote) => ({
          day: vote.day,
          targetId: vote.targetId,
          reasonPublic: vote.reasonPublic
        }))
      })),
      publicInfo: this.state.publicInfo.map((info) => ({ ...info })),
      voteHistory: this.state.voteHistory.map((round) => ({
        day: round.day,
        votes: round.votes.map((vote) => ({
          voterId: vote.voterId,
          voterName: vote.voterName,
          targetId: vote.targetId,
          targetName: vote.targetName,
          reasonPublic: vote.reasonPublic
        })),
        executedId: round.executedId,
        tie: round.tie
      })),
      playerLog: this.state.playerLog.map((entry) => ({ ...entry }))
    };
  }

  formatPlayerLog(fromIndex = 0) {
    return this.state.playerLog.slice(fromIndex).map((entry) => {
      return `[Day ${entry.day} / ${entry.phase}] ${entry.message}`;
    }).join("\n");
  }

  formatDeveloperLog(options = {}) {
    const entries = options.last
      ? this.state.developerLog.slice(-options.last)
      : this.state.developerLog;

    return entries.map((entry, index) => {
      return [
        `#${index + 1} [Day ${entry.day} / ${entry.phase}] ${entry.kind}`,
        JSON.stringify(entry.detail, null, 2)
      ].join("\n");
    }).join("\n\n");
  }
}

const NPC_AUTHORITY_READ_FIELDS = Object.freeze([
  "schemaVersion", "gameSessionId", "triggerRequestId", "originatingInputRecordId"
]);
const NPC_AUTHORITY_COMMIT_FIELDS = Object.freeze([
  "schemaVersion", "gameSessionId", "expectedStateVersion", "preparedReaction",
  "coordinatorRoot", "preCommitReferenceContext"
]);

function reconstructNpcAuthorityReadInput(value) {
  assertNpcAuthorityExact(value, NPC_AUTHORITY_READ_FIELDS, "invalid_npc_structured_authority_input");
  if (value.schemaVersion !== 1) throw npcAuthorityInvariant("invalid_npc_structured_authority_input");
  for (const field of ["gameSessionId", "triggerRequestId", "originatingInputRecordId"]) assertNpcAuthorityId(value[field], "invalid_npc_structured_authority_input");
  return structuredClone(value);
}

function reconstructNpcAuthorityCommitInput(value) {
  assertNpcAuthorityExact(value, NPC_AUTHORITY_COMMIT_FIELDS, "invalid_npc_structured_commit_input");
  if (value.schemaVersion !== 1) throw npcAuthorityInvariant("invalid_npc_structured_commit_input");
  assertNpcAuthorityId(value.gameSessionId, "invalid_npc_structured_commit_input");
  if (!Number.isSafeInteger(value.expectedStateVersion) || value.expectedStateVersion < 0) throw npcAuthorityInvariant("invalid_npc_structured_commit_input");
  for (const field of ["preparedReaction", "coordinatorRoot", "preCommitReferenceContext"]) assertNpcAuthorityPlainData(value[field], "invalid_npc_structured_commit_input");
  return structuredClone(value);
}

function resolveNpcStructuredTrigger(state, request) {
  const conversation = state.conversation;
  const results = conversation.commitResults.filter((result) => result.commitType === "player_conversation" && result.requestId === request.triggerRequestId);
  const records = conversation.idempotencyRecords.filter((record) => record.requestId === request.triggerRequestId);
  const inputs = conversation.inputRecords.filter((input) => input.inputRecordId === request.originatingInputRecordId);
  if (results.length !== 1 || records.length !== 1 || inputs.length !== 1) throw npcAuthorityInvariant("invalid_npc_structured_trigger_graph");
  const [result] = results, [record] = records, [input] = inputs;
  if (result.inputRecordId !== input.inputRecordId || result.requestId !== input.requestId
    || result.correlationId !== input.correlationId || record.requestFingerprint !== result.requestFingerprint
    || canonicalJson(record.result) !== canonicalJson(result)) throw npcAuthorityInvariant("invalid_npc_structured_trigger_graph");
  const acts = conversation.acceptedSpeechActs.filter((act) => act.requestId === result.requestId && act.inputRecordId === input.inputRecordId);
  const questions = acts.filter((act) => act.type === "accepted_question" && typeof act.targetId === "string");
  const targetIds = [...new Set(questions.map((act) => act.targetId))];
  if (questions.length !== 1 || targetIds.length !== 1) throw npcAuthorityInvariant("invalid_npc_structured_trigger_graph");
  const targetNpcId = targetIds[0];
  const events = result.createdEventIds.map((eventId) => {
    const matches = conversation.events.filter((event) => event.eventId === eventId);
    if (matches.length !== 1) throw npcAuthorityInvariant("invalid_npc_structured_trigger_graph");
    return matches[0];
  });
  const questionEvent = events.filter((event) => event.eventType === "public_question_recorded"
    && event.targetId === targetNpcId && event.source?.inputRecordId === input.inputRecordId
    && event.source?.requestId === result.requestId);
  if (questionEvent.length !== 1) throw npcAuthorityInvariant("invalid_npc_structured_trigger_graph");
  return { result, input, events, targetNpcId, acceptedQuestion: questions[0] };
}

function isNpcStructuredTriggerCurrentlyApplicable(state, trigger) {
  const question = trigger.acceptedQuestion;
  return trigger.input.turnId === state.turnId
    && trigger.result.preconditionStateVersion === trigger.input.capturedStateVersion
    && trigger.result.resultingStateVersion === state.stateVersion
    && state.phase === "player_question"
    && question.acceptedTurnId === state.turnId
    && question.acceptedStateVersion === trigger.result.preconditionStateVersion
    && typeof question.acceptedPhase === "string"
    && trigger.events.every((event) => event.turnId === state.turnId
      && event.stateVersion === state.stateVersion && event.occurredPhase === question.acceptedPhase)
    && state.players.some((player) => player.id === trigger.targetNpcId);
}

function resolveNpcStructuredCommittedReplay(state, trigger) {
  const records = state.conversation.npcReactionCommitIdempotencyRecords;
  const triggerMatches = records.filter((record) => record.causationId === trigger.result.requestId
    || record.originatingInputRecordId === trigger.input.inputRecordId);
  if (triggerMatches.length === 0) return { schemaVersion: 1, status: "not_found" };
  if (triggerMatches.length !== 1) return { schemaVersion: 1, status: "conflict", code: "trigger_identity_conflict" };
  const record = triggerMatches[0];
  if (record.causationId !== trigger.result.requestId || record.originatingInputRecordId !== trigger.input.inputRecordId
    || record.npcId !== trigger.targetNpcId) return { schemaVersion: 1, status: "conflict", code: "trigger_identity_conflict" };
  const plans = state.conversation.reactionPlans.filter((plan) => plan.reactionPlanId === record.reactionPlanId);
  const results = state.conversation.commitResults.filter((result) => result.commitType === "npc_reaction" && result.requestId === record.commitResultRequestId);
  const publications = state.conversation.publications.filter((publication) => publication.publicationId === record.npcPublicationId);
  if (plans.length !== 1 || results.length !== 1 || publications.length !== 1) throw npcAuthorityInvariant("invalid_npc_structured_replay_graph");
  const plan = plans[0], result = results[0];
  if (plan.requestId !== record.requestId || plan.successfulAttemptId !== record.successfulAttemptId
    || result.reactionPlanId !== record.reactionPlanId || result.requestFingerprint !== record.requestFingerprint) {
    return { schemaVersion: 1, status: "conflict", code: "committed_graph_conflict" };
  }
  return {
    schemaVersion: 1,
    status: "replayed",
    logicalIdentity: {
      gameSessionId: record.gameSessionId,
      reactionPlanId: record.reactionPlanId,
      requestId: record.requestId,
      requestFingerprint: record.requestFingerprint,
      originatingInputRecordId: record.originatingInputRecordId,
      turnId: record.turnId,
      turnOrder: record.turnOrder,
      npcId: record.npcId
    },
    result: structuredClone(result)
  };
}

function buildNpcAuthorityReplayReadResult(state, request, replay) {
  const value = {
    schemaVersion: 1,
    status: "replayed",
    gameSessionId: state.gameSessionId,
    triggerRequestId: request.triggerRequestId,
    originatingInputRecordId: request.originatingInputRecordId,
    logicalIdentity: structuredClone(replay.logicalIdentity),
    result: structuredClone(replay.result)
  };
  validateNpcAuthorityReplayReadResult(value);
  return deepFreeze(value);
}

function buildNpcAuthorityConflictReadResult(state, request, code) {
  if (!["trigger_identity_conflict", "request_identity_conflict", "reaction_identity_conflict", "committed_graph_conflict", "stale_trigger"].includes(code)) {
    throw npcAuthorityInvariant("invalid_npc_structured_replay_graph");
  }
  const value = {
    schemaVersion: 1,
    status: "conflict",
    gameSessionId: state.gameSessionId,
    triggerRequestId: request.triggerRequestId,
    originatingInputRecordId: request.originatingInputRecordId,
    code
  };
  assertNpcAuthorityExact(value, ["schemaVersion", "status", "gameSessionId", "triggerRequestId", "originatingInputRecordId", "code"], "invalid_npc_structured_replay_graph");
  return deepFreeze(value);
}

function validateNpcAuthorityReplayReadResult(value) {
  assertNpcAuthorityExact(value, ["schemaVersion", "status", "gameSessionId", "triggerRequestId", "originatingInputRecordId", "logicalIdentity", "result"], "invalid_npc_structured_replay_graph");
  if (value.schemaVersion !== 1 || value.status !== "replayed") throw npcAuthorityInvariant("invalid_npc_structured_replay_graph");
  for (const field of ["gameSessionId", "triggerRequestId", "originatingInputRecordId"]) assertNpcAuthorityId(value[field], "invalid_npc_structured_replay_graph");
  assertNpcAuthorityExact(value.logicalIdentity, ["gameSessionId", "reactionPlanId", "requestId", "requestFingerprint", "originatingInputRecordId", "turnId", "turnOrder", "npcId"], "invalid_npc_structured_replay_graph");
  for (const field of ["gameSessionId", "reactionPlanId", "requestId", "originatingInputRecordId", "turnId", "npcId"]) assertNpcAuthorityId(value.logicalIdentity[field], "invalid_npc_structured_replay_graph");
  if (typeof value.logicalIdentity.requestFingerprint !== "string" || !SHA256_PATTERN.test(value.logicalIdentity.requestFingerprint)
    || !Number.isSafeInteger(value.logicalIdentity.turnOrder) || value.logicalIdentity.turnOrder < 0) throw npcAuthorityInvariant("invalid_npc_structured_replay_graph");
  validateConversationCommitResult(value.result);
  if (value.result.commitType !== "npc_reaction" || value.logicalIdentity.gameSessionId !== value.gameSessionId
    || value.logicalIdentity.originatingInputRecordId !== value.originatingInputRecordId
    || value.result.reactionPlanId !== value.logicalIdentity.reactionPlanId
    || value.result.requestId !== value.logicalIdentity.requestId
    || value.result.requestFingerprint !== value.logicalIdentity.requestFingerprint) throw npcAuthorityInvariant("invalid_npc_structured_replay_graph");
}

function captureNpcAuthorityLivePrecondition(state) {
  return Object.freeze({
    gameSessionId: state.gameSessionId,
    stateVersion: state.stateVersion,
    turnId: state.turnId,
    turnOrder: state.turnOrder,
    phase: state.phase,
    rootFingerprint: npcAuthorityRootFingerprint(state)
  });
}

function assertNpcAuthorityLivePrecondition(game, expected, transactionOwner) {
  const state = game.state;
  let rootFingerprint;
  try { rootFingerprint = npcAuthorityRootFingerprint(state); }
  catch { throw npcAuthorityInvariant("invalid_npc_structured_state_replacement"); }
  if (game._destroyed || game.npcAuthorityCommitInProgress !== true || game.npcAuthorityCommitOwner !== transactionOwner
    || state.gameSessionId !== expected.gameSessionId || state.stateVersion !== expected.stateVersion
    || state.turnId !== expected.turnId || state.turnOrder !== expected.turnOrder || state.phase !== expected.phase
    || rootFingerprint !== expected.rootFingerprint) throw npcAuthorityInvariant("invalid_npc_structured_state_replacement");
}

function npcAuthorityRootFingerprint(state) {
  const { rng, ...plain } = state;
  return sha256Fingerprint({ ...plain, rngState: rng?.state });
}

function buildNpcPreparationAuthorityContext(state, actor, requestedActorId = actor?.id) {
  const currentRoster = [
    { participantId: "player", participantClass: "player", publicStatus: "alive" },
    ...state.players.map((player) => ({ participantId: player.id, participantClass: "npc", publicStatus: player.alive ? "alive" : "dead" }))
  ];
  if (!actor) return {
    currentRoster,
    actorApplicability: { schemaVersion: 1, presence: "absent", actorId: requestedActorId, absenceReason: "removed_from_roster" },
    currentAuthorization: { schemaVersion: 1, availability: "unavailable", actorId: requestedActorId, reason: "actor_absent" },
    currentTargetIds: state.players.map((player) => player.id)
  };
  const resultFacts = (actor.knownInfo ?? []).filter((fact) => fact?.type === "seer_result")
    .map((fact) => ({ targetId: fact.targetId, result: fact.result }));
  const maySpeak = actor.alive && state.winner === null;
  return {
    currentRoster,
    actorApplicability: { schemaVersion: 1, presence: "present", actorId: actor.id, alive: actor.alive, maySpeak },
    currentAuthorization: {
      schemaVersion: 1,
      availability: "available",
      actorId: actor.id,
      roleDisclosurePolicy: actor.conversationPolicy.roleClaim,
      allowedClaimRoles: actor.role === "seer" && resultFacts.length > 0 ? ["seer"] : [],
      authorizedResultFacts: resultFacts
    },
    currentTargetIds: state.players.filter((player) => player.id !== actor.id).map((player) => player.id)
  };
}

function buildNpcPublicParticipants(state) {
  return Object.fromEntries([
    ["player", { participantId: "player", displayName: "Player" }],
    ...state.players.map((player) => [player.id, { participantId: player.id, displayName: player.name }])
  ]);
}

function collectNpcAuthorityIds(state) {
  const found = new Set([state.gameSessionId, state.turnId, "player", ...state.players.map((player) => player.id)]);
  const visit = (value, key = "") => {
    if (typeof value === "string" && (key.endsWith("Id") || key.endsWith("Ids")) && ID_PATTERN.test(value)) found.add(value);
    else if (Array.isArray(value)) value.forEach((child) => visit(child, key));
    else if (value && typeof value === "object") for (const [childKey, child] of Object.entries(value)) visit(child, childKey);
  };
  visit(state.conversation);
  return [...found].sort();
}

function validateNpcAuthorityCommitPrimitiveResult(value, prepared, expectedVersion) {
  try {
    assertNpcAuthorityPlainData(value, "invalid_npc_structured_commit_result");
    if (value.status === "replayed") {
      assertNpcAuthorityExact(value, ["schemaVersion", "status", "result"], "invalid_npc_structured_commit_result");
      validateConversationCommitResult(value.result);
    } else if (value.status === "rejected") {
      assertNpcAuthorityExact(value, ["schemaVersion", "status", "binding", "rejection"], "invalid_npc_structured_commit_result");
      assertNpcAuthorityExact(value.binding, ["schemaVersion", "gameSessionId", "reactionPlanId", "successfulAttemptId", "requestId", "correlationId", "turnId", "preconditionStateVersion", "npcId"], "invalid_npc_structured_commit_result");
      assertNpcAuthorityExact(value.rejection, ["stage", "reasonCode", "retryable", "diagnostics"], "invalid_npc_structured_commit_result");
      if (!["idempotency", "applicability", "authorization", "allocation", "ordering"].includes(value.rejection.stage)
        || !NPC_REACTION_COMMIT_REJECTION_CODES.includes(value.rejection.reasonCode)
        || value.rejection.retryable !== false || !Array.isArray(value.rejection.diagnostics)
        || value.rejection.diagnostics.length !== 1) throw new TypeError("invalid");
      assertNpcAuthorityExact(value.rejection.diagnostics[0], ["code", "location"], "invalid_npc_structured_commit_result");
      if (value.rejection.diagnostics[0].code !== value.rejection.reasonCode
        || typeof value.rejection.diagnostics[0].location !== "string") throw new TypeError("invalid");
    } else if (value.status === "committed") {
      assertNpcAuthorityExact(value, ["schemaVersion", "status", "replacementState", "result", "coordinatorCleanupHandoff"], "invalid_npc_structured_commit_result");
      validateConversationCommitResult(value.result);
      if (value.result.resultingStateVersion !== expectedVersion + 1
        || value.result.reactionPlanId !== prepared.delta.binding.reactionPlanId) throw new TypeError("invalid");
      validateNpcAuthorityCleanupHandoff(value.coordinatorCleanupHandoff, prepared);
    } else throw new TypeError("invalid");
    if (value.schemaVersion !== 1) throw new TypeError("invalid");
  } catch (error) {
    if (error instanceof NpcStructuredReactionAuthorityPortInvariantError) throw error;
    throw npcAuthorityInvariant("invalid_npc_structured_commit_result");
  }
}

function validateNpcAuthorityCleanupHandoff(value, prepared) {
  assertNpcAuthorityExact(value, ["schemaVersion", "gameSessionId", "reactionPlanId", "successfulAttemptId", "preparationFingerprint", "npcPublicationId", "commitResultRequestId"], "invalid_npc_structured_commit_result");
  const delta = prepared.delta;
  if (value.schemaVersion !== 1 || value.gameSessionId !== delta.binding.gameSessionId
    || value.reactionPlanId !== delta.binding.reactionPlanId || value.successfulAttemptId !== delta.binding.successfulAttemptId
    || value.preparationFingerprint !== prepared.preparationFingerprint || value.npcPublicationId !== delta.publication.publicationId
    || value.commitResultRequestId !== delta.expectedCommitResult.requestId) throw npcAuthorityInvariant("invalid_npc_structured_commit_result");
}

function validateNpcAuthorityFinalCommittedResult(value, prepared, expectedVersion) {
  assertNpcAuthorityExact(value, ["schemaVersion", "status", "result", "coordinatorCleanupHandoff"], "invalid_npc_structured_commit_result");
  if (value.schemaVersion !== 1 || value.status !== "committed" || value.result.resultingStateVersion !== expectedVersion + 1) throw npcAuthorityInvariant("invalid_npc_structured_commit_result");
  validateConversationCommitResult(value.result);
  validateNpcAuthorityCleanupHandoff(value.coordinatorCleanupHandoff, prepared);
}

function applyNpcAuthorizedDelta(state, delta) {
  const conversation = state.conversation;
  conversation.reactionPlans.push(...structuredClone(delta.appends.reactionPlans));
  conversation.claims.push(...structuredClone(delta.appends.claims));
  conversation.events.push(...structuredClone(delta.appends.events));
  conversation.publications.push(...structuredClone(delta.appends.publications));
  conversation.npcReactionCommitIdempotencyRecords.push(...structuredClone(delta.appends.npcReactionCommitIdempotencyRecords));
  conversation.commitResults.push(...structuredClone(delta.appends.commitResults));
  conversation.nextCreatedOrder = delta.counters.nextCreatedOrder;
  conversation.nextPublicationSlotOrder = delta.counters.nextPublicationSlotOrder;
  conversation.nextRecordAppendOrder = delta.counters.nextRecordAppendOrder;
  state.phase = delta.resultingPhase;
  state.stateVersion = delta.resultingStateVersion;
}

function assertNpcAuthorityForbiddenPathsPreserved(before, after, delta) {
  const allowedArrays = ["reactionPlans", "claims", "events", "publications", "npcReactionCommitIdempotencyRecords", "commitResults"];
  const beforeRoot = structuredClone(before), afterRoot = structuredClone(after);
  afterRoot.stateVersion = beforeRoot.stateVersion;
  afterRoot.phase = beforeRoot.phase;
  for (const field of allowedArrays) afterRoot.conversation[field] = beforeRoot.conversation[field];
  for (const field of ["nextCreatedOrder", "nextPublicationSlotOrder", "nextRecordAppendOrder"]) afterRoot.conversation[field] = beforeRoot.conversation[field];
  if (canonicalJson(beforeRoot) !== canonicalJson(afterRoot)) throw npcAuthorityInvariant("invalid_npc_structured_state_replacement");
  if (before.phase !== "player_question" || after.phase !== delta.resultingPhase
    || delta.resultingPhase !== "day_discussion") throw npcAuthorityInvariant("invalid_npc_structured_state_replacement");
  for (const field of allowedArrays) {
    const prefix = before.conversation[field], current = after.conversation[field], append = delta.appends[field];
    if (canonicalJson(current.slice(0, prefix.length)) !== canonicalJson(prefix)
      || canonicalJson(current.slice(prefix.length)) !== canonicalJson(append)) throw npcAuthorityInvariant("invalid_npc_structured_state_replacement");
  }
}

function captureNpcStructuredLifecycleOwner(state, request) {
  const playerGraph = resolveNpcStructuredLifecyclePlayerGraph(state, request);
  if (!state.players.some((player) => player.id === request.targetNpcId)
    || state.phase !== "player_question"
    || state.stateVersion === Number.MAX_SAFE_INTEGER) throw npcAuthorityInvariant("invalid_npc_structured_authority_state");
  return Object.freeze({
    gameSessionId: state.gameSessionId,
    turnId: state.turnId,
    turnOrder: state.turnOrder,
    stateVersion: state.stateVersion,
    phase: state.phase,
    triggerRequestId: request.triggerRequestId,
    originatingInputRecordId: request.originatingInputRecordId,
    targetNpcId: request.targetNpcId,
    playerGraphFingerprint: sha256Fingerprint(playerGraph),
    rootFingerprint: npcAuthorityRootFingerprint(state)
  });
}

function npcStructuredLifecycleOwnerMatches(state, owner, destroyed) {
  if (destroyed || state.gameSessionId !== owner.gameSessionId || state.turnId !== owner.turnId
    || state.turnOrder !== owner.turnOrder || state.stateVersion !== owner.stateVersion
    || state.phase !== owner.phase || state.phase !== "player_question") return false;
  try {
    if (npcAuthorityRootFingerprint(state) !== owner.rootFingerprint) return false;
    const playerGraph = resolveNpcStructuredLifecyclePlayerGraph(state, owner);
    if (!state.players.some((player) => player.id === owner.targetNpcId)
      || sha256Fingerprint(playerGraph) !== owner.playerGraphFingerprint) return false;
    return !state.conversation.npcReactionCommitIdempotencyRecords.some((record) =>
      record.causationId === owner.triggerRequestId
      || record.originatingInputRecordId === owner.originatingInputRecordId);
  } catch {
    return false;
  }
}

function npcStructuredLifecycleSettlementPostconditionMatches(state, owner) {
  if (state.gameSessionId !== owner.gameSessionId || state.turnId !== owner.turnId
    || state.turnOrder !== owner.turnOrder || state.stateVersion !== owner.stateVersion + 1
    || state.phase !== "day_discussion") return false;
  try {
    const normalized = structuredClone(state);
    normalized.stateVersion = owner.stateVersion;
    normalized.phase = owner.phase;
    if (npcAuthorityRootFingerprint(normalized) !== owner.rootFingerprint) return false;
    const playerGraph = resolveNpcStructuredLifecyclePlayerGraph(state, owner);
    if (!state.players.some((player) => player.id === owner.targetNpcId)
      || sha256Fingerprint(playerGraph) !== owner.playerGraphFingerprint) return false;
    return !state.conversation.npcReactionCommitIdempotencyRecords.some((record) =>
      record.causationId === owner.triggerRequestId
      || record.originatingInputRecordId === owner.originatingInputRecordId);
  } catch {
    return false;
  }
}

function resolveNpcStructuredLifecyclePlayerGraph(state, request) {
  const conversation = state.conversation;
  const results = conversation.commitResults.filter((result) =>
    result.commitType === "player_conversation" && result.requestId === request.triggerRequestId);
  const records = conversation.idempotencyRecords.filter((record) =>
    record.requestId === request.triggerRequestId);
  const inputs = conversation.inputRecords.filter((input) =>
    input.inputRecordId === request.originatingInputRecordId);
  if (results.length !== 1 || records.length !== 1 || inputs.length !== 1) {
    throw npcAuthorityInvariant("invalid_npc_structured_trigger_graph");
  }
  const [result] = results, [record] = records, [input] = inputs;
  if (result.inputRecordId !== input.inputRecordId || result.requestId !== input.requestId
    || result.correlationId !== input.correlationId || record.requestFingerprint !== result.requestFingerprint
    || canonicalJson(record.result) !== canonicalJson(result)) {
    throw npcAuthorityInvariant("invalid_npc_structured_trigger_graph");
  }
  const acceptedSpeechActs = conversation.acceptedSpeechActs.filter((act) =>
    act.requestId === result.requestId && act.inputRecordId === input.inputRecordId);
  if (acceptedSpeechActs.length === 0) throw npcAuthorityInvariant("invalid_npc_structured_trigger_graph");
  return { result, record, input, acceptedSpeechActs };
}

function assertNpcStructuredLifecycleSettlementDelta(before, after) {
  const normalized = structuredClone(after);
  normalized.phase = before.phase;
  normalized.stateVersion = before.stateVersion;
  if (before.phase !== "player_question" || after.phase !== "day_discussion"
    || after.stateVersion !== before.stateVersion + 1
    || npcAuthorityRootFingerprint(normalized) !== npcAuthorityRootFingerprint(before)) {
    throw npcAuthorityInvariant("invalid_npc_structured_state_replacement");
  }
}

function closedNpcStructuredInterpreterResult(outcome) {
  const category = ["clarification", "rejected", "failure", "stale", "conflict"].includes(outcome?.category)
    ? outcome.category
    : "failure";
  const knownReasons = new Set([
    "multiple_alternatives", "uninterpretable", "candidate_not_allowed", "invalid_discriminator",
    "invalid_reference", "invalid_target_class", "target_not_alive", "candidate_rejected",
    "correlation_mismatch", "stale_input", "stale_turn", "stale_state_version", "stale_phase",
    "stale_actor", "stale_session", "idempotency_conflict", "transport_aborted",
    "provider_failure", "duplicate_response_conflict"
  ]);
  const reasonCode = knownReasons.has(outcome?.reasonCode)
    ? outcome.reasonCode
    : category === "clarification" ? "interpreter_clarification"
      : category === "rejected" ? "candidate_rejected"
        : category === "stale" ? "stale_interpreter_outcome"
          : category === "conflict" ? "interpreter_conflict"
            : "interpreter_failure";
  return deepFreeze({
    responded: false,
    structuredNpc: {
      schemaVersion: 1,
      resultType: "npc_structured_interpreter_outcome",
      enabled: true,
      outcomeCategory: category,
      reasonCode,
      legacyUsed: false,
      legacySuppressed: true
    }
  });
}

function consumeNpcStructuredLifecycleSettlementOutcome(outcome) {
  switch (outcome) {
    case NPC_STRUCTURED_LIFECYCLE_SETTLED:
    case NPC_STRUCTURED_LIFECYCLE_OWNER_LOST:
      return;
    case NPC_STRUCTURED_LIFECYCLE_SETTLEMENT_FAILED:
    default:
      throw npcStructuredLifecycleSettlementError();
  }
}

function npcStructuredLifecycleSettlementError() {
  const reasonCode = "npc_structured_lifecycle_settlement_failed";
  const error = new Error(reasonCode);
  error.name = "NpcStructuredLifecycleSettlementError";
  error.code = reasonCode;
  error.reasonCode = reasonCode;
  return error;
}

function assertNpcAuthorityExact(value, fields, code) {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.getPrototypeOf(value) !== Object.prototype) throw npcAuthorityInvariant(code);
  const keys = Reflect.ownKeys(value);
  if (keys.length !== fields.length || keys.some((key) => typeof key !== "string" || !fields.includes(key))) throw npcAuthorityInvariant(code);
  for (const field of fields) {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    if (!descriptor?.enumerable || !Object.hasOwn(descriptor, "value")) throw npcAuthorityInvariant(code);
  }
}

function assertNpcAuthorityPlainData(value, code, active = new Set()) {
  if (!value || typeof value !== "object") return;
  if (active.has(value)) throw npcAuthorityInvariant(code);
  if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype) throw npcAuthorityInvariant(code);
  active.add(value);
  const keys = Array.isArray(value) ? Object.keys(value) : Reflect.ownKeys(value);
  if (Array.isArray(value) && (Object.getOwnPropertySymbols(value).length > 0
    || keys.some((key, index) => key !== String(index)))) throw npcAuthorityInvariant(code);
  for (const key of keys) {
    if (typeof key !== "string") throw npcAuthorityInvariant(code);
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor?.enumerable || !Object.hasOwn(descriptor, "value")) throw npcAuthorityInvariant(code);
    assertNpcAuthorityPlainData(descriptor.value, code, active);
  }
  active.delete(value);
}

function assertNpcAuthorityId(value, code) { if (typeof value !== "string" || !ID_PATTERN.test(value)) throw npcAuthorityInvariant(code); }
function npcAuthorityInvariant(code) { return new NpcStructuredReactionAuthorityPortInvariantError(code); }

function assignRoles({ rng, shuffleRoles, scenario, playerTemplates }) {
  if (scenario === "sample") {
    return { ...SAMPLE_ROLE_BY_ID };
  }

  if (scenario === "village9") {
    const roles = [ROLES.WEREWOLF, ROLES.WEREWOLF, ROLES.SEER, ROLES.MEDIUM, ROLES.KNIGHT, ROLES.MADMAN, ROLES.CITIZEN, ROLES.CITIZEN, ROLES.CITIZEN];
    const assigned = shuffleRoles ? rng.shuffle(roles) : roles;
    return Object.fromEntries(playerTemplates.map((player, index) => [player.id, assigned[index]]));
  }

  const roles = [ROLES.WEREWOLF, ROLES.SEER, ROLES.CITIZEN, ROLES.CITIZEN, ROLES.CITIZEN];
  const assignedRoles = shuffleRoles ? rng.shuffle(roles) : roles;
  const result = {};

  playerTemplates.forEach((player, index) => {
    result[player.id] = assignedRoles[index];
  });

  return result;
}

function createPlayerState(template, role, scenario) {
  const team = teamForRole(role);
  const player = {
    ...template,
    role,
    team,
    alive: true,
    knownInfo: [],
    hiddenInfo: [
      {
        type: "role",
        value: role,
        text: `このNPCの役職は${publicRoleName(role)}。`
      },
      {
        type: "team",
        value: team,
        text: `このNPCの陣営は${publicTeamName(team)}。`
      }
    ],
    suspicionScores: {},
    publicClaims: [],
    privateMemory: [],
    voteHistory: [],
    conversationPolicy: createConversationPolicy(role)
  };

  player.knownInfo.push({
    day: 1,
    type: "setup",
    visibility: "public",
    shareable: true,
    text: scenario === "village9"
      ? "9人村の公開内訳は人狼2、占い師1、霊媒師1、騎士1、狂人1、市民3。"
      : "5人村の公開内訳は人狼1、占い師1、市民3。"
  });
  player.knownInfo.push({
    day: 1,
    type: "self_presence",
    visibility: "private",
    shareable: false,
    targetId: player.id,
    text: "自分は現在この村に参加している。"
  });

  if (role === ROLES.WEREWOLF) {
    player.hiddenInfo.push({
      type: "werewolf_identity",
      value: player.id,
      text: scenario === "village9" ? "自分は2人いる人狼の一人。" : "自分が唯一の人狼。"
    });
  }

  return player;
}

function createConversationPolicy(role) {
  if (role === ROLES.WEREWOLF) {
    return {
      truthfulness: "deceptive_when_needed",
      roleClaim: "never_confess_werewolf",
      allowedTactics: ["deny_identity", "redirect_suspicion", "avoid_self_incrimination"],
      forbidden: ["confess_werewolf", "change_game_state"]
    };
  }

  if (role === ROLES.SEER || role === ROLES.MEDIUM || role === ROLES.KNIGHT) {
    return {
      truthfulness: "honest_but_may_withhold_private_info",
      roleClaim: "claim_when_directly_asked_after_result",
      allowedTactics: ["withhold_role_until_needed", "state_suspicion_without_explaining_private_result"],
      forbidden: ["invent_results", "change_game_state"]
    };
  }

  return {
    truthfulness: "honest_with_possible_mistakes",
    roleClaim: "avoid_unnecessary_claim",
    allowedTactics: ["reason_from_public_info", "admit_uncertainty"],
    forbidden: ["invent_hidden_info", "change_game_state"]
  };
}

function cloneState(state) { const { rng, ...plain } = state, clonedRng = new SeededRandom(0); clonedRng.state = rng.state; return { ...structuredClone(plain), rng: clonedRng }; }
function engineId(prefix, createId) { const value = `${prefix}-${createId()}`; if (!ID_PATTERN.test(value)) throw typedError("invalid_engine_id"); return value; }
function returnCommandDecision(result) { return Object.freeze({ disposition: "return", result }); }
function validateCommandDecision(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.getPrototypeOf(value) !== Object.prototype) throw typedError("invalid_command_decision");
  const dispositionDescriptor = Object.getOwnPropertyDescriptor(value, "disposition");
  if (!dispositionDescriptor?.enumerable || !Object.hasOwn(dispositionDescriptor, "value")) throw typedError("invalid_command_decision");
  const expectedFields = dispositionDescriptor.value === "execute" ? ["disposition"]
    : dispositionDescriptor.value === "return" ? ["disposition", "result"] : null;
  const keys = Reflect.ownKeys(value);
  if (!expectedFields || keys.length !== expectedFields.length || keys.some((key) => typeof key !== "string" || !expectedFields.includes(key))) throw typedError("invalid_command_decision");
  for (const field of expectedFields) {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    if (!descriptor?.enumerable || !Object.hasOwn(descriptor, "value")) throw typedError("invalid_command_decision");
  }
  return value;
}
function exactNpcStructuredIntegration(value) {
  const fields = ["executeNpcReaction", "pumpNpcPublicationAfterPlayerDisplay", "reset"];
  if (value === null || typeof value !== "object" || Array.isArray(value)
      || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) return false;
  const keys = Reflect.ownKeys(value);
  return keys.length === fields.length && keys.every((key) => typeof key === "string")
    && fields.every((field) => {
      const descriptor = Object.getOwnPropertyDescriptor(value, field);
      return descriptor?.enumerable === true && Object.hasOwn(descriptor, "value")
        && typeof descriptor.value === "function";
    });
}
function validateNpcStructuredDeliveryHandoffInput(value) {
  const fields = ["schemaVersion", "gameSessionId", "playerPublicationId"];
  if (value === null || typeof value !== "object" || Array.isArray(value)
      || Object.getPrototypeOf(value) !== Object.prototype) {
    throw new TypeError("Invalid NPC structured delivery handoff input.");
  }
  const keys = Reflect.ownKeys(value);
  if (keys.length !== fields.length || keys.some((key) => typeof key !== "string")
      || !fields.every((field) => {
        const descriptor = Object.getOwnPropertyDescriptor(value, field);
        return descriptor?.enumerable === true && Object.hasOwn(descriptor, "value");
      })
      || value.schemaVersion !== 1 || !ID_PATTERN.test(value.gameSessionId ?? "")
      || !ID_PATTERN.test(value.playerPublicationId ?? "")) {
    throw new TypeError("Invalid NPC structured delivery handoff input.");
  }
  return value;
}
function commitState(target, source) {
  const currentPlayers = new Map(target.players.map((player) => [player.id, player]));
  const preparedPlayers = source.players.map((player) => structuredClone(player));
  const preparedState = structuredClone(Object.fromEntries(Object.entries(source).filter(([key]) => !new Set(["players", "rng"]).has(key))));
  const publishedPlayers = preparedPlayers.map((next) => {
    const current = currentPlayers.get(next.id);
    if (!current) throw typedError("invalid_player_identity");
    return { current, next };
  });
  const rng = target.rng;
  for (const { current, next } of publishedPlayers) { for (const key of Object.keys(current)) delete current[key]; Object.assign(current, next); }
  for (const key of Object.keys(target)) if (!new Set(["players", "rng"]).has(key)) delete target[key];
  Object.assign(target, preparedState); target.players = publishedPlayers.map(({ current }) => current); rng.state = source.rng.state; target.rng = rng;
}
function typedError(code) { const error = new Error(code); error.code = code; return error; }
function exactOne(values, field, identity) { const matches = values.filter((value) => value?.[field] === identity); if (matches.length !== 1) throw typedError("invalid_npc_committed_graph"); return matches[0]; }
function deepFreeze(value) { Object.freeze(value); for (const child of Object.values(value)) if (child && typeof child === "object" && !Object.isFrozen(child)) deepFreeze(child); return value; }
function abortError() { const error = new Error("Aborted"); error.name = "AbortError"; return error; }

function initializeSuspicion(players, rng, scenario) {
  for (const player of players) {
    for (const other of players) {
      if (player.id !== other.id) {
        player.suspicionScores[other.id] = 0;
      }
    }
  }

  if (scenario === "sample") {
    for (const player of players) {
      Object.assign(player.suspicionScores, SAMPLE_SUSPICION[player.id]);
      addInitialImpression(player, players);
    }
    return;
  }

  for (const player of players) {
    for (const other of players) {
      if (player.id !== other.id) {
        player.suspicionScores[other.id] = rng.int(3);
      }
    }
    addInitialImpression(player, players);
  }
}

function addInitialImpression(player, players) {
  const top = Object.entries(player.suspicionScores)
    .sort((a, b) => b[1] - a[1] || compareNames(a[0], b[0]))[0];

  if (!top || top[1] <= 0) {
    return;
  }

  const target = players.find((candidate) => candidate.id === top[0]);
  player.knownInfo.push({
    day: 1,
    type: "first_impression",
    visibility: "private",
    shareable: true,
    targetId: target.id,
    targetName: target.name,
    text: `${target.name}の発言には少し違和感がある、という初日の印象を持っている。`
  });
}

function findPrivateVoteReason(voter, chosen) {
  const privateSeerResult = voter.knownInfo.find((info) => {
    return info.type === "seer_result" && info.targetId === chosen.id;
  });

  if (privateSeerResult) {
    return `private seer result=${privateSeerResult.result}`;
  }

  const impression = voter.knownInfo.find((info) => {
    return info.type === "first_impression" && info.targetId === chosen.id;
  });

  if (impression) {
    return "first_impression";
  }

  return null;
}
