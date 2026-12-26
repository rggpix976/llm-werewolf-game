import assert from "node:assert/strict";
import test from "node:test";
import { WerewolfGame } from "../src/gameEngine.mjs";
import { PseudoResponseProvider } from "../src/responseProvider.mjs";

// D-047 (playtest 2026-12-26): a fake seer claimant gets a follow-up
// publication choice every morning, even when the genuine seer published
// nothing (often dead). Before this, silence alone exposed the fake.
// village9 fixed roles: npc1/npc2 werewolf, npc3 seer, npc6 madman.

function village9() {
  const provider = new PseudoResponseProvider();
  provider.chooseAction = async (request) => ({
    choiceId: request.candidates.some((c) => c.id === "publish_more") ? "publish_more" : "stay_silent"
  });
  return WerewolfGame.create({ seed: 9, scenario: "village9", shuffleRoles: false, responseProvider: provider });
}

function giveSeerClaim(game, id) {
  const player = game.getPlayer(id);
  player.publicClaims.push({
    day: 2, actorId: id, actorName: player.name, role: "seer",
    results: [{ targetId: "npc4", result: "werewolf" }]
  });
  game.state.day = 3;
}

test("wolf fake seer can publish a follow-up without a genuine trigger", async () => {
  const game = village9();
  giveSeerClaim(game, "npc1");
  const claim = await game.resolveWerewolfSeerDecision(null, { followUpOnly: true });
  assert.ok(claim);
  assert.equal(claim.results.length, 1);
  assert.notEqual(claim.results[0].targetId, "npc4");
});

test("madman fake seer can publish a follow-up without a genuine trigger", async () => {
  const game = village9();
  giveSeerClaim(game, "npc6");
  const claim = await game.resolveMadmanSeerDecision(null, { followUpOnly: true });
  assert.ok(claim);
  assert.equal(claim.results.length, 1);
});

test("follow-up-only morning does not create a first claim", async () => {
  const game = village9();
  game.state.day = 3;
  assert.equal(await game.resolveWerewolfSeerDecision(null, { followUpOnly: true }), null);
  assert.equal(await game.resolveMadmanSeerDecision(null, { followUpOnly: true }), null);
});
