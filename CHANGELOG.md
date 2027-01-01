# Changelog

## 2027-01-01 — Gemini provider for development (D-057)

- LLM_PROVIDER=gemini (GEMINI_API_KEY, default gemini-2.5-flash) for free-tier development playtests; shared instructions/fallback with OpenAI.

## 2027-01-01 — Fake dead-target results, suspected reactions, visible silence (D-056)

- Fabricated seer filler results may name dead players; suspected NPCs react in character; withholding claimants announce the silence without suspicion points.

## 2027-01-01 — Clarify ambiguous proposals once (D-055)

- Provider instruction: when the player's wording is ambiguous enough to flip the reply, ask once with the interpretation attached; after that, state the interpretation and proceed.
- Validation: npm test 1090/1090 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-31 — AI-chosen portrait expression (D-054)

- Ordinary NPC speech carries an AI-chosen expression (normal/smile/anger/confused/surprised) via a marker line stripped before display; final words keep scene-fixed expressions; keyword cues are the fallback.
- Validation: npm test 1090/1090 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-31 — Placeholder expression artwork

- Procedural placeholder faces for all twelve cast members x seven expressions, so expression switching can be checked visually before real artwork exists.
- Validation: npm test 1090/1090 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-31 — Expression variants for the portrait stage

- Seven expressions: normal, smile, anger, confused, surprised, executed, attacked. The scene picks the variant (execution/attack final words, claims, laughter, anger, surprise, confusion) and a label on the stage shows the choice.
- Artwork convention: public/portraits/<castId>/<expression>.png (see public/portraits/README.md); missing files fall back to the silhouette.
- Validation: npm test 1090/1090 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-31 — Subtitle overlays the portrait

- The portrait keeps a fixed scale; the name and subtitle overlay its lower part, covering more of it as the line grows instead of shrinking it.
- Validation: npm test 1090/1090 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-31 — Portrait stage with subtitle

- A portrait panel sits right of the board at the vote panel's width: the current speaker stands there (silhouette placeholder, tinted per speaker) with their line as a subtitle synced to the typewriter reveal. The board keeps the full scrollable log. Expression artwork can replace the silhouette later.
- Validation: npm test 1090/1090 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-31 — Opening narration

- The opening line now sets the scene: nine people who wandered into the village, rumors of wolves at its edge, and the player as the village chief who must lead it.
- Validation: npm test 1090/1090 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-31 — Random village members (D-053)

- Each new game draws its members at random from the twelve-member roster; no selection screen.
- Validation: npm test 1090/1090 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-27 — Typewriter for every utterance

- Claim announcements (CO) and the player's own questions now type out too, not only NPC speech, so the board feels like everyone is writing live. System notices such as vote results stay instant.
- Validation: npm test 1090/1090 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-27 — Hide queued typewriter cards until their turn

- Chained speech cards no longer appear empty ahead of time, which spoiled who speaks next; each card appears when its typing starts.
- Already-typed cards no longer re-type from the first conversation on later questions; typed state is tracked by log position because card nodes are recreated on re-render.
- Validation: npm test 1090/1090 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-27 — Typewriter speech presentation (D-042 tuning)

- New speech cards reveal one character at a time (25 ms per character) with a 1.2 s pause before the next speaker, so chained reactions feel like a live conversation.
- Presentation only; skipped when the page is not visible.
- Validation: npm test 1090/1090 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-27 — Endgame vote survival (D-052)

- With four or fewer living NPCs, a voter who would be executed reads the votes and switches to a saving target when one exists.
- Validation: npm test 1090/1090 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-27 — Reaction chain up to four speakers (D-051)

- The individual-question reaction chain continues while new names appear, up to four chained speakers, never repeating a speaker.
- Validation: npm test 1088/1088 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-26 — Chained reaction after individual questions (D-050)

- On an individual question, a living player named in the answer speaks once in reaction, so the conversation continues without prompting every turn.
- Validation: npm test 1087/1087 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-26 — Broadcast speaking order (D-049)

- Broadcast speaking order follows the conversation: first speaker from public-information tiers (blacked today, claimants, everyone else; shuffled within a tier), then each declared target answers next, reacting to the preceding speech. Hidden information never moves the order.
- Validation: npm test 1085/1085 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-26 — Genuine seer morning silence (D-048)

- The genuine seer occasionally withholds a morning result, judged from the board: never with a black result in hand, never while a rival claimant is public, 5% on a white-only morning. A silent morning is suspicious but no longer proof of a fake.
- Validation: npm test 1082/1082 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-26 — Fake seer follow-up publication (D-047)

- Existing fake seer claimants now get a follow-up publication choice every morning, even when the genuine seer published nothing. Silence alone no longer exposes the fake.
- Validation: npm test 1078/1078 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-26 — Question-pressure direction fix

- 「Xに疑われているよ」 no longer raises suspicion of X: the suspector does not take question pressure, the addressee of an individual question does, and a broadcast suspector mention pressures nobody.
- イッチ added as a Kasuga alias.
- Validation: npm test 1075/1075 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-26 — Speech polish fixes

- Address normalization no longer rewrites a variant glued to the canonical form with の （真島の兄弟 no longer becomes 兄弟の兄弟）.
- A passing mention of グレー （グレーではないけど, グレー護り) no longer triggers a strategy reply; only proposal shapes count.
- Self-reference by name is rewritten to the first person （桐生を吊る話 → 俺を吊る話）.
- Validation: npm test 1071/1071 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-26 — Relationship reactions (D-046)

- Directed relationship notes (sworn brothers, rivalries, loyalties, trusts) now colour an NPC's wording when the reply touches that person, via context.relationshipNotes and fixed instruction rule 9. Stance, scores, and votes are untouched.
- Validation: npm test 1069/1069 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-26 — Catchphrase and ending strengthening (D-045)

- Voice profiles now carry concrete speech traits from the source voice lists: laughter, endings, signature words, and first-person unification （真島 and 趙 both 俺 in this game).
- The fixed provider instruction caps catchphrases and laughter to roughly one reply in several.
- Validation: npm test 1067/1067 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-26 — Final words on execution and night death (D-044)

- A dying NPC speaks one deterministic set line in character: before the execution notice when voted out, after the morning discovery when killed at night. Two execution variants rotate by day and cast number; a public claimant uses the claimed variant.
- Lines are chosen from cast data only, never the hidden role, so genuine, fake, and wolf deaths read the same way. No provider call, no suspicion or vote effect.
- Validation: npm test 1065/1065 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-26 — 9-player village is the default scenario

- The scenario selector now defaults to 9人村； reloading the page no longer resets to the 5-player village. The 5-player option remains selectable.
- Validation: npm test 1061/1061 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-26 — Controls left, vote results right

- Follow-up to the side-by-side layout, directed while looking at the screen: the question/vote controls move to the left (nearer the centre, since they are operated) and the read-only vote results to the right; widths swap with them (3fr:2fr). CSS only.
- Validation: npm test 1061/1061 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-26 — Vote results and controls side by side

- Desktop layout tuning under D-042: the vote-results panel and the question/vote controls now share one row at the same height below the bulletin board (2fr:3fr, controls wider), instead of stacking; the board gains the reclaimed height. Narrow screens still stack. CSS only.
- Validation: npm test 1061/1061 PASS; npm run sample audit 6/6 PASS; git diff --check clean. No live LLM API calls.

## 2026-12-18 — Seer results outrank the score table (D-043)

- Playtest 36: the genuine seer published a black, then argued and voted for his night-1 white, because claim charges and contradiction penalties had accumulated on her until she tied the black target in his own score table. In `chooseTopSuspect` (vote and spoken stance), a genuine seer now always tops a living divined-black player and never chooses a living divined-white player while anyone else remains. Scores unchanged; fake claimants unaffected.
- Added `tests/seerResultPriority.test.mjs` (5 tests: black beats tied/leading white, white excluded, all-white fallback, dead black ignored, non-seer unaffected).
- Validation: npm test 1061/1061 PASS; npm run sample all six audit checks PASS; git diff --check clean. No live LLM API calls.

## 2026-12-18 — Japanese bulletin board (D-042)

- Localized the browser controls, roster, public claims, vote results, and developer panel. The board shows one card per entry with character initials and names.
- Moved the roster to a scrollable sidebar and the controls below the board. Narrow screens stack the roster above the board.

## 2026-12-16 — Claim-order points apply once; dead-target results published (D-041)

- Follow-up publications no longer carry the claim-order charge: the −3/+2/+4 pricing applies only to an actor's first claim of a role. Before, an uncontested claimant stacked −3 every morning and a contested genuine seer — who publishes every morning by engine rule — accumulated +4 alone while fakes could stay silent for free, the reverse of the human read. Publishing now never costs suspicion and silence never gains it.
- The proactive seer claim announces results about dead players too (previously withheld under D-013, so a seer whose target was bitten could not claim first that morning). Ask and rescue paths already included them.
- Tests: claimOrderSuspicion follow-up test rewritten to the free-publication spec plus a no-stacking test; proactiveSeerClaim dead-target tests flipped to the publish spec; rescueClaim madman-counter setup now gates the proactive path off to reach the vote unclaimed; claimRivalryReversal follow-up assertion updated.
- Validation: npm test 1056/1056 PASS; npm run sample all six audit checks PASS; git diff --check clean. No live LLM API calls.

## 2026-12-16 — Later claims are doubted more (D-040)

- Claim-order suspicion reworked after playtest 34: two identical fake seer claims (same fabricated black) drew every vote onto the earlier claimant, because the old scheme charged every existing rival +2 on each new claim (three claimants totalled +1 / +4 / +2). The charge now falls only on the arriving claim, +2 per same-role claimant already public: first claimant keeps the −3 bonus, second +2, third +4. Existing claimants are never re-charged. Result shifts (D-037/D-038) and contradiction charges unchanged.
- Added `tests/claimOrderSuspicion.test.mjs` (2 tests: the playtest-34 three-identical-claims shape pricing −3/+2/+4, follow-up claim charged by rivals still public). Seven existing assertions updated to the new arithmetic across claimRivalryReversal, disprovenClaimPenalty, fakeMediumClaim, knightClaimHistory and rescueClaim.
- Validation: npm test 1055/1055 PASS; npm run sample all six audit checks PASS; git diff --check clean. No live LLM API calls.

## 2026-12-16 — Playtest 33 fixes: counter-claim narration and alive/dead roster (bug fix)

- The genuine knight's counter-claim during day discussion reused the vote-time rescue registration and printed 「投票が固まる直前、Xが名乗り出た。」 outside any vote scene. The narration now belongs to the vote-time rescue claim only; the counter-claim announces with the claim line alone, like every other day-start claim.
- Response materials now always carry the public alive/dead roster (`context.roster`, passed through the validator allowlist into the provider input, with a fixed instruction never to treat the dead as suspicion or vote targets). Playtest 33 showed the mentioned-name evidence selection dropping the death announcements, so NPCs hedged about the dead seer as if he were still a discussion target and the next speaker echoed it.
- Added `tests/playtest33Fixes.test.mjs` (3 tests: counter-claim without vote narration, vote-time rescue narration kept, roster chained request → validation → provider input).
- Validation: npm test 1053/1053 PASS; npm run sample all six audit checks PASS; git diff --check clean. No live LLM API calls.

