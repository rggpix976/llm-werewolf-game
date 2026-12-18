import assert from "node:assert/strict";
import test from "node:test";
import { chooseTopSuspect } from "../src/personalityStrategy.mjs";

// D-043 (playtest 36): the genuine seer published a black on 冴島, then
// argued and voted for 紗栄子 — divined white on night 1 — because public
// claim charges and contradiction penalties had accumulated on her until
// she tied the black target in the seer's own score table. The seer's
// private results now outrank the table in suspect selection, which
// drives both the vote and the spoken stance.

function player(id, name, overrides = {}) {
  return { id, name, alive: true, publicClaims: [], ...overrides };
}

function state(players) {
  return { day: 4, config: { scenario: "village9" }, players, boardAssessments: {} };
}

function seer(scores, results) {
  return {
    id: "npc6", name: "難波悠", role: "seer", strategyLean: "gray",
    suspicionScores: scores,
    knownInfo: results.map(([targetId, result]) => ({ type: "seer_result", targetId, result }))
  };
}

const PLAYERS = () => [
  player("npc2", "真島吾朗"),
  player("npc3", "冴島大河"),
  player("npc6", "難波悠"),
  player("npc7", "足立宏一"),
  player("npc8", "向田紗栄子")
];

test("a living divined black is the top suspect even when a white ties or leads", () => {
  const npc = seer(
    { npc2: 0, npc3: 8, npc7: 3, npc8: 9 },
    [["npc8", "not_werewolf"], ["npc3", "werewolf"]]
  );
  assert.equal(chooseTopSuspect(npc, state(PLAYERS())).id, "npc3");
});

test("a divined white is never chosen while anyone else remains", () => {
  const npc = seer(
    { npc2: 0, npc3: 1, npc7: 3, npc8: 12 },
    [["npc8", "not_werewolf"]]
  );
  assert.equal(chooseTopSuspect(npc, state(PLAYERS())).id, "npc7");
});

test("when every remaining candidate is divined white, the table decides", () => {
  const npc = seer(
    { npc2: 5, npc3: 1, npc7: 3, npc8: 12 },
    [["npc2", "not_werewolf"], ["npc3", "not_werewolf"], ["npc7", "not_werewolf"], ["npc8", "not_werewolf"]]
  );
  assert.equal(chooseTopSuspect(npc, state(PLAYERS())).id, "npc8");
});

test("a dead divined black does not pin the choice", () => {
  const players = PLAYERS();
  players.find((p) => p.id === "npc3").alive = false;
  const npc = seer(
    { npc2: 0, npc3: 8, npc7: 3, npc8: 9 },
    [["npc8", "not_werewolf"], ["npc3", "werewolf"]]
  );
  assert.equal(chooseTopSuspect(npc, state(players)).id, "npc7");
});

test("non-seer NPCs are unaffected", () => {
  const npc = { ...seer({ npc2: 0, npc3: 8, npc7: 3, npc8: 9 },
    [["npc8", "not_werewolf"], ["npc3", "werewolf"]]), role: "werewolf" };
  assert.equal(chooseTopSuspect(npc, state(PLAYERS())).id, "npc8");
});
