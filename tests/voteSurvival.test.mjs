import assert from "node:assert/strict";
import test from "node:test";
import { WerewolfGame } from "../src/gameEngine.mjs";
import { PseudoResponseProvider } from "../src/responseProvider.mjs";

// D-052: endgame vote survival. village9 fixed roles: npc1/npc2 wolf.

test("a wolf who would be executed switches to align and survive", () => {
  const game = WerewolfGame.create({ seed: 9, scenario: "village9", shuffleRoles: false, responseProvider: new PseudoResponseProvider() });
  for (const player of game.state.players) {
    if (!["npc1", "npc3", "npc4"].includes(player.id)) player.alive = false;
    player.suspicionScores = {};
  }
  game.state.alivePlayers = ["npc1", "npc3", "npc4"];
  game.getPlayer("npc1").suspicionScores = { npc3: 9, npc4: 8 };
  game.getPlayer("npc3").suspicionScores = { npc1: 10, npc4: 9 };
  game.getPlayer("npc4").suspicionScores = { npc1: 5, npc3: 0 };
  game.state.playerVoteTargetId = "npc4";
  const votes = game.collectVotes();
  const wolfVote = votes.find((v) => v.voterId === "npc1");
  assert.equal(wolfVote.targetId, "npc4");
  assert.notEqual(game.resolveVote(votes).executedId, "npc1");
});

test("no survival switch outside the endgame", () => {
  const game = WerewolfGame.create({ seed: 9, scenario: "village9", shuffleRoles: false, responseProvider: new PseudoResponseProvider() });
  for (const player of game.state.players) player.suspicionScores = { npc1: 9 };
  game.state.alivePlayers = ["npc1", "npc3", "npc4"];
  game.getPlayer("npc1").suspicionScores = { npc3: 5 };
  const votes = game.collectVotes();
  assert.equal(votes.find((v) => v.voterId === "npc1").targetId, "npc3");
});
