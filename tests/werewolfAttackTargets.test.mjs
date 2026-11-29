import test from "node:test";
import assert from "node:assert/strict";
import { WerewolfGame } from "../src/gameEngine.mjs";
import { PseudoResponseProvider } from "../src/responseProvider.mjs";

// Werewolves are never attack targets on any path (playtest 30: the
// acting wolf's own fake seer claim was the first public seer claim,
// so the claimed-seer branch bit the wolf himself and ended the game).
// Fixed village9 roles: npc1/npc2 werewolf, npc3 seer, npc4 medium,
// npc5 knight, npc6 madman, npc7/npc8/npc9 citizens.

function village9() {
  return WerewolfGame.create({ seed: 9, scenario: "village9", shuffleRoles: false, responseProvider: new PseudoResponseProvider() });
}

function addClaim(game, player, role, results = []) {
  const claim = { day: game.state.day, actorId: player.id, actorName: player.name, role, results };
  player.publicClaims.push(claim);
  game.state.publicInfo.push({ type: "public_claim", actorId: player.id, actorName: player.name, text: `${player.name}がCOをした。`, claim });
  return claim;
}

function attacks(game) {
  return game.state.developerLog.filter((entry) => entry.kind === "werewolf_attack" && !entry.detail?.skipped);
}

function decisions(game) {
  return game.state.developerLog.filter((entry) => entry.kind === "werewolf_attack_decision");
}

// The acting wolf (npc1) rates every villager 5 except npc9 at -5, so
// the lowest-suspicion fallback always lands on npc9.
function steerNight(game) {
  game.getPlayer("npc3").suspicionScores = { npc7: 100 };
  game.getPlayer("npc1").suspicionScores = { npc3: 5, npc4: 5, npc5: 5, npc6: 5, npc7: 5, npc8: 5, npc9: -5 };
  game.getPlayer("npc5").suspicionScores = { npc1: -5, npc2: 5, npc3: 5, npc4: 5, npc6: 5, npc7: 5, npc8: 5, npc9: 5 };
}

test("attack targets: the acting wolf's own fake seer claim is not a target", async () => {
  const game = village9();
  steerNight(game);
  addClaim(game, game.getPlayer("npc1"), "seer");
  addClaim(game, game.getPlayer("npc3"), "seer");
  await game.runNight();
  assert.equal(attacks(game)[0].detail.targetId, "npc9");
  assert.equal(attacks(game)[0].detail.reason, "lowest_suspicion_target_to_keep_suspects_alive");
  assert.equal(game.getPlayer("npc1").alive, true);
});

test("attack targets: the partner wolf's seer claim is not a target either", async () => {
  const game = village9();
  steerNight(game);
  addClaim(game, game.getPlayer("npc2"), "seer");
  await game.runNight();
  assert.equal(attacks(game)[0].detail.targetId, "npc9");
  assert.equal(game.getPlayer("npc2").alive, true);
});

test("attack targets: the lowest-suspicion fallback skips the partner wolf", async () => {
  const game = village9();
  steerNight(game);
  game.getPlayer("npc1").suspicionScores.npc2 = -10;
  game.getPlayer("npc1").suspicionScores.npc9 = 0;
  await game.runNight();
  assert.equal(attacks(game)[0].detail.targetId, "npc9");
  assert.equal(game.getPlayer("npc2").alive, true);
});

test("attack targets: no knight-attack decision when the only knight claimant is the partner wolf", async () => {
  const game = village9();
  steerNight(game);
  addClaim(game, game.getPlayer("npc2"), "knight");
  await game.runNight();
  assert.equal(decisions(game).length, 0);
  assert.equal(attacks(game)[0].detail.targetId, "npc9");
});

test("attack targets: a villager seer claimant is still attacked as before", async () => {
  const game = village9();
  steerNight(game);
  addClaim(game, game.getPlayer("npc3"), "seer");
  await game.runNight();
  // The knight guards the claimed seer, so the attack is prevented,
  // but the target choice itself is unchanged.
  assert.equal(attacks(game)[0].detail.targetId, "npc3");
  assert.equal(attacks(game)[0].detail.guarded, true);
  assert.equal(game.getPlayer("npc3").alive, true);
});