## 2026-12-15 — Address forms enforced by deterministic rewrite (D-039)

- Provider-composed NPC speech is normalized after generation: known name variants (full name, call name, alias, another speaker's exception form, optional honorific) rewrite to the speaker's canonical address form from the D-034 table. Playtest 32 drift （足立ちゃん from 真島, 真島さん/兄弟 in one 冴島 line, 春日さん from 難波) can no longer reach the player. Engine claim announcements stay verbatim (D-036); restatements, strategy replies, persuasion acknowledgments and pseudo template speech normalize with everything else.
- Added `tests/addressFormNormalization.test.mjs` (5 tests: playtest-32 examples, canon preservation, nickname non-leakage, generic-word safety, ask-path integration). Fifteen existing assertions that pinned full names in template speech now pin the canonical address forms.
- Validation: npm test 1050/1050 PASS; npm run sample all six audit checks PASS; git diff --check clean. No live LLM API calls.

## 2026-11-29 — Werewolves are never attack targets (bug fix)

- Playtest 30 ended when the last werewolf bit himself: his own fake seer claim was the game's first public seer claim, and the claimed-seer branch of the attack rule took its target straight from the claim record without the candidate filter the other branches use. Attack candidates are now the living non-werewolves on every path: the claimed-seer branch only counts while the claimant is inside that set, the lowest-suspicion fallback already used it, and the D-022 knight-attack decision no longer offers a knight claimant who is a werewolf (previously a partner who fake-claimed knight could be chosen — a spec the 2026-11-29 decision explicitly replaced, accepting that target selection now quietly avoids wolves the acting wolf cannot identify).
- Added `tests/werewolfAttackTargets.test.mjs` (5 tests): the acting wolf's own fake seer claim, the partner's seer claim, the partner as the lowest-suspicion fallback, and a partner-only knight claim (no decision offered) all resolve to a villager target, while a villager seer claimant is still attacked as before. One existing D-022 test updated to the new spec.
- Validation: npm test 1045/1045 PASS; npm run sample all six audit checks PASS; git diff --check clean. No live LLM API calls.

## 2026-11-28 — Rival-claimant results carry no weight; earlier results cancelled on rivalry (D-038)

- Playtest 28 showed a fabricated black aimed at a fellow seer claimant deciding an execution, although such a result only restates the rivalry (a rival claimant is already known to be a werewolf or the madman). A seer result whose target already holds a same-role public claim now never moves suspicion; the rivalry stays priced by the uniform claimant/rival charges.
- Applied seer-result shifts are recorded in a new `state.claimResultEffects` ledger with exact per-observer deltas. When a claim puts its actor into a rivalry, the rivals' earlier results on the actor — published while the actor was an unclaimed gray — are cancelled exactly (developer event `claim_result_reversed`). The trigger is the public claim itself, not a hidden truth; no other claim effect is ever reversed, and resolved votes/waves stand. The ledger stays out of the public snapshot.
- Added `tests/claimRivalryReversal.test.mjs` (5 tests): rival-aimed results add nothing beyond the rival charge and never enter the ledger; black and white results on a gray are cancelled when the target counter-claims (both trust tiers converge to the bare claimant charge); reversal fires once while later gray results still land; the ledger is snapshot-excluded. Two existing assertions in `tests/rescueClaim.test.mjs` updated to the intended new arithmetic, with the decomposition spelled out in comments.
- Validation: npm test 1040/1040 PASS; npm run sample all six audit checks PASS; git diff --check clean. No live LLM API calls.

## 2026-11-25 — Per-observer seer-result trust (D-037)

- Playtest 27 showed the convergence limit of uniform claim effects: one genuine black result moved every observer by the same +4, the target's scores lined up at 6–8 village-wide, and the vote piled up 7-to-1. Each roster member now carries `claimTrust` (trusting / standard / skeptical, 4/4/4), and a published seer result shifts an observer's suspicion by 6 / 4 / 2 (halved to 3 / 2 / 1 when contested). Only the result shifts scale — the claimant bonus/charge, rival charges and contradiction charges stay uniform, and NPCs without roster data stay "standard" (previous behaviour).
- Added `tests/claimTrust.test.mjs` (4 tests): roster assignment and accessor defaults, uncontested black and white results landing at 6/4/2 and −6/−4/−2 by observer, and contested results halving to 3/2/1. Two existing assertions updated to the intended new weights (a trusting observer in the contradiction test; a skeptical observer in the proactive-claim test).
- Validation: npm test 1035/1035 PASS; npm run sample all six audit checks PASS; git diff --check clean. No live LLM API calls.

## 2026-11-25 — Ask-path claim delivery, fabricated medium grammar, Daigo addresses (D-036)

- Bug (playtest 26): a claim prepared on the ask path registered even when the provider-composed answer never announced it — the genuine medium's medium claim took effect (suspicion, contradiction notice, dashboard marker, other NPCs' materials) while her spoken answer listed only the other claimants. A prepared ask-path claim announcement is now delivered verbatim as engine-published text (the claimant's set phrases) without provider composition, so registration and announcement can never diverge; restatements still compose normally.
- Fix: fabricated medium lines take the character's sentence ending only after the noun form (「…は人狼だ。」); after the negated form the ending broke the grammar (「…は人狼ではないだ。」 → 「…は人狼ではない。」).
- Data: 堂島大吾's address exceptions now name his superiors （桐生さん / 真島さん / 冴島さん), matching his address note; the empty table had resolved his forms to plain names.
- Added `tests/askClaimDelivery.test.mjs` (3 tests): an ask-path claim delivered verbatim with a provider that would answer unrelated text (and is never consulted), the fabricated-medium suffix grammar for white and black results, and Daigo's superior address forms.
- Validation: npm test 1031/1031 PASS; npm run sample all six audit checks PASS; git diff --check clean. No live LLM API calls.

## 2026-11-25 — Claim announcements in per-character set phrases (D-035)

- Real-AI play showed two different characters publishing word-for-word identical seer claims: claim announcements are engine-published texts and never reach provider composition. Each roster member now carries `claimVoice` set phrases (an opening per role, a follow-up lead for seer/medium, and a closing for an initial seer claim), and every claim-text builder — proactive, rescue, ask-path genuine, fabricated, and restatements — assembles set phrase + canonical result lines. NPCs without claimVoice data keep the previous canonical texts.
- Two instruction fixes from the same playtest (OpenAI provider): names written inside baseText or topSuspect must be replaced with the addressForms form when speaking (suspect mentions were copying the written name, bypassing the address table), and the direction of a decided stance must not be softened or flipped (an agreeing strategy reply was composed as a hedged refusal).
- The result lines' sentence ending also follows the character (`claimVoice.resultEnding`: だ / や / だな / だよ / だね; です kept for ハン・ジュンギ and 峯義孝; 難波悠's だな was specified by the user). Nothing in the engine parses claim text — contradictions and suspicion all read the structured results — so the ending is presentation-only.
- Added `tests/claimVoices.test.mjs` (5 tests): roster claimVoice completeness and distinct seer openings, two characters announcing the same result in their own phrases with canonical result lines, the canonical fallback for NPCs without claimVoice, and the new instruction wording.
- Validation: npm test 1028/1028 PASS; npm run sample all six audit checks PASS; git diff --check clean. No live LLM API calls.

## 2026-11-25 — Fix: voice/address materials were stripped before reaching the provider

