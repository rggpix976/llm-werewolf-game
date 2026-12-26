import assert from "node:assert/strict";
import test from "node:test";
import { RELATIONSHIP_NOTES, relationshipNoteFor } from "../src/cast.mjs";
import { WerewolfGame } from "../src/gameEngine.mjs";
import { OpenAIResponseProvider } from "../src/openaiProvider.mjs";
import { buildNpcResponseRequest } from "../src/responseGenerator.mjs";
import { validateNpcResponseRequest } from "../src/validator.mjs";

// Character-voice slice 3 (D-046, 2026-12-26): relationship notes reach
// the provider when the reply touches that person. Words and heat only.

test("relationship notes cover the approved pairs", () => {
  assert.ok(relationshipNoteFor("npc3", "npc2").includes("義兄弟"));
  assert.ok(relationshipNoteFor("npc2", "npc1").includes("桐生ちゃん"));
  assert.ok(relationshipNoteFor("npc12", "npc1").includes("対抗心"));
  assert.ok(relationshipNoteFor("npc11", "npc4").includes("忠誠"));
  assert.ok(relationshipNoteFor("npc5", "npc6").includes("ナンバ"));
  assert.equal(relationshipNoteFor("npc1", "npc9"), null);
  for (const key of Object.keys(RELATIONSHIP_NOTES)) {
    assert.match(key, /^npc\d+>npc\d+$/);
  }
});

test("notes for mentioned players survive validation to the provider", () => {
  const game = WerewolfGame.create({ seed: 9, scenario: "village9", shuffleRoles: false });
  const majima = game.getPlayer("npc2");
  const kiryu = game.getPlayer("npc1");
  const { request } = buildNpcResponseRequest(majima, game.state, `${kiryu.name}は怪しいと思う？`);

  const note = request.context.relationshipNotes.find((entry) => entry.targetId === "npc1");
  assert.ok(note, "note about Kiryu is present");
  assert.equal(note.targetName, kiryu.name);

  const validated = validateNpcResponseRequest(request);
  assert.equal(validated.context.relationshipNotes.length, request.context.relationshipNotes.length);

  const provider = new OpenAIResponseProvider({ apiKey: "test" });
  const safe = provider._extractSafeInput(validated);
  assert.equal(safe.context.relationshipNotes.length, request.context.relationshipNotes.length);
  assert.ok(provider._getFixedInstructions().includes("RELATIONSHIP"));
});
