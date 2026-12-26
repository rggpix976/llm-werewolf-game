import assert from "node:assert/strict";
import test from "node:test";
import { castMemberById } from "../src/cast.mjs";
import { OpenAIResponseProvider } from "../src/openaiProvider.mjs";

// Character-voice slice 2 (2026-12-26): catchphrases, endings, laughter,
// and first-person pronouns strengthened from the source material's voice
// lists, approved by the user. Majima's first person is unified to 俺 in
// this game; Zhao's is 俺.

test("voice profiles carry the approved speech traits", () => {
  const traits = {
    npc1: ["感嘆符は使わない", "じゃねえ"],
    npc2: ["『俺』で統一", "ヒヒッ", "イヒヒヒ"],
    npc3: ["ふっ…", "ごっつい", "ええかんじや"],
    npc4: ["すまん"],
    npc5: ["おめえら", "ヘヘヘ", "〜ぜ"],
    npc8: ["〜わ"],
    npc9: ["一人称は『俺』"],
    npc10: ["美しさ"],
    npc11: ["ふっ…", "無駄ですよ"],
    npc12: ["ケジメ", "桐生への対抗心"]
  };
  for (const [id, needles] of Object.entries(traits)) {
    const profile = castMemberById(id).voiceProfile;
    for (const needle of needles) {
      assert.ok(profile.includes(needle), `${id} voiceProfile includes ${needle}`);
    }
  }
  assert.ok(!castMemberById("npc2").voiceProfile.includes("一人称は『ワシ』"));
  assert.ok(!castMemberById("npc3").voiceProfile.includes("『……ああ』"));
});

test("fixed instructions keep catchphrases occasional", () => {
  const provider = new OpenAIResponseProvider({ apiKey: "test" });
  const instructions = provider._getFixedInstructions();
  assert.ok(instructions.includes("口癖や笑い声は数回に一度程度に抑え"));
});