- Root cause of the flat cast voices in real web play: the web server allowlist-reconstructs every utterance request (`src/validator.mjs`), and `validateNpc` rebuilt the npc object with only the five legacy fields. `voiceProfile`, `callName`, and `addressForms` were silently stripped, so the OpenAI provider received `voiceProfile: null` and the VOICE instruction pointed at material that was never there. The instruction strengthening (PR #107) and dialect pins (PR #108) were therefore inert in web play; unit tests stayed green because they bypass the validator.
- Fix: `validateNpc` now passes the three fields through when present (voiceProfile ≤ 1000 chars, callName ≤ 50, addressForms a bounded string map), still treating them as optional so decision requests and legacy NPCs validate unchanged.
- Added `tests/validatorVoicePassThrough.test.mjs` (3 tests): a real request chained through validation into the provider material, the no-fields legacy shape, and null/malformed handling.
- Validation: npm test 1023/1023 PASS; npm run sample all six audit checks PASS; git diff --check clean. No live LLM API calls.

## 2026-11-25 — Dialect pinning for the cast (D-034 follow-up)

- Real-AI play after PR #107 showed register borrowing: 趙天佑 reused 足立宏一's exact phrasing and rough register, and 難波悠 drifted into Kansai-ben although his voice profile specified no dialect. Each voiceProfile now pins its dialect explicitly （標準語 for ten members — 難波's pin states 関西弁ではない and 趙's adds 軽く飄々と（粗い男言葉にしない）; 関西弁 remains specified only for 真島吾朗 and 冴島大河）.
- The VOICE instruction now also forbids matching other participants' or the player's dialect, register, or phrasing, and states that only members whose voiceProfile specifies Kansai-ben speak it.
- Tests: the roster integrity test now requires every voiceProfile to name its dialect; the instruction test asserts the anti-matching rule.
- Validation: npm test 1020/1020 PASS; npm run sample all six audit checks PASS; git diff --check clean. No live LLM API calls.

## 2026-11-25 — Voice instruction strengthening (D-034 follow-up)

- Reworked the OpenAI provider's fixed instructions after a real-AI game showed cast utterances clinging to the generic base text: baseText now contributes stance and facts only, its wording and register must not be inherited, and a new VOICE rule (second, ahead of grounding) makes voiceProfile the top-priority speaking guide over personality and speechStyle, covering first person, sentence endings and catchphrases. Address forms became their own rule; no instruction content was removed.
- Added one short example line in each character's register to all twelve voiceProfiles.
- Recorded D-034 as merged in PR #106 (docs/INDEX.md).
- Validation: npm test 1020/1020 PASS; npm run sample all six audit checks PASS; git diff --check clean. No live LLM API calls.

## 2026-11-24 — Yakuza cast and voice/address materials (D-034 Slice 1)

- Replaced the generic cast with twelve characters and added explicit ordered selection or pinned plus seeded random fill at game creation, retaining five/nine-player sizes and sample per-id tables.
- Added voiceProfile, callName and per-pair addressForms to utterance requests and OpenAI materials only. Public snapshot shape and decision materials are unchanged.
- Reassigned leans: npc1/4/5/9 neutral, npc2/6/7/8 gray, npc3/10/11/12 roller. Claim, persuasion, board-assessment and strategy algorithms are unchanged.
- Browser UI remains untouched; the web default is the roster's first nine / first five until Slice 2 adds selection UI. Sample questions and existing tests now use the cast names; tie fixtures and text spans preserve their original behavioral checks.
- Review fix: name tiebreaks now use a pinned "ja-JP" collation (`compareNames` in textUtils). A bare `localeCompare` follows the runtime default locale, which orders kanji differently on Linux (en-US) and made fabrication targets platform-dependent; outcomes are now identical everywhere, with a regression test pinning the roster's name order.
- Added fifteen tests (1020 total). Recorded D-033 merged in PR #105 and D-034 Slice 1 in review.
- Validation: npm test 1020/1020 PASS on Linux and Windows; npm run sample all six audit checks PASS; git diff --check clean. No live LLM API calls.


## 2026-11-22 — Board assessment (D-033)

- Added public-only contested seer/medium group detection and board digests, with provider-selected execution-order assessments for every eligible observer, daily state-backed caps, developer events, and safe no-preference fallbacks.
- Direct/broadcast asks and initial/rescue vote casts resolve assessments before use. Shared vote/reply selection can switch within four points after strategy lean; qualifying black-result choices produce the approved execution-order reply and vote declaration. Public snapshots and pseudo preferences are unchanged.
- Added 20 focused tests and corrected the existing village9 progression test to await asynchronous runVote. Recorded D-032 as merged in PR #104 and D-033 as in review.
- Validation: npm.cmd test 1005/1005 PASS; npm.cmd run sample all six audit checks PASS; git diff --check clean. PowerShell blocks npm.ps1, so npm.cmd runs the same scripts. No live API calls or commits.

## 2026-11-22 — Persuasion (D-032)

- Added provider-selected acceptance of player white/black assertions in direct and broadcast questions, with engine-owned -2/+2 suspicion effects, daily decision caps, and matching acknowledgment replies.
- Broadcast vote declarations now offer a separate +1 persuasion wave within the shared four-point margin. Declarations come from engine metadata, never composed provider text; acknowledgments do not cascade.
- Added frozen private-safe requests, reject fallbacks, developer events, and 24 focused regression tests. Pseudo preferences and question pressure remain unchanged. D-031 is recorded as merged in PR #103.
- Validation: npm test 985/985 PASS; npm run sample all six audit checks PASS; git diff --check clean. No live API calls or commits.

## 2026-11-22 — Fabricated claim night cap (D-031)

- Fabricated seer results are now capped at the number of nights that have passed (day - 1) across all of a claimant's publications: the D-029 ask-path extension and the engine's follow-up fabrication both refuse to mint a result once the budget is spent, falling back to the published-results restatement or to no publication. Found in the 2026-11-22 playtest, where a madman published three seer results on day 2.
- Three existing follow-up/extension tests had their timelines made explicit (the follow-up decision driven at the next day start), matching the real day-start flow; asserted behavior is unchanged.
- New `tests/fabricatedClaimNightCap.test.mjs` adds 5 cases pinning the night-cap invariant for fabricated seer, medium, and knight results. Validation: npm test 961/961 PASS, npm run sample all six audit checks PASS, and git diff --check clean. No live API call was made.

## 2026-11-17 — Individual NPC strategy lean (D-030 Phase B)

- Replaced speech-style-derived preferences with individual strategyLean settings in DEFAULT_PLAYERS, preserving runtime template propagation. Missing settings resolve to neutral through the existing sole accessor; vote and reply consumers are unchanged.
- Recorded the final user-approved assignment in D-030 (including Beni=roller and Fumi=neutral) and marked Phase A merged in PR #101, with Phase B in review.
- Updated behavioral fixtures and added runtime roster, style/role independence, and missing-setting coverage. Validation: npm test 956/956 PASS (0 failures, cancelled, skipped, or todo), npm run sample all six audit checks PASS, and git diff --check clean. No live API call was made.

## 2026-11-16 — Personality strategy lean (D-030)

- Centralized personality preferences and the vote/response top-suspect selector. In `village9`, gray and roller preferences switch eligible candidate sides only within four points, preserving suspicion scores and name-order ties.
- Added strategy-proposal agreement/disagreement with the adjusted vote target, shared by direct and broadcast questions; claim publication and maintenance take precedence, and five-player behavior is preserved.
- Validation: `npm test` 954/954 PASS, `npm run sample` all six audit checks PASS, and `git diff --check` clean. No live API call was made.
- Added 13 focused tests and normalized CRLF in the existing rollback-runbook document test for Windows portability. Updated the slice index, including D-029 merged in PR #100.

## Ask-path claim maintenance

- Fixed claimed players falling back to the pre-claim deflection when asked directly for results (D-029): the ask-path claim builder only knew the responder's real role, so a fake claimant could never publish fresh results when asked and was exposed by the "I won't claim yet" wording despite already holding a public claim. Fake claimants now extend their fabricated seer, knight, and medium claims on the ask path under the same engine-owned fabrication rules as the decision points, and any claimed player with nothing fresh restates the published results without re-registering a claim. New `tests/askPathClaimMaintenance.test.mjs` adds 9 cases, bringing the full suite to 941/941; default five-player and sample behavior remain unchanged.

## Fake medium claims and contradiction model

- Added controlled werewolf and madman fake-medium claims to `village9`, including counter, pre-emptive, follow-up, and rescue decisions, engine-owned consistent fabrication, and the one-black cap. Replaced medium certainty, claim reversal, and the liar penalty with symmetric per-target +4 contradiction charges and neutral logs. Dedicated regression coverage brings the full suite to 932/932; default five-player and sample behavior remain unchanged.

## Phase 6: playable nine-player village slice

- Added D-019 werewolf fake-seer claims for `village9`: provider-selected W-A counter-claims after genuine proactive/rescue publications, W-B follow-up results, and W-C uncontested day-start claims. The first living werewolf decides, werewolf decisions precede madman decisions, safe-silence fallbacks preserve play, and the engine fabricates all contents without blacking a werewolf or exposing fake provenance publicly. New focused coverage and minimal rescue-claim expectation updates bring the full regression suite to 862/862; `sample` remains unchanged.

- Added the optional `village9` scenario with four new NPCs and the fixed roles of two werewolves, one seer, one medium, one knight, one madman, and three citizens.
- Added private medium results after executions, ask-triggered medium claims, deterministic knight protection with no consecutive protection of the same target, and standard madman counting and divination behavior.
- Added a five-player/nine-player selector to the browser's new-game controls while preserving the default and sample five-player games.
- Added regression coverage for setup, role behavior, privacy, win conditions, and end-to-end nine-player progression.

## Unreleased

- Fixed NPC response requests being rejected when a question mentioned a player the knight had guarded (or, for the medium, an executed player she held a result for) — the cause of the repeated "回答を得られませんでした" failures in the 2026-11-13 real-AI playtest, where the knight went silent three times running on day 5. The `knight_guard` and `medium_result` knownInfo entries were the only evidence entries without a `text` field; `selectPrivateKnownInfoForStance` includes such an entry in `context.privateStanceEvidence` whenever the question mentions its target, and `validateNpcResponseRequest` requires every evidence item to carry a string `text`, so the web server rejected the request before any provider call. Both entries now record a text (`護衛記録: …を守った。` / `霊媒結果: …は人狼／人狼ではない。`), matching the existing `seer_result` shape; no other behaviour changes. New `tests/evidenceText.test.mjs` adds 2 cases (knight asked about his guarded target, medium asked about an executed player; both requests pass the server validator). Full regression 849/849 and `npm run sample` PASS. No live OpenAI call was made.

- Added the player's own vote (D-018), the "player contribution" slice agreed after the 2026-11-11 playtests and specified by the user on 2026-11-13 (weight: one vote equal to an NPC's; timing: simultaneous, so NPC votes are computed from their suspicion scores exactly as before and never react to the player's vote; rescue claims: the player may change their vote before the re-cast). Engine: new `cast_player_vote` player action and an optional player target on `advance_vote` (`runVote(playerTargetIdOrName)`); `collectVotes()` appends the player's entry (voter `player`, name あなた） to the NPC votes, `resolveVote` tallies it like any other vote, and the aggregate-suspicion tie-break is unchanged (NPC scores only). When a rescue claim (D-015) fires while the player holds a vote, resolution pauses and returns `revoteRequired` with the claim already registered (suspicion effects and any madman decision complete first); the player may then cast a different vote and call `advance_vote` again to finalise, and `runNight` returns `vote_in_progress` while a re-vote is pending. Without a player vote the rescue loop resolves inside one call exactly as before. The pending vote is kept in game state (`playerVoteTargetId`, `voteResolutionPending`) — it must live in state because player actions execute on a working copy whose instance fields do not survive the commit — and is not exposed in the public snapshot. Browser: a `playerVoteSelect` dropdown of living NPCs beside the Vote button (the three fake-DOM harness id lists gain the new id), the vote click passes the selected target, and the Night button stays disabled while a re-vote is required. CLI: `vote [<npcId|name|alias>]` casts and advances in one command and, on a rescue pause, prints a notice instead of auto-chaining into the night. New `tests/playerVote.test.mjs` adds 6 cases (vote counted as the tenth vote and shown as あなた->… in the summary; NPC vote entries identical to a no-player control game; target validation including dead targets; the rescue pause with a changed vote; keeping the vote through the pause; the legacy no-player path). Full regression 847/847 and `npm run sample` PASS. No live OpenAI call was made.

- Raised the web server's default NPC-response rate limit from 10 to 30 requests per minute (`OPENAI_MAX_REQUESTS_PER_MINUTE` default in `src/config.mjs`), fixing the mass answer failures seen in the 2026-11-11 real-AI playtests. Diagnosis note: the failures were initially attributed to OpenAI rate limits, but the exported developer logs and the server code show the rejections came from the server's own `createRateLimiter` in front of `/api/npc-response`, which returns the same 429 / "Too many requests" / `rate_limit` shape the browser surfaces as a provider error. A broadcast question (`ask_all`, D-016) sends up to nine calls in a burst, so a second broadcast within the same minute lost most of its answers (8 of 9, then 9 of 9 in one playtest; 6 of 7 in another). The limiter itself — a 60-second sliding window that also covers `/api/npc-decision` — is unchanged and still guards API cost; only the default changed, and the environment variable still overrides it. One existing config test updated for the new default. New `tests/rateLimitBroadcast.test.mjs` adds 2 cases (twelve rapid requests pass under the default config; an explicit limit of 3 still rejects the 4th and 5th with 429). No live OpenAI call was made.
- Fixed mention matching in `extractMentionedPlayerIds` (`src/textUtils.mjs`), the cause of a wrong-topic NPC answer in the user's 2026-11-11 real-AI playtest: asked "hanaと対決するか？" about Hana, Itsuki answered about Aoi (dead since Night 1). Every NPC carries a one-letter alias ("A" for Aoi, "B" for Beni, ...), and the matcher used plain substring search in roster order, so the "a" inside "hana" registered as a mention of Aoi — roster-first — and the response stance was built about Aoi; the model even improvised around it ("Aoiはもうこの盤面にはいないから…"). The same mechanism likely caused an earlier observed slip (asked about Ema, answered about Aoi). One-character labels now match only when they stand alone (bounded by non-letters, so Japanese particles still delimit: "Aはどう？" works), multi-character labels keep substring matching, and the returned ids are ordered by longest matching label so the first mentioned player is the intended one. This also stops question pressure from leaking onto the wrong NPC. New `tests/mentionMatching.test.mjs` adds 6 cases (romaji names, standalone letters, longest-first ordering, katakana aliases, end-to-end stance target, pressure target); full regression 839/839 and `npm run sample` PASS. No live OpenAI call was made.

- Added a Save Log export to the browser UI (D-017), after the user noticed during the 2026-11-11 playtest session that Developer Mode was view-only and a finished game's records vanished with the tab (sessions are not persisted, D-009). The new "Save Log" button downloads a plain-text file (`werewolf-log-<timestamp>.txt`) containing the player log and vote record built from the public snapshot; while Developer Mode is on it also includes the developer snapshot (every NPC's role, team, known info, suspicion scores, claims, private memory, vote history) and the full developer event log with complete details — the same information the user previously had to copy out by selecting the whole page, except the panel's collapsed "View details" contents are fully expanded. The text is assembled by the new pure builder `public/logExport.mjs` (`buildGameLogExport` / `buildGameLogFilename`); the file is a one-way download only — nothing is stored and it cannot be loaded back. Three browser test harnesses' fake-DOM element lists gained the new `saveLogButton` id. New `tests/logExport.test.mjs` adds 3 cases (full export contents, no hidden information without developer diagnostics, filename format); full regression 833/833 and `npm run sample` PASS. No live OpenAI call was made.

- Added broadcast questions （全員に話しかける, D-016), following the user's 2026-11-11 playtest feedback that NPCs say nothing unprompted and one-at-a-time questioning made the player's influence slow and invisible. The new `ask_all` player action (`WerewolfGame.handleBroadcastQuestion`) asks the same question to every living NPC in roster order via the existing per-NPC path (`handlePlayerQuestion` with the player side skipped), so response composition, ask-based claims (e.g. a medium holding an unpublished result claims when the room is asked 「COある？」), and privacy boundaries are unchanged; dead NPCs are skipped. The question itself is written to the player log and public info exactly once (「あなた -> 全員: …」) and `applyQuestionPressure` runs exactly once, so a broadcast accusation moves suspicion by the same amount as a single question. A `broadcast_question` entry is added to the developer log. The browser UI gained an "Ask All" button beside Ask (enabled under the same conditions as Ask), and the CLI gained an `ask-all <質問文>` command. Three browser test harnesses' fake-DOM element lists gained the new `askAllButton` id. New `tests/askAll.test.mjs` adds 6 cases (all-alive coverage with a single logged question, pressure-applied-once equivalence with a single ask, dead-NPC skipping, ask-path claim via broadcast, empty-input rejection, finished-game guard); full regression 830/830 and `npm run sample` PASS. No live OpenAI call was made.

