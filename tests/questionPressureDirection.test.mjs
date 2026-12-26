import assert from "node:assert/strict";
import test from "node:test";
import { WerewolfGame } from "../src/gameEngine.mjs";

// Playtest 2026-12-26: 「サッちゃんに疑われているよ」 asked to Kasuga
// raised suspicion of Saeko in everyone and flipped the Day 2 execution
// to her. The suspector in the 「Xに疑われ…」 shape must not take the
// pressure; the addressee does.

function village9() {
  return WerewolfGame.create({ seed: 9, scenario: "village9", shuffleRoles: false });
}

function score(game, observerId, targetId) {
  return game.getPlayer(observerId).suspicionScores[targetId] ?? 0;
}

test("suspector mention pressures the addressee, not the suspector", () => {
  const game = village9();
  const beforeSaeko = score(game, "npc1", "npc8");
  const beforeKasuga = score(game, "npc1", "npc5");
  game.applyQuestionPressure("サッちゃんに疑われているよ", "npc5");
  assert.equal(score(game, "npc1", "npc8"), beforeSaeko);
  assert.equal(score(game, "npc1", "npc5"), beforeKasuga + 1);
});

test("suspected mention still pressures the mentioned player", () => {
  const game = village9();
  const before = score(game, "npc1", "npc8");
  game.applyQuestionPressure("サッちゃんを疑っているよ", "npc5");
  assert.equal(score(game, "npc1", "npc8"), before + 1);
});

test("broadcast suspector mention pressures nobody", () => {
  const game = village9();
  const before = score(game, "npc1", "npc8");
  game.applyQuestionPressure("サッちゃんに疑われている人いる？");
  assert.equal(score(game, "npc1", "npc8"), before);
});

test("イッチ is recognized as Kasuga", () => {
  const game = village9();
  const beforeKasuga = score(game, "npc1", "npc5");
  const beforeSaeko = score(game, "npc1", "npc8");
  game.applyQuestionPressure("イッチに疑い返しされたよ？", "npc8");
  assert.equal(score(game, "npc1", "npc5"), beforeKasuga);
  assert.equal(score(game, "npc1", "npc8"), beforeSaeko + 1);
});
