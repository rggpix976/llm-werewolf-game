import assert from "node:assert/strict";
import test from "node:test";
import { WerewolfGame } from "../src/gameEngine.mjs";
import { PseudoResponseProvider } from "../src/responseProvider.mjs";

// D-050: on an individual question, a living player named in the answer
// speaks once in reaction. village9 fixed roles.

test("named player reacts after an individual answer", async () => {
  const game = WerewolfGame.create({ seed: 9, scenario: "village9", shuffleRoles: false, responseProvider: new PseudoResponseProvider() });
  game.getPlayer("npc1").suspicionScores = { npc8: 9 };
  const result = await game.handlePlayerQuestion("npc1", "気になる人いる？");
  assert.ok(result.chainedReaction, "expected a chained reaction");
  assert.equal(result.chainedReaction.npcId, "npc8");
  const log = game.state.playerLog.map((entry) => entry.message ?? entry);
  assert.ok(log.some((message) => String(message).startsWith("向田紗栄子:")), log.join("\n"));
});

test("broadcast does not double-chain", async () => {
  const game = WerewolfGame.create({ seed: 9, scenario: "village9", shuffleRoles: false, responseProvider: new PseudoResponseProvider() });
  const result = await game.handleBroadcastQuestion("みんなの意見を聞かせて");
  assert.ok(result.responses.every((r) => !r.chainedReaction));
});

test("chain continues while new names appear, capped at four", async () => {
  const game = WerewolfGame.create({ seed: 9, scenario: "village9", shuffleRoles: false, responseProvider: new PseudoResponseProvider() });
  // Each speaker's top suspect is the next in line, so names keep coming.
  const line = ["npc1", "npc5", "npc2", "npc3", "npc4", "npc6"];
  line.forEach((id, i) => { game.getPlayer(id).suspicionScores = { [line[i + 1] ?? "npc7"]: 9 }; });
  const result = await game.handlePlayerQuestion("npc1", "気になる人いる？");
  const chained = [];
  let current = result;
  while (current.chainedReaction) { chained.push(current.chainedReaction.npcId); current = current.chainedReaction; }
  assert.ok(chained.length >= 2, `expected a continuing chain, got ${chained}`);
  assert.ok(chained.length <= 4, `chain must cap at four, got ${chained}`);
  assert.equal(new Set(chained).size, chained.length);
});