- Added rescue claims （土壇場CO, D-015), following the user's 2026-11-11 nine-player playtest, in which the seer died before ever claiming and power roles could be executed silently while unclaimed ("grey"). `WerewolfGame.runVote()` is now asynchronous and, before finalising an execution, checks the provisional tally: a living, not-yet-claimed seer, medium, or knight who would be executed first claims through the new pure builder `buildRescueClaim` (`src/responseGenerator.mjs`) — all not-yet-public results of their own (including results about dead players), a bare declaration if they have none, a bare declaration for the knight — and the vote is re-cast; this repeats if a different unclaimed power role becomes the provisional executee. A player-log framing line (「投票が固まる直前、Xが名乗り出た。」) precedes the claim, and only the final votes are recorded in `voteHistory` or shown as 投票結果. Registered public claims now also move suspicion at every registration path (proactive, ask-based, fabricated, rescue) via the new `applyClaimToSuspicion`: an uncontested claim lowers every other alive NPC's suspicion of the claimant by 3 and shifts suspicion by ±4 per published seer result, while a seer claim registered when another seer claim is already public is contested (both claimants +2, results ±2) — previously claims never moved other NPCs' votes at all. After a rescue seer claim that publishes results, the existing D-014 madman decision (`resolveMadmanSeerDecision`) runs before the re-vote, so the claim can be counter-claimed instead of being automatically believed; a bare result-less claim does not trigger it. Werewolves and the madman do not rescue-claim. One existing test needed the await-only update for the now-asynchronous `runVote()`. New `tests/rescueClaim.test.mjs` adds 7 cases; full regression 824/824 and `npm run sample` PASS. No live OpenAI call was made.

- Unified the NPC template wordings that leaked roles, found in the user's 2026-11-09 nine-player playtest. In `buildNpcResponseRequest` (`src/responseGenerator.mjs`), the werewolf-identity denial and the role-claim deflection each had a werewolf-only phrasing, so anyone could identify the werewolves just by asking ("あなたは人狼ですか？" / "役職COはある？"): in the actual playtest both werewolves used the werewolf wording and both asked villagers used the shared one. The denial now uses the shared text for every role ("私は人狼ではありません。ただ、口だけでは証明にならないので発言と投票で見てください。") and the deflection uses the shared text for every role ("今は役職COを急ぎません。公開されている発言と投票から考えます。"). Internal evidence labels are unchanged. New `tests/deflectionWording.test.mjs` adds 2 cases asserting the shared wording (and the absence of the old werewolf-only wordings) across werewolf, seer, knight, madman, and citizen.

- Added the D-014 controlled provider-decision trial for the nine-player madman. After a real seer proactively publishes at day start, the engine now offers a frozen, privacy-limited `chooseAction` request; validates the selection with safe silence fallbacks; and, when selected, fabricates and registers a timeline-consistent fake seer counter-claim or one later result. Pseudo, OpenAI, browser HTTP, and the new server-side `/api/npc-decision` route implement the optional contract. `runNight()` is now asynchronous so CLI, browser, sample, and tests await the decision without changing default/sample output. Decision details and fake provenance remain developer/private only.

- Added proactive seer claims at the start of a day. Until now an NPC seer only claimed when the player directly asked about roles (the ask-based claim added earlier), so in normal play nobody ever came out (observed in the user's playtests on 2026-11-08). `WerewolfGame.runNight()` now calls the new `emitProactiveSeerClaim()` right after the day-start announcement: if the living seer NPC has seer results that are not yet in their public claims, the engine announces them through the same registration path as ask-based claims (player log utterance, `npc_response` and `public_claim` public info, `publicClaims`, developer logs). The new pure builder `buildProactiveSeerClaim` (`src/responseGenerator.mjs`) keeps the existing gates (seer role and the `claim_when_directly_asked_after_result` conversation policy), announces only results whose target is still alive — results about dead players stay private and remain available to the ask-based path — and never repeats an already-claimed result; the first announcement uses the CO wording, later ones announce additional results. Werewolves still never claim, and claims/state remain engine-controlled (D-007); the claim text is deterministic and does not go through a provider. Note the existing dynamic this creates: `runWerewolfAttack` already prioritizes a publicly claimed seer, so a proactive claim trades the seer's safety for information, as in a real game. New `tests/proactiveSeerClaim.test.mjs` adds 7 cases; full regression 804/804 and `npm run sample` PASS. No live OpenAI call was made.
- Changed how OpenAI NPC utterances are composed. The provider's fixed instructions previously required the model to treat `responsePlan.baseText` as the absolute factual base and only rephrase it, so real-AI utterances carried essentially the same content as the pseudo provider (observed in the user's first real-AI playtest on 2026-11-08). The instructions now define baseText as the engine-decided stance/conclusion: the model composes a natural utterance in the NPC's own words and may add reasoning and opinions grounded only in the provided `publicEvidence` and `shareableKnownEvidence`. Fact invention, contradicting the stance, and hidden-info disclosure (claims only when `publicClaimAllowed`) remain forbidden, output stays utterance text only, and game state remains engine-controlled (D-007). `selectRelevantPublicInfo` now draws from the latest 16 public entries and provides up to 8 (mention matches first, filled to at least 4 with the most recent context, in chronological order) instead of the previous last-8 pool / last-4 fallback. The pseudo provider and its deterministic baseText are unchanged. New `tests/npcUtteranceComposition.test.mjs` adds 3 cases; full regression 797/797 and `npm run sample` PASS. No live OpenAI call was made.
- Added the first deterministic intent fixture to the pseudo interpreter, implementing the minimal step proposed by the Codex investigation in Issue #68. `PseudoInterpreterProvider` previously returned every targeted input as a `question` about the selected NPC; it now recognizes one explicit pattern — a vote declaration naming exactly one living roster member other than the player and closing the sentence (for example "Aoiに投票する", with `に`/`へ` and plain/polite verb forms) — and returns a `vote_declaration` candidate for that member with a code-point source span over the matched phrase. Deliberation ("…投票するかどうか迷っている"), dead or self targets, and multiple named members keep the previous question / non-game-statement fallback. No schema, validation, or commit behavior changed: Phase 3 validation still accepts the candidate only in the vote phase and rejects it as `candidate_not_allowed` during day discussion. The TODO item "Improve natural language intent parsing" remains open; this is its first step. New `tests/interpreterPseudoVoteDeclaration.test.mjs` adds 9 cases including the end-to-end vote-phase validation; full regression 784/784 and `npm run sample` PASS. No live OpenAI call was made.
- Applied the existing NPC utterance structure guard at the shared provider-response acceptance point. `validateNpcUtteranceStructure` (`src/utteranceGuard.mjs`) was previously exercised only by its own unit tests; `validateProviderResponse` (`src/responseProvider.mjs`) now runs it on every provider result, so generated utterances with line breaks, control or bidi characters, JSON or Markdown wrappers, role prefixes, explanatory prefaces, stage directions, or length over `MAX_NPC_UTTERANCE_CHARS` are rejected as invalid provider responses with the violation codes in the error message, and accepted text is the guard-normalized text. HTML markup is deliberately not rejected at this layer: display paths neutralize it (Browser `textContent`, CLI terminal sanitizer) and legacy provider text containing markup literals must remain displayable per BLR-010, while the guard itself still reports the violation. Engine provider-error handling, the Phase 6 Structured Route, Candidate Validation, Commit, Delivery, schemas, and feature-flag defaults are unchanged, and no live OpenAI call was made. New `tests/responseProvider.test.mjs` adds 10 cases; full regression 785/785 and `npm run sample` PASS.

- Corrected Browser legacy NPC display reconciliation after E4 found that a successful flag-off `/api/npc-response` and Engine log entry could be removed from the final DOM. `renderLogs()` now retains the complete ordered node list returned for `playerFacingLog`, including ID-less legacy display entries, while canonical NPC `afterPlayerCount` anchors still count only publication-backed Player nodes. The correction fabricates no publication identity, keeps `textContent`, preserves repeated render and New Game isolation, and changes no Engine, API, Provider, Route, Commit, Delivery, schema, or feature-flag behavior. BLR-001〜010 12/12、focused Browser／legacy／rollback bundle 115/115、full regression 775/775、sample PASS cover flag-off consumer OFF／ON, two-question reconciliation, later public render, New Game, fresh disabled Browser, Structured ON regressions, anchor semantics, and security／identity. E4 remains unfinished pending correction review／merge and replacement E4; E5 remains `NOT_RUN`, and the flag remains default-off.

- PR #66 merged the completed Replacement F-06 deterministic acceptance evidence by normal two-parent merge commit `a5295e2606b55917cae20d937024aebb0d64a4ae`, with approved second parent `ed613c7aeb5ce420a73ce045547259129dea9049`. Its final evidence removes direct authoritative-state mutation, proves production-generated private sources before asserting public-zero exposure, and records an exact `before -> intermediate commit -> after Delivery` identity graph. Engine 17/17、Browser 5/5、CLI／Server 10/10、新規32/32、focused 600/600、full 763/763、sample PASS were recorded. The subsequent E4 audit found the separate Browser legacy display reconciliation defect recorded above; E5 remains `NOT_RUN`.

