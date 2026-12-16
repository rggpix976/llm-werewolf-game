import test from "node:test";
import assert from "node:assert/strict";
import { WerewolfGame } from "../src/gameEngine.mjs";
import { PseudoResponseProvider } from "../src/responseProvider.mjs";

// D-038: a seer result aimed at a rival claimant of the same role
// restates the rivalry and never moves suspicion. Results published on
// a player back when that player was still an unclaimed gray are
// cancelled (exactly, from the claimResultEffects ledger) at the
// moment the target's own claim creates the rivalry. The trigger is a
// public event; past votes and waves are not undone.
// Fixed village9 roles: npc1/npc2 werewolf, npc3 seer, npc4 medium,
// npc5 knight, npc6 madman, npc7/npc8/npc9 citizens.
// Trust: npc5 trusting, npc4 standard, npc9 skeptical.

function village9() {
  return WerewolfGame.create({ seed: 9, scenario: "village9", shuffleRoles: false, responseProvider: new PseudoResponseProvider() });
}

function registerClaim(game, claimant, role, results, day = 2) {
  const claim = { day, actorId: claimant.id, actorName: claimant.name, role, results };
  claimant.publicClaims.push(claim);
  game.state.publicInfo.push({ type: "public_claim", actorId: claimant.id, actorName: claimant.name, text: `${claimant.name}がCOをした。`, claim });
  game.applyClaimToSuspicion(claim);
  return claim;
}

function score(game, observerId, targetId) {
  return game.getPlayer(observerId).suspicionScores[targetId] ?? 0;
}

test("rivalry: a result aimed at a rival claimant adds nothing at all", () => {
  const game = village9();
  registerClaim(game, game.getPlayer("npc3"), "seer", [{ targetId: "npc7", result: "werewolf" }]);
  const before = { npc5: score(game, "npc5", "npc3"), npc4: score(game, "npc4", "npc3"), npc9: score(game, "npc9", "npc3") };
  registerClaim(game, game.getPlayer("npc6"), "seer", [{ targetId: "npc3", result: "werewolf" }]);
  // D-040: existing claimants are not re-charged when a rival appears,
  // and the rival-aimed result itself is rivalry noise (D-038).
  assert.equal(score(game, "npc5", "npc3") - before.npc5, 0);
  assert.equal(score(game, "npc4", "npc3") - before.npc4, 0);
  assert.equal(score(game, "npc9", "npc3") - before.npc9, 0);
  // Nothing was applied, so nothing enters the ledger for that result.
  assert.equal(game.state.claimResultEffects.filter((entry) => entry.actorId === "npc6").length, 0);
});

test("rivalry: a black published on a gray is cancelled when the target counter-claims", () => {
  const game = village9();
  const base = { t6: score(game, "npc5", "npc6"), s6: score(game, "npc9", "npc6"), t3: score(game, "npc5", "npc3") };
  registerClaim(game, game.getPlayer("npc3"), "seer", [{ targetId: "npc6", result: "werewolf" }]);
  assert.equal(score(game, "npc5", "npc6") - base.t6, 6, "trusting observer took the full black");
  assert.equal(score(game, "npc9", "npc6") - base.s6, 2, "skeptical observer took the small black");
  registerClaim(game, game.getPlayer("npc6"), "seer", [{ targetId: "npc3", result: "werewolf" }]);
  // Both tiers converge: the black is gone, only the +2 claimant charge remains.
  assert.equal(score(game, "npc5", "npc6") - base.t6, 2);
  assert.equal(score(game, "npc9", "npc6") - base.s6, 2);
  // D-040: the first claimant keeps the whole -3 bonus (no rival charge
  // when the counter-claim arrives); the counter-claimant's return black
  // was rivalry noise and added 0.
  assert.equal(score(game, "npc5", "npc3") - base.t3, -3);
  const reversals = game.state.developerLog.filter((entry) => entry.kind === "claim_result_reversed");
  assert.equal(reversals.length, 1);
  assert.equal(game.state.claimResultEffects.find((entry) => entry.actorId === "npc3").reversed, true);
});

test("rivalry: a white published on a gray is cancelled the same way", () => {
  const game = village9();
  const base = score(game, "npc5", "npc6");
  registerClaim(game, game.getPlayer("npc3"), "seer", [{ targetId: "npc6", result: "not_werewolf" }]);
  assert.equal(score(game, "npc5", "npc6") - base, -6);
  registerClaim(game, game.getPlayer("npc6"), "seer", [{ targetId: "npc1", result: "werewolf" }]);
  assert.equal(score(game, "npc5", "npc6") - base, 2, "white cancelled; only the claimant charge remains");
});

test("rivalry: reversal fires once, and later gray results still land", () => {
  const game = village9();
  registerClaim(game, game.getPlayer("npc3"), "seer", [{ targetId: "npc6", result: "werewolf" }]);
  registerClaim(game, game.getPlayer("npc6"), "seer", [{ targetId: "npc3", result: "werewolf" }]);
  const beforeSix = score(game, "npc5", "npc6");
  const beforeOne = score(game, "npc5", "npc1");
  registerClaim(game, game.getPlayer("npc6"), "seer", [{ targetId: "npc1", result: "werewolf" }], 3);
  assert.equal(game.state.developerLog.filter((entry) => entry.kind === "claim_result_reversed").length, 1);
  assert.equal(score(game, "npc5", "npc6") - beforeSix, 0, "D-041: follow-up publication carries no order charge");
  assert.equal(score(game, "npc5", "npc1") - beforeOne, 3, "a contested gray black still lands at the trusting tier");
});

test("rivalry: the ledger stays out of the public snapshot", () => {
  const game = village9();
  registerClaim(game, game.getPlayer("npc3"), "seer", [{ targetId: "npc6", result: "werewolf" }]);
  assert.ok(game.state.claimResultEffects.length > 0);
  assert.equal(JSON.stringify(game.getPublicSnapshot()).includes("claimResultEffects"), false);
});
