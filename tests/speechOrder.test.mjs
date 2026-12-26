import assert from "node:assert/strict";
import test from "node:test";
import { WerewolfGame } from "../src/gameEngine.mjs";
import { PseudoResponseProvider } from "../src/responseProvider.mjs";

// D-049: broadcast speaking order is shuffled within public-information
// priority tiers. village9 fixed roles; npc3 is the seer.

function village9(seed) {
  return WerewolfGame.create({ seed, scenario: "village9", shuffleRoles: false, responseProvider: new PseudoResponseProvider() });
}

test("a player blacked today speaks first", async () => {
  for (let seed = 1; seed <= 20; seed += 1) {
    const game = village9(seed);
    game.state.day = 2;
    const seer = game.getPlayer("npc3");
    seer.publicClaims.push({ day: 2, actorId: "npc3", actorName: seer.name, role: "seer", results: [{ targetId: "npc1", result: "werewolf" }] });
    const result = await game.handleBroadcastQuestion("みんなの意見を聞かせて");
    assert.equal(result.responses[0].npcId, "npc1", `seed ${seed}`);
  }
});

test("the declared target answers next", async () => {
  for (let seed = 1; seed <= 20; seed += 1) {
    const game = village9(seed);
    for (const npc of game.state.players) npc.suspicionScores = {};
    game.getPlayer("npc1").suspicionScores = { npc5: 9 };
    const result = await game.handleBroadcastQuestion("みんなの意見を聞かせて");
    const order = result.responses.map((r) => r.npcId);
    const declarer = result.responses.findIndex((r) => r.npcId === "npc1" && r.declaredVoteTargetId === "npc5");
    if (declarer >= 0 && declarer + 1 < order.length && !order.slice(0, declarer).includes("npc5")) {
      assert.equal(order[declarer + 1], "npc5", `seed ${seed}: ${order}`);
    }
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