- Added the initial Replacement F-06 deterministic acceptance coverage from authoritative baseline `fa7757f72cf4b95b2f52c1f94c0fc6ee2f12b98b` without changing production runtime. Thirty scenarios cover actual Engine, Browser fake DOM, CLI, localhost Server, Provider, Structured Route, Commit, Delivery, replay, concurrency, retries, session isolation, game progression, privacy, IDs, and state invariants; CORR-A〜E are overlaid in the acceptance matrix. Its initial evidence and first repair were superseded by the merged final evidence recorded above.

- Closed the default-off Structured Route's authoritative phase lifecycle and legacy-fallback boundary. A successful NPC commit now derives `player_question -> day_discussion` in the same engine-owned atomic replacement as the canonical graph append; a terminal pre-NPC failure retains the Player graph and uses an exact engine-private CAS settlement for the same live phase close. Settlement now returns a closed `settled | owner_lost | settlement_failed` outcome, verifies the success postcondition after an internal exception, and fail-stops callers with one fixed redacted error when neither settlement nor ownership loss is proven. The two-version capacity preflight now runs before turn allocation, ID allocation, Interpreter invocation, or any authoritative mutation. Once structured mode is selected, nonvalidated, malformed, and unknown Interpreter outcomes remain closed and never invoke the legacy Provider or display. Historical trigger phase, Delivery nonauthority, handoff gating, replay, flag-OFF compatibility, and privacy remain unchanged. The correction was merged by normal two-parent merge commit `fa7757f72cf4b95b2f52c1f94c0fc6ee2f12b98b`; no live OpenAI call was made.

- Corrected winner-confirmed `advance_vote` to preserve its existing public `null` result while short-circuiting before turn allocation and authoritative mutation. The closed internal command decision preserves `stateVersion`, `turnOrder`, `turnId`, complete game state, ID allocation, and all Provider／Interpreter／Structured Route／Commit／Delivery effects at zero after game completion; other post-winner results and normal pre-winner vote progression remain unchanged. The correction was merged by normal two-parent merge commit `1b2db28fad116d3262409e606ba2227de6496f80`; the later Replacement F-06 coverage records its post-winner no-op acceptance as ACC-028.

- Added the Japanese Phase 6 NPC Structured Reaction rollback runbook and deterministic contract coverage without changing production runtime. The runbook separates Structured-only rollback from process-wide OpenAI traffic shutdown, fixes Server／Browser／CLI／`WerewolfGame` flag-capture boundaries, defines graceful drain versus emergency abandonment, preserves Player-before-NPC and retry ownership, requires process restart plus Browser full reload, limits incident evidence to redacted observations, and forbids authoritative graph rollback or old-session recovery. Tests cover config privacy, endpoint registration, Browser cached-config/New Game behavior, CLI process capture, and legacy／Structured non-mixing; no API key or billable OpenAI call is used.

- Added bounded, session-local Phase 6 NPC production observability without changing producer contracts or authoritative state. One private in-memory ledger normalizes existing Structured Route, Delivery Controller, and Delivery Orchestrator events into strict redacted records, retains at most 200 records with oldest-first eviction, and exposes only frozen snapshots and a fixed single-line formatter. Browser Developer Mode shows the latest 100 records; CLI `dev` shows the latest 20 and `--show-dev` prints only newly observed records after actions. Flag-off and external CLI games create no ledger, New Game/process exit discards session state, normal Player-facing output remains unchanged, and no persistence, remote telemetry, network transport, raw provider data, package, dependency, or workflow was added.

- Enforced Phase 6 Player-before-NPC live display sequencing behind the still-default-off Structured Route flag. Route/Validation/Preparation/authoritative Commit now return a runtime-private pending handoff without starting NPC Delivery; Browser and CLI complete the exact Player publication first and then call the engine's strict idempotent completion gate. Retryable Player-display or NPC-delivery outcomes retain that same frozen action and handoff for explicit Browser `Retry Display` or CLI `retry`; orchestrator-owned `repeat_sink` and `ack_only` retries never redispatch the Player action or rerun Provider, Validation, Preparation, or Commit. Only terminal delivery settles the engine handoff. Browser New Game invalidates the old generation, removes old NPC publication nodes before clearing bookkeeping, and no longer preserves or reinserts stale untracked NPC nodes. Provider, Commit, authoritative state, Delivery controller/orchestrator/sink semantics, dependencies, packages, and workflows are unchanged.

- Hardened the default-off OpenAI NPC candidate path without a live API call. Each candidate invoker now owns a process-local 60-second rolling fetch-start limit and bounded concurrency lease shared for the Server handler or CLI process lifetime, transmits configured `max_output_tokens`, fails local denial immediately without queue/retry/pseudo fallback, and does not change authority, Commit, or Delivery behavior.

- Reconciled README, development status, and changelog with the post-merge Phase 6 production-integration baseline after PR #58: Slices 1–6 are merged at normal two-parent merge commit `6d10fc9e0d06723bcfd8c24b0fb7b32522664572`, while `NPC_STRUCTURED_REACTION_MODE` remains default-off. Runtime, tests, schemas, dependencies, packages, and workflows are unchanged.

- Corrected the Phase 6 OpenAI NPC candidate upstream contract without a live API call: the strict Responses API schema now uses the supported nested `anyOf` composition while preserving all nine exact proposal variants, and upstream HTTP 429 evidence now produces `retryAfterMs` only from an explicit decimal delta-seconds value within the existing two-second Provider limit. Missing, empty, malformed, negative, fractional, unsafe, over-limit, and unsupported HTTP-date values fail closed as nonretryable; explicit zero remains valid. Injected-fetch regression tests prove one invocation, no hidden retry, and no `oneOf` in the transmitted schema.

- Integrated the default-off Phase 6 NPC Structured Route and canonical publication delivery path into production Player-question handling. Flag-off sessions preserve the existing legacy NPC behavior; flag-on sessions use the route's bounded Provider/Validation/Preparation/atomic-Commit flow, suppress legacy Provider and display fallback for the same logical reaction, and pump only committed or cleanup-pending publications through controller-owned discovery to the existing Browser/CLI sinks. The Browser uses safe text nodes, the CLI retains its terminal sanitizer, the server exposes the strict candidate endpoint only while enabled, and session destroy resets route/delivery runtime state without rolling back committed authority. Replay and noncommitted route outcomes do not auto-deliver, public results are frozen and redacted, and delivery never reruns Provider or Commit.

- Added the production-unconnected Phase 6 Slice 5 NPC publication-delivery orchestrator over the existing delivery controller and browser/CLI sink contracts. Eligible committed Structured Route results are pump hints only; canonical pending discovery remains controller-owned. The orchestrator retains opaque retry tokens privately, exposes only redacted retry identities, supports explicit sink and acknowledgement-only retry, consumer replacement, permanent reset, and frozen redacted observations/summaries, and introduces no hidden retry, timer, authoritative mutation, `stateVersion` change, or Provider/Preparation/Commit call.

- Fixed the rewritten Structured Route's fault boundary so planning publishes its Coordinator root, active operation, generation, and logical-deadline timer only after all pre-publication work succeeds. Unexpected post-publication invariants now invalidate timers, abort external work, reconcile authoritative replay, legally terminalize Coordinator state or restore the pre-publication root, and always release the active slot. No production wiring or authoritative-state behavior changed.

- Added the rewritten production-unconnected Phase 6 NPC Structured Route. The original Structured Route Goal was not resumed; it was superseded by this rewritten replacement Goal, and after the replacement implementation was merged, the obsolete BLOCKED Goal was manually removed from the goal-management system. Its historical context remains in Git history and project documents. This replacement uses the merged Slice 1–3 canonical foundation, translation boundary, and exact engine-owned `readNpcStructuredReactionSnapshot()` / `commitPreparedNpcReactionAtomically()` port. It short-circuits authoritative replay/conflict before planning, owns strict Coordinator planning and attempt lifecycle, bounded three-attempt retry with one 15-second logical deadline, authentic raw candidate transport evidence, Candidate Validation, deterministic Preparation, one atomic commit invocation, post-commit cleanup and explicit cleanup retry, cancellation/reset, and frozen redacted results/observations. No Delivery orchestration, production wiring, feature cutover, legacy suppression, browser, CLI, or server integration was added.

- Added the production-unconnected Phase 6 Slice 3 engine-owned narrow NPC authority port. `WerewolfGame` now exposes one synchronous read operation that resolves an exact committed Player trigger and returns historical replay or redacted conflict before current applicability work, otherwise returning a detached, recursively frozen 22-field authority snapshot, plus one synchronous atomic prepared-reaction commit operation that performs the expected-version check, detached working-copy projection, live evidence rebuild, one pure Commit invocation, Slice 2 authorized-delta translation, explicit allowlisted application, preservation/complete-graph validation, and the existing final root replacement from `N` to `N+1`. The commit path captures complete live-root precondition evidence before its working copy and revalidates it with transaction ownership immediately before replacement, so intervening same-version or versioned authority changes are never overwritten. Conflict, replay, rejection, invariant, and injected-fault paths publish nothing. No Structured Route, provider routing, coordinator cleanup, delivery orchestration, legacy cutover, browser, CLI, or server wiring was added.

- Added the production-unconnected Phase 6 Slice 2 NPC authority translation boundary. One synchronous browser-safe module now builds the exact detached, recursively frozen Authoritative Commit transaction projection from canonical `WerewolfGame` state and translates an actual pure Commit replacement into one strict authorized append/counter delta. It validates deterministic participant projection, privacy minimization, prepared-reaction fingerprints, the closed artifact-allocation and order-reservation subcontracts, complete committed reaction graphs, append-only prefixes, exact idempotency reconstruction, counter transitions, alias freedom, and source immutability. The standalone authorized-delta validator also rejects self-consistent cross-record identity and counter mismatches. It does not mutate live state, import `gameEngine.mjs`, expose an authority port, call Preparation or Commit, or connect Structured Route, Provider, Delivery, browser, CLI, or server production paths.

- Added the Phase 6 canonical authoritative state foundation to every new `WerewolfGame` conversation root: fresh `reactionPlans` and `npcReactionCommitIdempotencyRecords` arrays now survive the existing working-copy and state-replacement paths, while strict browser-safe validation rejects missing, malformed, sparse, accessor-backed, or aliased foundations without lazy migration or input mutation. Public/developer snapshots, existing Player Phase 4/5 and legacy NPC behavior, `stateVersion`, provider/delivery routes, package, and workflow behavior are unchanged; projection, authorized-delta translation, and the engine-owned authority port remain unimplemented.

- Accepted the docs-only Phase 6 NPC authority-integration architecture decision: `WerewolfGame.state` remains the sole authority, the pure Commit state is a detached transaction projection, canonical NPC registries belong to the existing conversation root, and only a narrow engine-owned atomic port may publish. Runtime state schema, routes, providers, tests, delivery, package, and workflow behavior are unchanged.

