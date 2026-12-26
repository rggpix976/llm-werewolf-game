import assert from "node:assert/strict";
import test from "node:test";
import { WerewolfGame } from "../src/gameEngine.mjs";
import { PseudoResponseProvider } from "../src/responseProvider.mjs";

// D-048: the genuine seer stays silent on a morning with 5% probability,
// so silence is suspicious but not proof of a fake. village9 fixed roles:
// npc3 is the seer.

function gameWithSeerResult(seed) {
  const game = WerewolfGame.create({ seed, scenario: "village9", shuffleRoles: false, responseProvider: new PseudoResponseProvider() });
  const seer = game.getPlayer("npc3");
  seer.knownInfo.push({ type: "seer_result", targetId: "npc4", result: "not_werewolf", day: 2 });
  game.state.day = 2;
  return game;
}

test("genuine seer silence happens sometimes and usually publishes", () => {
  let silent = 0;
  for (let seed = 1; seed <= 400; seed += 1) {
    const game = gameWithSeerResult(seed);
    if (!game.emitProactiveSeerClaim()) silent += 1;
  }
  assert.ok(silent > 0, "silence should occur");
  assert.ok(silent < 60, `silence should be rare, got ${silent}/400`);
});

test("a silent morning keeps the result for the next morning", () => {
  for (let seed = 1; seed <= 400; seed += 1) {
    const game = gameWithSeerResult(seed);
    if (!game.emitProactiveSeerClaim()) {
      game.state.day = 3;
      game.getPlayer("npc3").knownInfo.push({ type: "seer_result", targetId: "npc5", result: "werewolf", day: 3 });
      let claim = null;
      for (let i = 0; i < 50 && !claim; i += 1) claim = game.emitProactiveSeerClaim();
      assert.ok(claim);
      assert.equal(claim.results.length, 2);
      return;
    }
  }
  assert.fail("no silent seed found");
});

test("genuine seer never stays silent with a black result", () => {
  for (let seed = 1; seed <= 200; seed += 1) {
    const game = gameWithSeerResult(seed);
    for (const info of game.getPlayer("npc3").knownInfo) if (info.type === "seer_result") info.result = "werewolf";
    assert.ok(game.emitProactiveSeerClaim(), `seed ${seed}`);
  }
});

test("genuine seer never stays silent while a rival claimant is public", () => {
  for (let seed = 1; seed <= 200; seed += 1) {
    const game = gameWithSeerResult(seed);
    const rival = game.getPlayer("npc1");
    rival.publicClaims.push({ day: 2, actorId: "npc1", actorName: rival.name, role: "seer", results: [{ targetId: "npc5", result: "werewolf" }] });
    assert.ok(game.emitProactiveSeerClaim(), `seed ${seed}`);
  }
});
