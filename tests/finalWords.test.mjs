import assert from "node:assert/strict";
import test from "node:test";
import { CAST_ROSTER, castMemberById } from "../src/cast.mjs";
import { WerewolfGame } from "../src/gameEngine.mjs";

// D-044: deterministic per-character final words on execution and on the
// morning discovery of a night kill. Lines come from cast data only, never
// from the hidden role, so they cannot leak genuine vs fake vs wolf.

// village9 fixed roles: npc1/npc2 werewolf, npc3 seer, npc4 medium,
// npc5 knight, npc6 madman, npc7/npc8/npc9 citizen.
function village9() {
  return WerewolfGame.create({ seed: 9, scenario: "village9", shuffleRoles: false });
}

function finalWordsInfo(game) {
  return game.state.publicInfo.filter((info) => info.type === "final_words");
}

test("final words: every roster member carries execution, attack, and claimed lines", () => {
  for (const member of CAST_ROSTER) {
    assert.ok(member.finalWords, `${member.id} has finalWords`);
    assert.equal(member.finalWords.execution.length, 2, `${member.id} execution variants`);
    for (const line of [...member.finalWords.execution, member.finalWords.attack, member.finalWords.claimed]) {
      assert.equal(typeof line, "string", `${member.id} line is a string`);
      assert.ok(line.length > 0, `${member.id} line is non-empty`);
    }
    assert.notEqual(member.finalWords.execution[0], member.finalWords.execution[1], `${member.id} variants differ`);
  }
});

test("final words: execution speaks before the execution notice", async () => {
  const game = village9();
  for (const voter of game.getAlivePlayers()) {
    voter.suspicionScores = { npc7: 3 };
  }
  await game.dispatchPlayerAction({ type: "advance_vote" });
  assert.equal(game.getPlayer("npc7").alive, false);

  const messages = game.state.playerLog.map((entry) => entry.message);
  const words = castMemberById("npc7").finalWords.execution;
  const spoken = messages.find((message) => words.some((line) => message === `足立宏一: ${line}`));
  assert.ok(spoken, "executed NPC speaks a final line");
  assert.ok(messages.indexOf(spoken) < messages.indexOf("足立宏一が処刑されました。"));

  const info = finalWordsInfo(game);
  assert.equal(info.length, 1);
  assert.equal(info[0].actorId, "npc7");
  assert.equal(info[0].deathCause, "execution");
});

test("final words: a public claimant uses the claimed variant", async () => {
  const game = village9();
  game.getPlayer("npc8").publicClaims.push({ role: "seer", day: 1, results: [] });
  for (const voter of game.getAlivePlayers()) {
    voter.suspicionScores = { npc8: 3 };
  }
  await game.dispatchPlayerAction({ type: "advance_vote" });
  assert.equal(game.getPlayer("npc8").alive, false);

  const claimed = castMemberById("npc8").finalWords.claimed;
  const messages = game.state.playerLog.map((entry) => entry.message);
  assert.ok(messages.includes(`向田紗栄子: ${claimed}`));
  const dev = game.state.developerLog.find((entry) => entry.kind === "final_words");
  assert.equal(dev.detail.variant, "claimed");
});

test("final words: night kill leaves the attack line after the discovery", async () => {
  const game = village9();
  for (const voter of game.getAlivePlayers()) {
    voter.suspicionScores = { npc7: 3 };
  }
  await game.dispatchPlayerAction({ type: "advance_vote" });
  for (const wolf of [game.getPlayer("npc1"), game.getPlayer("npc2")]) {
    wolf.suspicionScores = { npc9: -5 };
  }
  await game.dispatchPlayerAction({ type: "run_night" });
  assert.equal(game.getPlayer("npc9").alive, false);

  const attack = castMemberById("npc9").finalWords.attack;
  const messages = game.state.playerLog.map((entry) => entry.message);
  const discovery = messages.indexOf("夜が明けました。趙天佑が無残な姿で発見されました。");
  assert.ok(discovery >= 0);
  assert.equal(messages[discovery + 1], `趙天佑: ${attack}`);

  const info = finalWordsInfo(game).filter((entry) => entry.deathCause === "werewolf_attack");
  assert.equal(info.length, 1);
  assert.equal(info[0].actorId, "npc9");
});