- Added production-unconnected Phase 6 browser and CLI NPC publication sink wrappers over the isolated delivery controller. The browser wrapper appends only exact canonical text through injected safe node primitives and records full-identity attachment evidence; the CLI wrapper removes only prohibited terminal controls, awaits the injected writer's actual completion boundary, and records full-identity output evidence. Both wrappers use one controller-issued settlement capability, preserve caller-owned timeout/retry/acknowledgement/reset authority, redact local failures, and remain unimported by browser, CLI, server, provider, `WerewolfGame`, and structured production routes.
- Added the isolated production-unconnected Phase 6 NPC publication delivery controller. Its exact synchronous API discovers only the authoritative head publication, prepares one canonical renderer payload, issues one-shot request/settlement capabilities, owns monotonic timeout and cleanup settlement, creates exact receipts and explicit retry tokens, suppresses duplicate/stale acknowledgement, replaces consumers without erasing old attempt identity, permanently invalidates reset state, and emits only bounded redacted runtime observations. Browser/CLI sink wrappers, `WerewolfGame`, server routes, provider/AI Renderer calls, structured-route integration, authoritative state, and `stateVersion` remain unchanged.
- Finalized the docs-only Phase 6 NPC publication-delivery controller runtime contract. The exact production factory and source-reader dependencies, eleven-method public API, one-head discovery/cursor ordering, copy-on-write preparation, resolution-only null payload fingerprint, atomic retained-payload retry, receipt/acknowledgement capability boundaries, consumer replacement, permanent reset, strict observations, counter exhaustion, identity collision, test seam, first-failure order, and future test matrix are closed without implementing runtime, sinks, routes, Provider/AI Renderer integration, authoritative mutation, or a `stateVersion` change.
- Added the production-unconnected Phase 6 canonical NPC renderer version `1`. One synchronous pure entrypoint strictly validates a complete committed NPC graph and detached public rendering projection, resolves all canonical claim/vote/suspicion edges, applies the exact stored locale/version table in plan order without Unicode normalization or display-name rewriting, enforces code-point limits without truncation, and returns a detached recursively frozen payload fingerprinted by the existing browser-safe SHA-256 primitive. Graph/context contradictions throw one fixed redacted invariant; only missing/failing renderer primitives and valid-output overflow return the existing terminal resolution failures. No delivery controller, sink, receipt, acknowledgement, retry, provider/AI Renderer call, route, history write, authoritative mutation, or `stateVersion` change was added.
- Defined the docs-only Phase 6 NPC delivery sink-settlement contract. The exact prepared request is the one-shot begin capability; a separate opaque branded settlement capability owns one attempt-specific controller `AbortSignal`; an injected monotonic clock fixes the 15,000 ms deadline and 1,000 ms cleanup grace; strict failure evidence leaves disposition to the controller; and success/failure/timeout/reset races linearize through one private settlement gate. Clone/reuse/cross-identity capabilities fail closed, no-callback timeout terminalizes, browser/CLI effect proof is exact, observers run only after stored settlement and handle cleanup, and no hidden retry is introduced. Runtime, tests, schemas, package/workflow, routes, and authoritative state are unchanged.
- Defined the docs-only Phase 6 canonical NPC renderer version 1 contract: exact stored-locale tables cover role claims, result claims, vote declarations, and suspicion; target names come only from an immutable session public-participant projection; segment resolution and joining preserve plan order; Unicode code-point limits never truncate; and payload construction/fingerprinting is deterministic, detached, and frozen. Graph contradictions remain delivery invariants, while only renderer absence/primitive failure and valid-output overflow use the existing terminal resolution failures. Runtime, tests, delivery, provider, AI Renderer, routes, and authoritative state are unchanged.

