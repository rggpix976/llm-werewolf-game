import test from "node:test";
import assert from "node:assert/strict";
import { WerewolfGame } from "../src/gameEngine.mjs";
import { CAST_ROSTER, normalizeAddressForms } from "../src/cast.mjs";

// D-039: address forms are canon (finalized from the source material),
// but the provider receives them only as a prompt instruction and
// sometimes drifts (playtest 32, 2026-12-15: 真島 called 足立
// 「足立ちゃん」; 冴島 used 「真島さん」 and 「兄弟」 in one line; 難波 said
// 「春日さん」). Provider-composed speech is normalized deterministically
// after generation; engine claim announcements stay verbatim (D-036).

const players9 = CAST_ROSTER.slice(0, 9);
const member = (id) => CAST_ROSTER.find((entry) => entry.id === id);
const norm = (speakerId, text, players = players9) =>
  normalizeAddressForms(member(speakerId), players, text);

test("address normalization: playtest 32 drift is rewritten to canon", () => {
  assert.equal(
    norm("npc2", "気になっとるのは足立ちゃんや、今日はそこ見たいんや。"),
    "気になっとるのは足立や、今日はそこ見たいんや。"
  );
  assert.equal(
    norm("npc3", "真島さんは怪しい思うとる。今日は兄弟を先に見る。"),
    "兄弟は怪しい思うとる。今日は兄弟を先に見る。"
  );
  assert.equal(norm("npc6", "今日は春日さんに入れる。"), "今日は春日に入れる。");
  assert.equal(
    norm("npc9", "真島吾朗は怪しいと思っています。今いちばん気になるのは春日一番です。"),
    "真島さんは怪しいと思っています。今いちばん気になるのは春日くんです。"
  );
});

test("address normalization: canonical forms are preserved exactly", () => {
  assert.equal(norm("npc4", "俺は桐生さんを少し気にしている。"), "俺は桐生さんを少し気にしている。");
  assert.equal(norm("npc5", "今日はナンバに入れる。サッちゃんも見てる。"), "今日はナンバに入れる。サッちゃんも見てる。");
  assert.equal(norm("npc8", "ナンちゃんといっちゃんと趙は大丈夫。"), "ナンちゃんといっちゃんと趙は大丈夫。");
  assert.equal(norm("npc1", "真島の兄さんか。冴島、任せろ。"), "真島の兄さんか。冴島、任せろ。");
  assert.equal(norm("npc2", "桐生ちゃん、兄弟、見とるで。"), "桐生ちゃん、兄弟、見とるで。");
});

test("address normalization: other speakers' nicknames do not leak", () => {
  // サッちゃん is canonical for 春日/難波/趙, not for 足立.
  assert.equal(norm("npc7", "サッちゃんが怪しい。真島が一番臭う。"), "紗栄子が怪しい。真島が一番臭う。");
  // 桐生ちゃん is 真島's form; 春日 says 桐生さん.
  assert.equal(norm("npc5", "桐生ちゃんは違うと思う。"), "桐生さんは違うと思う。");
  // 春日くん is 趙's form; 紗栄子 says いっちゃん.
  assert.equal(norm("npc8", "春日くんも大丈夫よ。"), "いっちゃんも大丈夫よ。");
});

test("address normalization: generic words are not mangled", () => {
  // 「兄弟」 as a common noun from a speaker who does not use it as an
  // address form stays untouched.
  assert.equal(norm("npc4", "兄弟のことは知らない。"), "兄弟のことは知らない。");
  // ハン inside ハンサム is not the player; ハンさん from 春日 is ハンジュンギ.
  const withHan = [...players9.slice(0, 8), member("npc10")];
  assert.equal(norm("npc5", "ハンサムな人だ。ハンさんは冷静だね。", withHan), "ハンサムな人だ。ハンジュンギは冷静だね。");
});

test("address normalization: provider speech on the ask path is normalized", async () => {
  const provider = {
    name: "drift-stub",
    async generateResponse() {
      return { text: "ほんま、気になっとるのは足立ちゃんや。桐生さんも見とるで。", providerName: "drift-stub" };
    },
    async chooseAction() {
      return { choiceId: "stay_silent", providerName: "drift-stub" };
    }
  };
  const game = WerewolfGame.create({ seed: 9, scenario: "village9", shuffleRoles: false, responseProvider: provider });
  const response = await game.dispatchPlayerAction({ type: "ask_npc", target: "npc2", input: "おはよう" });
  // 真島 canon: 足立 (plain), 桐生ちゃん (exception).
  assert.equal(response.result.text, "ほんま、気になっとるのは足立や。桐生ちゃんも見とるで。");
  assert.ok(game.state.playerLog.some((entry) => entry.message.includes("気になっとるのは足立や")));
});

test("address normalization: possessive glued to canonical form is not rewritten (playtest 2026-12-26)", () => {
  // Provider wrote 「真島の兄弟は」 meaning the sworn brother; rewriting
  // 真島 to the canonical 兄弟 produced 「兄弟の兄弟は」.
  assert.equal(
    norm("npc3", "ふっ...真島の兄弟は、俺も少し引っかかっとる。"),
    "ふっ...真島の兄弟は、俺も少し引っかかっとる。"
  );
  assert.equal(
    norm("npc3", "兄弟の真島は引っかかる。"),
    "兄弟の真島は引っかかる。"
  );
  // Plain mentions still normalize.
  assert.equal(norm("npc3", "真島は引っかかる。"), "兄弟は引っかかる。");
});

test("self-reference by name is rewritten to the first person (playtest 2026-12-26)", () => {
  assert.equal(
    norm("npc1", "だが今日は趙を見てる。桐生を吊る話に乗る気はねえ。"),
    "だが今日は趙を見てる。俺を吊る話に乗る気はねえ。"
  );
  assert.equal(norm("npc8", "紗栄子は反対よ。"), "私は反対よ。");
  // Self-introduction shape stays.
  assert.equal(norm("npc1", "俺は桐生一馬だ。"), "俺は桐生一馬だ。");
  // Another speaker naming Kiryu is untouched by the self rule.
  assert.equal(norm("npc5", "桐生さんを吊りたい。"), "桐生さんを吊りたい。");
});
