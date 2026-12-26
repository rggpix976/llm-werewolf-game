import assert from "node:assert/strict";
import test from "node:test";
import { WerewolfGame } from "../src/gameEngine.mjs";
import { PseudoResponseProvider } from "../src/responseProvider.mjs";

// D-049: broadcast speaking order is shuffled within public-information
// priority tiers. village9 fixed roles; npc3 is the seer.

function village9(seed) {
  return WerewolfGame.create({ seed, scenario: "village9", shuffleRoles: false, responseProvider: new PseudoResponseProvider() });
}

test("a claimant who published black today speaks first", async () => {
  for (let seed = 1; seed <= 20; seed += 1) {
    const game = village9(seed);
    game.state.day = 2;
    const seer = game.getPlayer("npc3");
    seer.publicClaims.push({ day: 2, actorId: "npc3", actorName: seer.name, role: "seer", results: [{ targetId: "npc1", result: "werewolf" }] });
    const result = await game.handleBroadcastQuestion("みんなの意見を聞かせて");
    assert.equal(result.responses[0].npcId, "npc3", `seed ${seed}`);
  }
});

test("speaking order varies between games", async () => {
  const orders = new Set();
  for (let seed = 1; seed <= 20; seed += 1) {
    const game = village9(seed);
    const result = await game.handleBroadcastQuestion("みんなの意見を聞かせて");
    orders.add(result.responses.map((r) => r.npcId).join(","));
  }
  assert.ok(orders.size > 5, `expected varied orders, got ${orders.size}`);
});