- Corrected the production-unconnected Phase 6 Provider boundary so reserved future candidate discriminators remain owned by candidate validation, public retryability requires explicit transient/deadline evidence, upstream 429 is not mislabeled as server rate limiting, inbound endpoint requests reject every present `Content-Encoding`, and the complete HTTP success body—not only its nested result—must fit the 65,536-byte limit. The handler independently revalidates the exact provider-result schema and request binding before any 200 response, so duck-typed dependencies cannot inject unknown fields or foreign identity. Only the actual HTTP request `AbortSignal` may produce the response-less client-disconnect path; provider-originated abort claims fail as redacted non-retryable provider unavailability, and request abort is rechecked after provider completion and immediately before success construction. No hidden retry, fallback, authoritative mutation, production route, or new rejection code was added.
- Added the production-unconnected Phase 6 NPC reaction candidate Provider boundary. The browser-safe adapter strictly validates and detaches the engine request, performs exactly one injected provider invocation per engine attempt, compares every immutable binding echo, accepts only the closed candidate/diagnostics schema with `attemptCount: 1`, and returns a frozen detached result. A stateless transport-neutral handler implements the exact Phase 6 HTTP request/success/error envelopes without registering a production route. Abort, five-second attempt timeout, transport/provider failures, timer/listener cleanup, redaction, 64 KiB limits, and UTF-8/media validation are explicit; there is no internal retry, fallback, authoritative mutation, Coordinator mutation, Preparation/Commit call, delivery, Renderer, or normal browser/CLI route connection.
- Added the production-unconnected Phase 6 non-routing authoritative NPC reaction commit primitive. The synchronous API consumes one frozen prepared reaction plus strict pre-commit, coordinator, and live-applicability evidence; resolves exact replay and identity conflicts before stale checks; applies one complete canonical plan/claim/event/segment/publication/idempotency/result graph to a detached working copy from precondition `N` to result `N+1`; validates the committed graph; and returns an explicit coordinator-cleanup handoff. Rejection, invariant, replay, and failed validation paths leave the supplied authoritative and coordinator roots unchanged. It does not connect `WerewolfGame`, provider, endpoint, browser, CLI, delivery, Renderer, or structured routes.
- Defined the Phase 6 actor-ineligibility failure-classification boundary without runtime changes. Rejection identifiers are scoped to their strict result unions: `actor_ineligible` remains reserved in candidate validation, where current actor applicability changes are `stale_request`, and remains active in Preparation and Authoritative Commit, where the engine-owned current actor is absent, dead, or unable to speak. Actor eligibility precedes policy, reference, target, and result-fact checks; `permission_denied` remains policy/disclosure-only. No schema, state-version, provider, coordinator, commit, delivery, route, source, or test behavior changed.
- Added the production-unconnected Phase 6 NPC reaction coordinator control-root foundation. The browser-safe module owns the exact seven-field session root, published `planned | active` logical records, all eight attempt-status evidence shapes, terminal-slot reservation and bounded tombstone registries, retry-policy limits, two-step candidate observation with engine-owned fingerprints, closed identity-conflict terminalization, atomic committed/non-commit cleanup, strict evidence-matched `already_cleaned` results, and reset/destroy invalidation. The remaining five logical terminal statuses are represented only by validated tombstones after atomic removal, not as published active-root logical entries. It does not connect `WerewolfGame`, providers, routes, authoritative commit, publication, delivery, or Renderer behavior.
- Defined the Phase 6 active identity-conflict attempt terminalization contract without runtime changes. Unobserved `attempting`/`candidate_received` attempts become `aborted`, observed `validated` attempts become `rejected`, already-terminal attempts preserve their exact status and observation evidence, and `accepted` is explicitly unreachable on the active-conflict path. The closed transition table, lifecycle table, 7-by-8 matrix, fingerprint rules, and tombstone-summary transfer now agree without changing the seven-field root or schema version `1`.
- Defined candidate-fingerprint ownership for Phase 6 NPC reaction attempts without runtime changes. Every strict `PendingNpcReactionAttempt` now owns required `candidateFingerprint: Sha256Fingerprint | null`, with `null` as the sole unobserved state, atomic first assignment with successful validation, immutable duplicate/conflict comparison, and a closed eight-status presence matrix. Cleanup copies the exact attempt-owned observation into the existing tombstone summary union before deleting attempts; tombstone-only and `already_cleaned` validation require no provider cache, external registry, or hidden state. The coordinator root remains exactly seven fields at schema version `1`, and coordinator runtime/tests remain deferred.
- Defined the Phase 6 NPC reaction retry-policy protocol maximum and tombstone historical-evidence contracts without runtime changes. `maxAttempts` is a safe integer in `1..8`, with `3` retained as the independent initial default; every committed and non-commit `ReactionTombstone` now requires the exact immutable logical-policy snapshot. Terminalization checks the actual logical attempt IDs, attempt records, and ordered summaries before deleting source entries, while tombstone-only and `already_cleaned` validation require the retained bound afterward. Whole-tombstone eviction and reset/destroy remove the evidence without adding an external registry, eighth control-root field, schema-version change, or delivery-policy coupling.
- Implemented the production-unconnected Phase 6 Pure Preparation boundary: one synchronous `prepareNpcReaction(input)` strictly reconstructs validated candidate, snapshot, allocation, and order evidence; rechecks live bindings and authorization; deterministically maps all four proposal kinds into canonical-only plans, claims, events, segments, one publication, zero-effect deltas, and the expected result; computes a browser-safe preparation fingerprint; and returns detached recursively frozen prepared or closed rejected values. It generates no identity, mutates no counter/state, and connects no coordinator, commit, provider, delivery, Renderer, or route. Canonical-claim contradiction validation now matches the authoritative committed-claim projection bound so all prior conflicting claims can be represented.
- Aligned the Phase 6 runtime contracts without connecting production routes: `NpcReactionPlan` now requires the engine-owned successful attempt and exact safe-integer version transition; strict pre-commit and committed-graph reference contexts compare only actual schema owners; canonical NPC committed graphs require one idempotency record and unique attempt ownership independently of coordinator cleanup; and candidate structure enforces the shared maximum of four role/result proposals before fingerprinting or authorization. Preparation, commit, provider, delivery, and route integration remain unimplemented.
- Defined the Phase 6 successful-attempt reference contract without runtime changes: existing plan, preparation-binding, commit-delta, and commit-result schemas remain unchanged; schema-only, pre-commit, and post-commit validation responsibilities are separate; pre-commit resulting version is compared through the commit delta; post-commit successful-attempt authority is the plan plus NPC idempotency record; post-commit `turnOrder` is idempotency-record-owned only; and committed validation remains independent of coordinator cleanup and tombstones. Runtime Contract Alignment remains stopped until this documentation is merged.
- Corrected the Phase 6 C2 delivery-controller contract without runtime changes: current publication state and bounded retained attempt history are separate indexes; consumer replacement preserves old-generation abandonment/collision evidence while publishing a new pending current record; old receipts, tokens, capabilities, and callbacks fail closed; `ack_only` is issued only by sink success; and proved no-effect retry exhaustion is distinguished from ambiguous visible effect as `terminal_exhausted` versus `terminal_ambiguous`.
- Defined the Phase 6 C2 canonical NPC delivery contract without runtime changes: one independent session-local controller owns strict committed-publication discovery, head-of-line ordering, detached canonical payloads, attempts, deadlines/abort, exact sink receipts, acknowledgements, retry tokens, failure classification, reset invalidation, and redacted observations. Browser DOM attachment and CLI configured-write fulfillment are the only sink evidence; history/replay never deliver; delivery never changes `N+2`; and Phase 6 never activates the AI Renderer, provider, server, endpoint, or legacy fallback.
- Corrected the Phase 6 C1 cleanup-pending docs contract without runtime changes: authoritative reaction commit and coordinator cleanup are separate root transactions; cleanup failure preserves the byte-identical pre-terminalization `active`/`validated` control root; cleanup pending is derived from the complete authoritative graph plus that old root rather than a new status; replay/conflict remains authoritative-first and mutation-free; and coordinator-only cleanup retry is one idempotent detached-root replacement. Runtime cleanup and Phase 7 APIs remain unimplemented; C2 now defines delivery without implementing it.
- Corrected the Phase 6 C1 docs contract without runtime changes: Renderer processing is nonauthoritative while a future finalization-record append is a separate authoritative one-version transaction; one exact `NpcReactionCoordinatorControlRoot` owns logical reactions, attempts, reservations, tombstones, and terminal order; planned logical creation and reservation publication are atomic; committed reaction-plan IDs remain collision-protected after tombstone eviction; and identity/projection/root failures cannot leak reservations, capacity, eviction, or terminal-order gaps. Exact Phase 7 append APIs remain deferred; C2 now closes the canonical delivery contract.
- Defined the Phase 6 C1 runtime ownership and ledger contract without runtime changes: the existing `state.conversation.publications`, `nextPublicationSlotOrder`, and `nextRecordAppendOrder` fields are the sole authoritative publication ledger shared by player, NPC, and future Phase 7 records; alternate canonical or per-producer counters are forbidden; dense integrity, exhaustion, replay, rollback, and delivery separation are exact. Defined the session-local nonauthoritative coordinator ledger with zero-based gapless terminal order, 1024 combined reservation/tombstone capacity, oldest-tombstone-only eviction, all-reservation and safe-integer failure before ID allocation, order-preserving terminalization, and reset destruction. Exact NPC delivery runtime remains unimplemented, while C2 now defines its contract; production, tests, routes, provider, commit, and display are unchanged.
- Defined and corrected the Phase 6 authoritative NPC reaction commit contract: exact pre-provider replay and stored conflicts precede reservation/CAS and remain available after cleanup; strict reaction idempotency and uniqueness indexes protect the complete graph; canonical publication counters are authoritative while delivery ordering is separate; terminal tombstones contain only terminal attempt summaries; terminal conflicts mutate no existing lifecycle; copy-on-write publishes one canonical graph at the replacement `N+1 -> N+2` position with no third transition. Runtime preparation/commit/replay/coordinator/provider/delivery behavior remains unchanged.
- Defined the Phase 6 authoritative NPC reaction preparation contract: the canonical-only plan fields remain mandatory, one synchronous pure preparation API consumes strict validated-candidate/snapshot/allocation/order evidence, closed logical/attempt/actor applicability remains distinguishable from malformed input, claim-producing proposals/allocations/results share the unchanged four-claim cap, fingerprint primitive failure is an invariant, all four proposals map deterministically to descriptors/claims/events/segments, and initial suspicion/memory/legacy-history/vote/phase deltas are exactly empty. Prepared values remain nonauthoritative until the separately defined commit contract is implemented; runtime preparation, provider routing, commit, and delivery are unchanged.
- Corrected the merged isolated Phase 6 candidate validator to the reachability contract: the active rejection set is exactly 18 codes, four unreachable identifiers remain reserved and unexported, empty/whitespace headers reject at stage 1, `result_claim` uses permission/reference/target/exact-fact precedence including dead-but-rostered targets, and all 25 active step/stage/location tuples have executable coverage. Provider routing, authoritative commit, publication, display, and production integration remain unchanged.
- Defined the Phase 6 candidate-validation rejection reachability contract: empty or whitespace-only transport headers are stage-1 `invalid_envelope` evidence, every active rejection code has a strict reachable vector, unreachable generic actor/knowledge/final-live/policy identifiers are reserved rather than active, and `result_claim` now has an exact reference/target/fact first-failure order. Runtime, tests, provider routing, and the then-separate implementation were unchanged by that documentation change.
- Implemented the isolated Phase 6 structured NPC candidate-validation pipeline with one synchronous raw-transport entrypoint, closed invariant errors and rejection results, exact stages 0 through 18, strict four-member candidate reconstruction, engine-owned request/candidate/projection fingerprints, semantic authorization, terminal duplicate/conflict handling, detached recursive freezing, and zero authoritative writes, provider calls, publication, display, or production routing.
- Defined the remaining Phase 6 validation-only input boundary: raw HTTP success-response evidence before UTF-8/JSON parsing, one strict pure validation input, an engine-owned observed-candidate union, an exact live applicability projection, complete pending/logical status routing, terminal duplicate/conflict versus hard-stale precedence, a nineteen-stage fail-closed evaluation order numbered 0 through 18, and explicit transport/runtime reason-code ownership. No runtime, provider, endpoint, routing, coordinator, or candidate-validation implementation changed.
- Defined the docs-only Phase 6 NPC candidate-validation contract: exact correlated request/success envelopes, a strict four-member proposal union, kind-specific target authorization, a closed role-disclosure policy, reproducible candidate fingerprints, an immutable detached `ValidatedNpcReactionCandidate`, a closed redacted validation-result union, and a nonauthoritative validation-only lifecycle boundary. Runtime/provider/commit behavior is unchanged.
- Added the Phase 4 `PlayerLegacyDisplayCompatibilityRecord` writer and session-scoped registry. Each Phase 4 player publication now atomically records one engine-owned mapping to its unchanged legacy player-log location using the canonical-entry SHA-256 fingerprint in the existing `N -> N+1` transaction.
- Added strict mapping schema and committed-graph validation, one-to-one identity/cardinality checks, final-CAS append-location protection, replay corruption rejection without backfill, complete working-copy rollback, and immutable read-only lookup by publication or mapping ID.
- Completed the default-off Migration Phase 5 implementation for browser/CLI structured display and history using exact `PlayerLegacyDisplayCompatibilityRecord` resolution; position-, phase-, FIFO-, and message-based legacy replacement were removed. The pull request remains Draft pending review.
- Added the session-local player publication delivery state machine, controller-issued sink-success receipts, explicit idempotent acknowledgement, retry and acknowledgement-only retry, stale session/generation rejection, and observer-failure isolation without authoritative state mutation.
- Added executable browser-like DOM and CLI output-sink coverage for successful writes, sink failure, retry, duplicate suppression, reset isolation, safe text handling, and exactly-once visible output. The Phase 5 flag now makes structured publication the sole active player display trigger while retaining legacy storage and the unchanged NPC legacy path.
- Separated deterministic structured history projection from the explicit live-delivery envelope. Replay, `get_state`, diagnostics, snapshots, and stale history cursors cannot trigger a sink or acknowledgement; pre-cutover publications remain available to history without live backfill.
- Bound every browser/CLI sink write to the controller-frozen prepared candidate and made acknowledgement-only retry require the exact session, publication, consumer, generation, attempt, sink type, and controller-issued receipt identity.
- Decoupled controller-owned pending delivery from the legacy log cursor and ordered pending player publications with the current NPC delta by absolute append order. Replay and retrieval do not trigger delivery or lose pending work.
- Added acknowledged rollback delivery modes: post-cutover unseen, retryable, and newly published player entries use the unchanged legacy shape through the same prepare/sink/receipt/acknowledgement protocol, while acknowledged entries are never redisplayed.
- Standardized stale acknowledgement observations as one redacted `stale_ack_rejected` event per invocation with a separate session or generation reason code.
- Made consumer mode switches atomic and retryable: engine mode bookkeeping changes only after controller acceptance, the first cutover watermark remains fixed across repeated ON/OFF cycles, and unacknowledged work survives generation changes.
- Recorded pre-cutover player identities only after a successful initial-OFF legacy sink, preventing rollback redisplay without treating failed writes as delivered.
- Classified valid old-session receipt identities presented to a replacement controller as observable stale acknowledgements while retaining fail-closed rejection for forged current-session receipts.
- Persisted terminal rendering failures by session and publication outside the active-attempt map, preventing mode or generation changes from rediscovering or bypassing the original fail-closed error through legacy fallback.
- Made first cutover conditional on successful legacy sink evidence for every earlier publication; undelivered entries remain in a cursor-independent OFF-mode retry queue and cutover rejection changes no mode bookkeeping.
- Added the explicit deferred quiescent cutover lifecycle: requested and effective modes are separate, the proposed watermark and required publication set are frozen, authoritative commands are gated while `draining_pre_cutover`, and completion/cancellation/reset use exact session-local transition identity.
- Added bounded exact pre-cutover drain retrieval and controller-owned legacy delivery evidence. Browser evidence now requires successful attachment to the intended DOM container, CLI evidence requires a fulfilled configured write, and sink-success/evidence failure retries evidence only without a second visible output.
- Added the default-off Migration Phase 4 atomic `PlayerConversationCommit`, including structured player artifacts, canonical result-claim assertions and relations, stored idempotency results, and the temporary legacy display compatibility delta.
- Split Phase 4-enabled conversation handling into player `N -> N+1` and provisional NPC reaction `N+1 -> N+2` transactions. Exact replay calls neither provider and provider failure preserves the player commit without publishing `N+2`.
- Added failure-injection, replay, version-ledger, claim, Unicode display-plan, feature-policy, and Phase 4-off regression coverage.

## 2026-07-12

- Implemented Migration Phase 3 authoritative Interpreter validation behind the default-off `INTERPRETER_VALIDATION_MODE` flag.
- Added engine-owned game session, logical turn/order, and state-version lifecycle with atomic compatibility transactions and rollback without version gaps.
- Added immutable authoritative request bindings, staged inputs, strict candidate/alternative/source-span validation, exact stale classification, bounded redacted diagnostics, and reset/late-response isolation.
- Phase 3 remains observation-only: no AcceptedSpeechAct, semantic event, canonical claim, structured commit, display plan, Renderer request, or player-facing behavior is produced from Interpreter output.
- When Phase 2 and Phase 3 flags are both enabled, Phase 3 owns the single Interpreter send and shadow sending is suppressed. Disable the Phase 3 flag for immediate rollback without migration.

## 2026-07-11

- Added unused, side-effect-free conversation pipeline Phase 1 domain definitions and strict runtime validators.
- Added deterministic claim idempotency helpers, canonical claim/vote/suspicion renderers, exact commentary-variant replay lookup, and unit tests.
- Hardened Phase 1 after review with strict Interpreter alternatives, engine-owned participant rendering, descriptor/segment and policy compatibility, full reference validators, registry eligibility checks, deep-frozen definitions, and unambiguous canonical JSON.
- Production game flow, providers, HTTP endpoints, browser behavior, and game-state mutation remain unchanged.

## 2026-07-01

- Recorded successful real OpenAI smoke-test result (`npm run smoke:openai`).
- Verified local integration using the production server and `OpenAIResponseProvider` path.
- Confirmed exactly 1 billable request (gpt-5.4-mini) with no retries and no fallbacks.
- Validated secure API key handling (not stored, removed from environment afterward).

## 2026-06-28

- Added a controlled one-call real OpenAI smoke-test workflow (`npm run smoke:openai`).
- Implemented explicit safety gates and opt-in (`I_ACCEPT_API_CHARGES`) for real API verification.
- Added automated tests (95 total) including coverage for the smoke-test logic using mocked HTTP responses.
- Added a secure server-side OpenAI response provider using the official Responses API.
- Implemented `OpenAIResponseProvider` with support for `input_text` and `reasoning: { effort: "none" }`.
- Added environment variable configuration with strict validation and sane defaults.
- Refactored `src/webServer.mjs` to separate core logic from listening for better testability.
- Added `/api/npc-response` proxy with allowlist-based validation and request size limits (64 KiB).
- Implemented `SessionManager` in the browser to prevent stale responses after "New Game".
- Enhanced security: Redacted private evidence when public claim is not allowed.
- Enhanced robustness: Strictly validated OpenAI response statuses, sanitized 400 error messages, and correctly classified body-reading timeouts.
- Fixed concurrency handling: Removed reset() to prevent unstable state and ensured activeRequests never becomes negative.
- Added automated tests (74 total) covering security invariants and edge cases.
- Updated Developer Mode to display structured diagnostics for both successful and failed responses.

