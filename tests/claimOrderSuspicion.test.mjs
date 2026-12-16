import test from "node:test";
import assert from "node:assert/strict";
import { WerewolfGame } from "../src/gameEngine.mjs";
import { PseudoResponseProvider } from "../src/responseProvider.mjs";

// D-040: the later a claim arrives, the more it is doubted. Playtest 34
// had two identical fake seer claims (same black on the same target);
// under the old scheme the earlier counter-claimant ate an extra +2 when
// the third claim arrived and drew every vote, although human players
// doubt the later, copy-like claim more. Now the first claimant keeps
// the -3 bonus and each later claimant is charged +2 per claimant
// already public; existing claimants are never re-charged.
// Fixed village9 roles: npc1/npc2 werewolf, npc3 seer, npc4 medium,
// npc5 knight, npc6 madman, npc7/npc8/npc9 citizens.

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

test("three identical seer claims price by order: -3, +2, +4 (playtest 34 shape)", () => {
  const game = village9();
  const base = { npc3: score(game, "npc9", "npc3"), npc1: score(game, "npc9", "npc1"), npc6: score(game, "npc9", "npc6") };
  // Genuine seer first (white on a citizen), then two identical fakes
  // blacking the same gray, exactly as in playtest 34.
  registerClaim(game, game.getPlayer("npc3"), "seer", [{ targetId: "npc7", result: "not_werewolf" }]);
  registerClaim(game, game.getPlayer("npc1"), "seer", [{ targetId: "npc4", result: "werewolf" }]);
  registerClaim(game, game.getPlayer("npc6"), "seer", [{ targetId: "npc4", result: "werewolf" }]);
  assert.equal(score(game, "npc9", "npc3") - base.npc3, -3, "first claimant keeps the bonus");
  assert.equal(score(game, "npc9", "npc1") - base.npc1, 2, "second claimant: +2 for one rival public");
  assert.equal(score(game, "npc9", "npc6") - base.npc6, 4, "third claimant: +2 per rival public");
});

test("a follow-up publication carries no order charge (D-041)", () => {
  const game = village9();
  registerClaim(game, game.getPlayer("npc3"), "seer", [{ targetId: "npc7", result: "not_werewolf" }]);
  registerClaim(game, game.getPlayer("npc1"), "seer", [{ targetId: "npc4", result: "werewolf" }]);
  const before = score(game, "npc9", "npc1");
  registerClaim(game, game.getPlayer("npc1"), "seer", [{ targetId: "npc8", result: "not_werewolf" }], 3);
  assert.equal(score(game, "npc9", "npc1") - before, 0, "publishing again is free; silence gains nothing");
});

test("an uncontested claimant does not stack the -3 bonus every morning (D-041)", () => {
  const game = village9();
  const base = score(game, "npc9", "npc3");
  registerClaim(game, game.getPlayer("npc3"), "seer", [{ targetId: "npc7", result: "not_werewolf" }]);
  registerClaim(game, game.getPlayer("npc3"), "seer", [{ targetId: "npc8", result: "not_werewolf" }], 3);
  registerClaim(game, game.getPlayer("npc3"), "seer", [{ targetId: "npc9", result: "not_werewolf" }], 4);
  assert.equal(score(game, "npc9", "npc3") - base, -3, "the first-claim bonus applies once");
});
