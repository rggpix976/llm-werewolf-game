import test from "node:test";
import assert from "node:assert/strict";
import { WerewolfGame } from "../src/gameEngine.mjs";
import { PseudoResponseProvider } from "../src/responseProvider.mjs";
import { buildNpcResponseRequest } from "../src/responseGenerator.mjs";
import { validateNpcResponseRequest } from "../src/validator.mjs";
import { OpenAIResponseProvider } from "../src/openaiProvider.mjs";

// village9 fixed roles: npc1/npc2 werewolf, npc3 seer, npc4 medium,
// npc5 knight, npc6 madman, npc7/npc8/npc9 citizen.
function village9(provider = new PseudoResponseProvider()) {
  return WerewolfGame.create({ seed: 9, scenario: "village9", shuffleRoles: false, responseProvider: provider });
}

test("genuine knight counter-claim during discussion carries no vote-time narration (playtest 33)", async () => {
  const provider = {
    name: "counter-claim-test",
    async generateResponse(request) { return new PseudoResponseProvider().generateResponse(request); },
    async chooseAction(request) {
      return { choiceId: request.decisionPoint === "real_knight_counter_claim" ? "counter_claim" : "stay_silent" };
    }
  };
  const game = village9(provider);
  const knight = game.getPlayer("npc5");
  knight.knownInfo.push({
    day: 1, type: "knight_guard", visibility: "private", shareable: false,
    targetId: "npc7", targetName: game.getPlayer("npc7").name,
    text: `護衛記録: ${game.getPlayer("npc7").name}を守った。`
  });
  const fake = { day: 2, actorId: "npc1", actorName: game.getPlayer("npc1").name, role: "knight", results: [{ night: 1, targetId: "npc7", result: "guarded" }] };

  const claim = await game.resolveRealKnightCounterDecision(fake);

  assert.ok(claim);
  assert.equal(claim.role, "knight");
  assert.equal(
    game.state.playerLog.some((entry) => entry.message.includes("投票が固まる直前")),
    false
  );
  assert.equal(
    game.state.playerLog.some((entry) => entry.message.startsWith(`${knight.name}: `)),
    true
  );
});

test("vote-time rescue claim keeps the just-before-the-vote narration", () => {
  const game = village9();
  const seer = game.getPlayer("npc3");
  const claim = game.registerRescueClaim(seer);
  assert.ok(claim);
  assert.equal(
    game.state.playerLog.some((entry) => entry.message.includes(`投票が固まる直前、${seer.name}が名乗り出た。`)),
    true
  );
});

test("response materials carry the alive/dead roster through validation to the provider (playtest 33)", () => {
  const game = village9();
  game.getPlayer("npc3").alive = false;
  const npc = game.getPlayer("npc7");

  const { request, promptPreview } = buildNpcResponseRequest(npc, game.state, "今日は誰を見てる？");

  assert.deepEqual(request.context.roster.dead, [{ id: "npc3", name: game.getPlayer("npc3").name }]);
  assert.equal(request.context.roster.alive.some((entry) => entry.id === "npc3"), false);
  assert.equal(request.context.roster.alive.length, 8);
  assert.match(promptPreview, /ROSTER: alive=.*dead=.*冴島大河/);

  const validated = validateNpcResponseRequest(request);
  assert.deepEqual(validated.context.roster, request.context.roster);

  const safeInput = new OpenAIResponseProvider({ apiKey: "test" })._extractSafeInput(validated);
  assert.deepEqual(safeInput.context.roster, request.context.roster);
});