## 2026-06-26

- Added Developer Mode to the browser UI.
- Implemented read-only `getDeveloperDiagnostics()` API in `WerewolfGame` using `structuredClone`.
- Added granular diagnostics for NPC internal states, developer logs, and LLM provider metadata (prompts, evidence, usage).
- Added Developer Mode UI with log filtering by NPC and kind.
- Expanded automated test suite from 16 to 24 tests to cover developer diagnostics.
- Added `AGENTS.md` with persistent repository instructions.
- Updated documentation for Developer Mode usage and security.

## 2026-06-25

- Added a first browser UI adapter using the public action API and public snapshots.
- Added a local static server and `npm.cmd run web` startup script.
- Added browser controls for NPC questions, voting, night progression, and new in-memory games.
- Updated documentation for browser UI startup and the next developer-mode milestone.
- Added minimal suspicion updates from accusatory player questions.
- Added automated coverage for question-driven suspicion updates.
- Updated development status, TODOs, and roadmap for browser UI adapter implementation.
- Corrected the recorded Git state now that local `master` is synchronized with `origin/master`.

## 2026-06-19

- Decided that game sessions are memory-only and will not support save/load persistence.
- Updated the next milestone to browser UI adapter preparation.
- Added an injectable asynchronous NPC response provider interface.
- Added `PseudoResponseProvider` as the default implementation.
- Separated response-request construction and code-controlled claim decisions from utterance generation.
- Added provider response validation and question-level failure recovery.
- Converted the UI-independent action API, CLI, sample play, and tests to async usage.
- Expanded automated coverage from 10 to 15 tests.
- Added 10 automated core game tests using Node.js `node:test`.
- Covered role setup, action API responses, public snapshot privacy, NPC speech rules, voting, execution, seer privacy and claims, attacks, and win checks.
- Added `npm.cmd test` as the standard automated test command.
- Updated development status and roadmap; the next milestone is the LLM response provider interface.

## 2026-06-17

- Added `dispatchPlayerAction(action)` as a UI-independent game action API.
- Added `getPublicSnapshot()` for browser/CLI-safe state reads.
- Updated CLI and sample play to use the action API.
- Updated development status to reflect GitHub private repository setup and initial push.
- Added development continuity documents:
  - `DEVELOPMENT_STATUS.md`
  - `ROADMAP.md`
  - `DECISIONS.md`
  - `TODO.md`
  - `CHANGELOG.md`
- Prepared the project for Git-based development tracking.

## 2026-06-13

- Added the initial 5-player werewolf prototype.
- Added CLI play flow.
- Added pseudo-LLM NPC response generation.
- Added vote, execution, night, seer, werewolf attack, and win-check flow.
- Added sample play and audit script.

## 2026-11-15 — Disproven-claim liar penalty (D-027)

- A seer claim proven fabricated by a medium result now also makes the claimant more suspicious, not merely un-happens. In the user's 2026-11-15 playtest, the medium proved the werewolf's seer claim fake on Day 3, but D-025's reversal restored the liar to her pre-claim standing and she was treated as an ordinary gray: quieter citizens out-scored her in the aggregate tiebreaks on Days 3 and 4 and were executed instead, and the werewolves won. The disproof now adds a +4 suspicion penalty toward the claimant in every living observer's scores (the scale of one black seer result), exactly once per disproven claim, recorded as `liarPenalty` on the `claim_disproven` developer event.
- New `tests/disprovenClaimPenalty.test.mjs` adds 4 cases (penalty on top of reversal, once-only application, dead observers and the claimant's own scores untouched, the proven liar becoming the observers' vote target). The four D-025 expectations in `tests/claimDisclosureAndDisproof.test.mjs` that asserted a return to exact baseline now assert baseline + 4. Full regression 925/925 and `npm run sample` PASS. No live OpenAI call was made.

## 2026-11-15 — Werewolf attack reason label fix

- Fixed a log-only bug found while analysing the user's 2026-11-15 playtest: in `runWerewolfAttack`'s kill branch, the developer log's `reason` was computed after the target had been killed, at which point the claimed seer was already dead — so a kill of the claimed seer was always recorded as `lowest_suspicion_target_to_keep_suspects_alive` instead of `attacked_public_seer_claim`. Attack target selection was never affected. The reason is now decided from the pre-kill state, with an explicit check that the target is the claimed seer.
- New `tests/attackReasonLabel.test.mjs` adds 2 regression cases: the playtest pattern (the claimed seer is guarded on night 1, killed on night 2, and the log must say `attacked_public_seer_claim`) and a no-claim control that keeps the lowest-suspicion label. Full regression 921/921 and `npm run sample` PASS. No live OpenAI call was made.

## 2026-11-15 — Vote intention named in target answers (D-026)

- Answers about a specific player now also name the responder's actual vote intention when it is someone else. In the user's 2026-11-15 playtest, NPCs called the seer suspicious in answer to a leading question and then voted for the seer-blacked player — the votes were exactly the suspicion math, but the discussion never surfaced who each NPC meant to execute, because a mentioned-target answer evaluated only the named player. The response builder's mentioned-target branch now appends the existing top-suspect sentence (ranked identically to vote selection) whenever the discussed player is not the top suspect.
- The OpenAI provider instructions add a vote-intention rule: when the discussed player differs from `context.topSuspect`, the composed utterance must make the vote target clear in the NPC's own personality and tone (e.g. "X is suspicious too, but today I want to execute Y") and must not contradict the vote. Vote selection itself is unchanged.
- New `tests/voteIntentionInAnswers.test.mjs` adds 5 cases (non-top answer names the top suspect and matches `chooseVote`, no doubling for the top suspect itself, mild-suspicion variant, broadcast answers, provider instruction presence). Full regression 919/919 and `npm run sample` PASS. No live OpenAI call was made.

## 2026-11-15 — Claimed-player result disclosure and disproven-claim reversal (D-024, D-025)

- Asking an already-claimed player directly for a result ("霊能結果を教えて", "GJ先教えて") now publishes fresh results or guard history: disclosure was previously gated on role keywords, so such questions got only deflection and the new information never surfaced (observed in the user's 2026-11-15 playtest). Result-seeking phrasing runs the claim builder for claimed responders only, and falls through to ordinary answers when nothing fresh remains; unclaimed players still never claim from a result question alone.
- A medium result that disproves a public seer claim now undoes that claim's suspicion effects. Seer-claim registrations record the exact per-observer deltas they applied (claimant shift, contested rival bumps, per-result shifts) in `state.claimEffects`; because medium results are always genuine, a contradiction proves the seer claim fabricated, and all of its recorded shifts are inverted exactly once, with a `claim_disproven` developer event and a player-log notice naming the wrong result. Agreeing medium results change nothing. This resolves the consideration item raised by the user on 2026-11-13.
- New `tests/claimDisclosureAndDisproof.test.mjs` adds 9 cases (claimed medium/knight direct-question disclosure, unclaimed scope guard, fall-through with nothing fresh, uncontested and contested reversal math, agreement no-op, reverse-only-once, proactive-medium integration). Full regression 914/914 and `npm run sample` PASS. No live OpenAI call was made.

## 2026-11-15 — Medium proactive claim in decisive situations (D-023)

- Added a provider-selected proactive publication for the medium, gated on a decisive situation: an executed player had been blacked by a public seer claim (registered no later than the execution day) and the medium still holds that result unpublished. Previously the medium could only claim when asked or when rescue-claiming, so a game-deciding result — in the user's 2026-11-15 playtest, a werewolf result on the previous day's executee — could stay buried all game. A white result exposes the claiming "seer" as fake; a black result corroborates the claim.
- The decision (`claim_medium` / `stay_silent`) runs at day start after the seer-claim decisions, publishes all unpublished medium results through the existing claim registration with the ask-path wording, and falls back to silence on any provider failure; the pseudo provider deterministically publishes. Mornings without a decisive result make no decision call. Decision-request goals are now village-aligned for the medium instead of the wolf-aligned shared fallback.
- New `tests/mediumProactiveClaim.test.mjs` adds 10 cases (decisive white/black publication, non-decisive and post-execution-claim suppression, already-published suppression, silence and error fallbacks, dead medium, request goals/privacy, runNight integration, five-player exclusion). Full regression 905/905 and `npm run sample` PASS. No live OpenAI call was made.

## 2026-11-15 — Werewolf attack decision against a claimed knight (D-022)

- Added a provider-selected attack decision for the acting werewolf on nights when a knight claim is public (`village9`). Previously the targeting rule (claimed seer first, else lowest suspicion) never considered knight claims, so a claimed knight — who can never guard themselves — was untouchable at night (the user's 2026-11-15 playtest, where the claimed knight was passed over on both nights while guarding successfully twice).
- The decision offers one `attack_knight_<playerId>` candidate per living knight claimant (excluding the acting wolf) plus `attack_as_usual`; provider failures fall back to attacking as usual, and the pseudo provider deterministically attacks the first claimant. The request contains public claims and the acting wolf's own role only — never the night's guard target. Because werewolves do not know each other, a claimant who is a fake (a werewolf) can be bitten by the partner; that risk is accepted as natural.
- New `tests/werewolfAttackKnightDecision.test.mjs` adds 10 cases (pseudo attack, usual choice, error fallback, no-claim and self-claimant suppression, two claimants, seer-vs-knight trade-off, guard interplay, request privacy, five-player exclusion). Full regression 895/895 and `npm run sample` PASS. No live OpenAI call was made.

## 2026-11-15 — Fake seer claim shape choice (D-021)

- Fixed fabricated seer claims containing a divination result about the claimant himself — an impossible claim, since a genuine seer cannot divine themselves. The mirror fabrication produced it whenever the player the real seer had just blacked counter-claimed (found in the user's 2026-11-15 real-AI playtest, where the counter-claiming werewolf published a white result on himself).
- In that self-blacked situation only, the madman and werewolf seer decisions now offer two claim shapes plus silence: accuse (the fabricated newest result blacks the claimant who blacked him) or deny (white results only, mentioning neither the claimant nor the accuser). The pseudo provider deterministically prefers accuse; every other situation keeps the previous candidates and fabrication, and a werewolf accuse never blacks a werewolf.
- New `tests/fakeClaimShapeChoice.test.mjs` adds 10 cases; two existing expectations (werewolf W-A counter-claim, proactive-claim suspicion shifts) updated for the accuse default. Full regression 885/885 and `npm run sample` PASS. No live OpenAI call was made.

## 2026-11-14 — Knight claim history

- Genuine knight ask and rescue claims now publish the knight's complete guard history.
- Added `village9` werewolf fake-knight decisions after successful guards and after knight rescue claims, deterministic fabricated histories, and the real knight's counter decision.
- Added contested-knight suspicion handling, safe decision fallbacks, privacy protections, and focused tests.
- Corrected shared decision-request goals so the madman retains wolf-aligned goals and only the genuine knight receives village/guard-history goals; expanded regression coverage for K-A, decision caps and exclusivity, all fallback modes, K-C suppression, multi-night fabrication, and five-player exclusion.
