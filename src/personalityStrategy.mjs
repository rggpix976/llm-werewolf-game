import { contestedClaimGroups } from "./boardAssessment.mjs";
import { compareNames } from "./textUtils.mjs";

// The source of strategy preferences is deliberately confined to this accessor.
export const SWAY_MARGIN = 4;

export function strategyLeanFor(npc) {
  return npc.strategyLean ?? "neutral";
}

// D-037: how much an NPC credits published seer results — the one
// claim effect that moves suspicion scores directly. The trait is
// confined to these accessors, mirroring strategyLeanFor; NPCs
// without roster data stay "standard", the pre-D-037 behaviour.
const CLAIM_RESULT_STRENGTH = { trusting: 6, standard: 4, skeptical: 2 };

export function claimTrustFor(npc) {
  return npc.claimTrust ?? "standard";
}

export function claimResultStrengthTable(contested = false) {
  return Object.fromEntries(
    Object.entries(CLAIM_RESULT_STRENGTH).map(([tier, value]) => [tier, contested ? value / 2 : value])
  );
}

export function claimResultStrengthFor(npc, contested = false) {
  return claimResultStrengthTable(contested)[claimTrustFor(npc)] ?? CLAIM_RESULT_STRENGTH.standard;
}

export function strategySideFor(player, gameState) {
  if (player.publicClaims.length > 0) return "roller";
  const blacked = gameState.players.some((claimant) => claimant.publicClaims.some((claim) =>
    ["seer", "medium"].includes(claim.role) && (claim.results ?? []).some((result) =>
      result.targetId === player.id && result.result === "werewolf")));
  return blacked ? null : "gray";
}

export function chooseTopSuspect(npc, gameState) {
  let ranked = gameState.players
    .filter((player) => player.alive && player.id !== npc.id)
    .map((player) => ({ id: player.id, player, score: npc.suspicionScores[player.id] ?? 0 }))
    .sort((a, b) => b.score - a.score || compareNames(a.player.name, b.player.name));
  // D-043: the genuine seer's own results outrank the score table. Public
  // events keep accumulating on a divined-white player (claim charges,
  // contradiction penalties) until they can tie or pass a divined-black
  // player, and the seer then argues and votes for the white first —
  // playtest 36. A living black is always the top suspect; a living
  // white is never chosen while anyone else remains.
  if (npc.role === "seer") {
    const results = new Map((npc.knownInfo ?? [])
      .filter((info) => info.type === "seer_result")
      .map((info) => [info.targetId, info.result]));
    const black = ranked.find(({ id }) => results.get(id) === "werewolf");
    if (black) return black;
    const nonWhite = ranked.filter(({ id }) => results.get(id) !== "not_werewolf");
    if (nonWhite.length) ranked = nonWhite;
  }
  let top = ranked[0] ?? null;
  if (!top) return top;
  if (gameState.config.scenario === "village9") {
    const lean = strategyLeanFor(npc);
    const side = strategySideFor(top.player, gameState);
    if (lean !== "neutral" && side && side !== lean) {
      const preferred = ranked.find(({ player }) => strategySideFor(player, gameState) === lean);
      if (preferred && top.score - preferred.score <= SWAY_MARGIN) top = preferred;
    }
  }
  for (const group of contestedClaimGroups(gameState)) {
    if (group.claimantIds.includes(npc.id) || !group.claimantIds.includes(top.id)) continue;
    const assessment = gameState.boardAssessments?.[`${npc.id}:${group.role}`];
    if (assessment?.day !== gameState.day || !group.claimantIds.includes(assessment.firstChoiceId)) continue;
    const chosen = ranked.find(({ id }) => id === assessment.firstChoiceId);
    if (chosen && chosen.id !== top.id && top.score - chosen.score <= SWAY_MARGIN) return chosen;
  }
  return top;
}

export function strategyProposalFor(input) {
  const roller = /ローラー|両方(?:を)?吊る|CO者から吊る/i.test(input);
  // Only a gray-execution proposal counts; a passing mention
  // (「グレーではないけど」「グレー護り」) is not a proposal
  // (playtest 2026-12-26).
  const gray = /グレー(?:吊り|処刑|から|詰め)|グレーで(?:い|行|進|詰|吊)|グレーを/.test(input)
    || (/(?:CO者|占い師|霊媒師|騎士)/i.test(input) && /ほっとく|放置/.test(input));
  if (roller && /グレー/.test(input)) return null;
  return roller === gray ? null : roller ? "roller" : "gray";
}

export function strategyReply(npc, gameState, proposal, top) {
  const agrees = strategyLeanFor(npc) === proposal || strategySideFor(top.player, gameState) === proposal;
  const policy = proposal === "gray" ? "グレーから詰める方針" : "CO者から吊る方針";
  return `${policy}には${agrees ? "賛成" : "反対"}です。今日は${top.player.name}に投票したいです。`;
}
