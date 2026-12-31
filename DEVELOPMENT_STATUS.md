# Development Status

## Random village members (D-053, 2026-12-31)

In review. Each new game draws its members at random from the twelve; no selection screen.

## Endgame vote survival (D-052, 2026-12-27)

Merged in PR #134 and deployed the same day. With four or fewer living NPCs, a voter who would be executed switches to a saving target when one exists.

## Reaction chain up to four speakers (D-051, 2026-12-27)

Merged in PR #133 and deployed the same day. The D-050 chain continues while new names appear, capped at four chained speakers, never repeating a speaker.

## Chained reaction after individual questions (D-050, 2026-12-26)

Merged in PR #132 and deployed the same evening. A living player named in an individual answer speaks once in reaction. One step only; broadcast unchanged.

## Broadcast speaking order (D-049, 2026-12-26)

Merged in PR #131 and deployed the same evening. First speaker from public-information tiers (blacked today, claimants, everyone else; shuffled within a tier), then each declared target answers next. Provider reacts to the preceding speech.

## Genuine seer morning silence (D-048, 2026-12-26)

Merged in PR #130 and deployed the same evening. The genuine seer withholds a morning result only with no black in hand, no rival claimant public, and a 5% roll. Results accumulate to the next morning.

## Fake seer follow-up publication (D-047, 2026-12-26)

Merged in PR #129 and deployed the same evening. Existing fake seer claimants get a follow-up publication choice every morning, even when the genuine seer published nothing. First claims unchanged; D-031 night budget kept.

## Question-pressure direction fix (2026-12-26 playtest)

Merged in PR #128 and deployed the same evening. 「サッちゃんに疑われているよ」 no longer raises suspicion of the suspector: a mentioned player in the 「Xに疑われ…」 shape does not take question pressure, the addressee of an individual question does, and a broadcast suspector mention pressures nobody. イッチ added as a Kasuga alias.

## Speech polish fixes (2026-12-26 playtest)

Merged in PR #127 and deployed the same evening. Three fixes from the evening playtest log: possessive phrases glued to a canonical address form are no longer rewritten （真島の兄弟 stays, not 兄弟の兄弟）; a passing mention of グレー no longer triggers a strategy reply (only proposal shapes like グレー吊り/グレーから詰める）; and self-reference by name is rewritten to the first person （桐生を吊る話 → 俺を吊る話）, with a matching fixed-instruction line.

## Relationship reactions (D-046, 2026-12-26)

Merged in PR #126 and deployed the same evening. Directed relationship notes colour the wording when a reply touches that person; stance and votes are untouched. This completes the three character-voice slices; cast selection is next.

## Catchphrase and ending strengthening (D-045, 2026-12-26)

Merged in PR #125 and deployed the same evening. Voice profiles carry the concrete speech traits from the source voice lists (laughter, endings, signature words, first-person unification), and the fixed provider instruction caps catchphrases to roughly one reply in several. Judged from playtest logs.

## Final words (D-044, 2026-12-26)

Merged in PR #124 and deployed the same evening. A dying NPC speaks one deterministic set line in character: before the execution notice, and after the morning discovery of a night kill. Two execution variants rotate by day and cast number; a public claimant uses the claimed variant. Lines come from cast data only, never the hidden role, so nothing leaks. First of three character-voice slices the user chose; catchphrase/endings and relationship reactions follow.

## Vote results and controls side by side (2026-12-26)

Merged in PR #121, the follow-up swap in PR #122, both deployed the same evening. The scenario selector now defaults to 9人村 (PR #123), since reloads kept resetting to the 5-player village she no longer plays. Desktop layout tuning under D-042, directed while looking at the screen: the question/vote controls and the vote-results panel sit side by side at the same height below the board, controls on the left nearer the centre (they are operated; results are only read) and wider (3fr:2fr), giving the board the reclaimed vertical space. Narrow screens still stack. CSS only; no element-id or engine changes.

## Seer results outrank the score table (D-043, 2026-12-18)

Merged in PR #120 and deployed to the home PC the same day. In suspect selection (vote and spoken stance), a genuine seer always tops a living divined-black player and never chooses a living divined-white player while anyone else remains; public score accumulation can no longer override private results (playtest 36). See DECISIONS.md D-043.

## Japanese bulletin board (D-042, 2026-12-18)

Merged in PR #119 and deployed to the home PC the same day. The static browser UI displays Japanese names and claim results, a scrollable character roster, and separate cards for questions, replies, and notices. Desktop controls sit below the board. The roster stacks above it on narrow screens.

## Claim-order points once; dead-target results published (D-041, 2026-12-16)

Merged in PR #118. The D-040 order pricing (−3 first, +2 per public rival) now applies only to an actor's first claim of a role — follow-up publications are free, so silence gains nothing and the genuine seer's daily publication costs nothing — and the proactive seer claim announces dead-target results instead of withholding them. See DECISIONS.md D-041.

## Claim-order suspicion (D-040, 2026-12-16)

Merged in PR #117 and deployed to the home PC the same day. The arriving claim alone is charged, +2 per same-role claimant already public; the first claimant keeps the −3 bonus and existing claimants are never re-charged. See DECISIONS.md D-040.

## Playtest 33 fixes: counter-claim narration and roster materials (2026-12-16)

Merged in PR #116 and deployed to the home PC the same day. The genuine knight's day-discussion counter-claim no longer prints the vote-time rescue narration, and response materials always carry the public alive/dead roster (validator and provider input included) so dead claimants stop being treated as live discussion targets when the evidence selection drops their death announcements.

## Address-form normalization (D-039, 2026-12-15)

Merged in PR #115 and deployed to the home PC the same day. Provider speech is rewritten to the speaker's canonical address forms after generation; claim announcements stay verbatim. See DECISIONS.md D-039.

## Werewolf attack targets exclude werewolves (2026-11-29)

Bug fix, in review. Playtest 30's last werewolf bit himself through the claimed-seer branch, which bypassed the attack candidate filter. Candidates are now the living non-werewolves on all three targeting paths (claimed seer, lowest suspicion, D-022 knight decision).

## Rival-claimant results and the claim-result ledger (2026-11-28)

D-038 is in review. A seer result aimed at a rival claimant of the same role no longer moves suspicion — it only restates a rivalry the +2 charges already price — and results published on a player while they were still an unclaimed gray are cancelled exactly, from a new `claimResultEffects` ledger, at the moment that player's own claim forms the rivalry. The cancellation trigger is a public event, not a hidden truth, and no other claim effect is ever reversed.

## Per-observer seer-result trust — claim trust (2026-11-25)

D-037 is in review. Seer results were the last uniform input to suspicion: one black result moved every observer by +4, so score tables converged and votes piled onto a single target. Roster members now carry `claimTrust` (trusting / standard / skeptical), and `applyClaimToSuspicion` weights each published seer result per observer (6/4/2, halved when contested). Claimant, rival and contradiction effects stay uniform; speech is untouched — the trait lives in the scores until real play shows whether it needs to surface in words.

## Ask-path claim delivery and playtest-26 fixes (2026-11-25)

D-036 is in review. Playtest 26 (the first real-AI game on the D-035 build) exposed a divergence: a claim prepared on the ask path registered behind a composed answer that never announced it, so the dashboard, the contradiction model and the other NPCs' materials treated the genuine medium as claimed while the conversation showed no claim. Prepared ask-path claim announcements are now delivered verbatim (set phrases, no provider composition), exactly like the day-start and rescue paths. The same change fixes the fabricated-medium suffix grammar (no sentence ending after 「ではない」) and fills in 堂島大吾's superior address exceptions （桐生さん / 真島さん / 冴島さん）.

## Claim announcements in per-character set phrases (2026-11-25)

D-035 is in review. Claim announcement texts were the one speech surface the cast voices never touched: they are built by engine/response builders and published verbatim, so a werewolf's fabricated seer claim and the genuine seer's claim read identically apart from the names. Each roster member now owns `claimVoice` set phrases (openings per role, follow-up leads, an initial-seer closing, and a per-character sentence ending for the result lines), and all claim builders — proactive, rescue, ask-path genuine, fabricated on both the engine and ask paths, and restatements — compose set phrase + canonical result lines, keeping results unambiguous. NPCs without claimVoice data fall back to the previous canonical texts. The same change pins two provider instructions from the same playtest: replace names written in baseText/topSuspect with the addressForms form when speaking, and never soften or flip the direction of a decided stance.


## Voice materials validator pass-through fix (2026-11-25)

The cast voices never reached the model in web play: `validateNpc` in `src/validator.mjs` allowlist-reconstructs the npc object and dropped `voiceProfile`, `callName`, and `addressForms`, so the provider composed from name, personality, and speechStyle alone. This made the PR #107 instruction strengthening and the PR #108 dialect pins inert on the real path (their tests bypass the validator). The validator now passes the three optional fields through with bounds, and a new chained test (request → validation → provider material) guards the path. With this fix, the voice instructions and dialect pins apply in web play for the first time.

## Dialect pinning for the cast (2026-11-25)

Follow-up to the voice instruction strengthening (PR #107). In real-AI play, members whose voiceProfiles named no dialect borrowed the room's register: 趙天佑 copied 足立宏一's phrasing and rough tone, and 難波悠 spoke Kansai-ben. Every voiceProfile now pins its dialect （標準語 for ten members, with explicit negative pins for 難波 and 趙； 関西弁 only for 真島吾朗 and 冴島大河）, and the VOICE instruction forbids matching other participants' or the player's dialect, register, or phrasing. No engine logic or materials shape changed.

## Voice instruction strengthening (2026-11-25)

Follow-up to D-034 Slice 1 (merged in PR #106). A first real-AI game on the cast build showed Day-1 utterances staying near-verbatim to the generic base text: the voice material reached the model, but the single closing instruction was too weak against the stance instruction. The OpenAI fixed instructions now take only stance and facts from baseText and explicitly forbid inheriting its wording/register, and a new VOICE rule placed second makes voiceProfile the top-priority speaking guide (above personality and speechStyle), including its first person, sentence endings and catchphrases. Each roster voiceProfile also carries one short example line in the character's register. No engine logic, materials shape, or snapshot shape changed.

## Yakuza cast and voice materials — Slice 1 (2026-11-24)

D-034 Slice 1 was merged in PR #106. The twelve-member roster supports explicit ordered selection, pinned members plus seeded random fill, and roster-order defaults. Selected slots receive the existing role sequence; sample role and suspicion tables remain per-id. Utterance requests and OpenAI materials now carry voice profiles, standard appellations and per-pair addresses, including dead participants. Decision requests and the public snapshot shape are unchanged.

The new lean assignment is npc1 neutral, npc2 gray, npc3 roller, npc4 neutral, npc5 neutral, npc6 gray, npc7 gray, npc8 gray, npc9 neutral, npc10 roller, npc11 roller, npc12 roller. No strategy, claim, persuasion or board-assessment logic changed. The browser UI is untouched: the web game's default cast is the first nine / first five roster members until Slice 2 adds selection UI.

Fifteen new tests cover roster integrity, addresses, validation, seeded selection, slot roles, sample per-id roles, request materials, provider defaults, snapshot privacy, and the pinned ja-JP name-tiebreak order. Existing fixtures were migrated by slot, with name-order ties and source spans adjusted to preserve their original assertions. Name tiebreaks use `compareNames` (pinned "ja-JP" collation) so results do not depend on the runtime's default locale. Validation: npm test 1020/1020 PASS on Linux and Windows; npm run sample all six audit checks PASS; git diff --check clean. No live LLM API calls.


## Board assessment for contested claim groups (2026-11-22)

D-033 was merged in PR #105. Living observers of conflicting seer/medium claim groups now decide an execution order from an engine-computed public board digest. Assessments persist in game state with a per-observer/role/day cap, run before direct/broadcast replies and vote casts (including rescue re-casts), and safely fall back to no preference. Shared vote/reply selection switches only within the four-point margin after strategy lean; matching black-result choices receive the approved reply and vote declaration. Public snapshots exclude assessments, and pseudo preferences and suspicion scores remain unchanged. D-032 was merged in PR #104.

Twenty new tests cover public-only digests and death status, distinct blacks, playtest-22 margins, reply/strategy/persuasion precedence, both scenarios, three claimants, exclusion and daily caps, frozen request privacy, failures, pseudo invariance, structured interpreter working-copy persistence, strategy-adjustment order, and both rescue re-vote paths. The existing village9 progression test now awaits asynchronous runVote instead of asserting before it settles. Validation: npm.cmd test 1005/1005 PASS; npm.cmd run sample all six audit checks PASS; git diff --check clean. npm.cmd is used because PowerShell blocks npm.ps1. No live API calls or commits.

## Persuasion (2026-11-22)

D-032 was merged in PR #104. Direct and broadcast assertions now offer each eligible listener a safe D-014 acceptance decision, with engine-controlled suspicion shifts and daily caps stored in state. Matching replies acknowledge the listener's adjusted position; claims and strategy proposals keep precedence. Broadcast replies expose engine-known vote declarations for a non-cascading, four-point-margin persuasion wave after all replies. Public snapshots exclude persuasion records and the pseudo provider rejects by default.

The 24 new tests cover acceptance/rejection, tied and deep top suspects, lean-aware selection, all acknowledgment forms, vocabulary and ambiguous input, day caps, direct/self/dead exclusions, provider failures, frozen request privacy, declaration provenance/deduplication/margin, non-cascading waves, claim/strategy precedence, and both scenarios. Validation: npm test 985/985 PASS; npm run sample all six audit checks PASS; git diff --check clean. No live API calls or commits. D-031 was merged in PR #103.

## Fabricated claim night cap (2026-11-22)

D-031 was merged in PR #103. A fabricated seer claim's published results now never exceed the nights that have passed (day - 1): the ask-path extension from D-029 and the engine's follow-up fabrication both check the claimant's cumulative published seer results first, and a spent budget falls back to restating the published results (ask path) or publishing nothing (follow-up decision). Medium and knight fabrications already satisfy the same bound by construction and are pinned by regression tests. Found in the user's 2026-11-22 playtest, where a madman published three seer results on day 2. Validation: npm test passes 961/961; npm run sample passes all six audit checks; git diff --check is clean. No external API calls were made.

## Individual NPC strategy lean (2026-11-17)

D-030 Phase A is merged in PR #101; Phase B was merged in PR #102. DEFAULT_PLAYERS now owns each NPC's strategyLean, and the existing player creation copies it into runtime state. strategyLeanFor reads only that setting, defaulting to neutral when absent. The final nine-NPC assignment is recorded in DECISIONS.md D-030, including the user's Beni=roller and Fumi=neutral decision. Vote and reply consumers are unchanged.

Tests cover all nine runtime assignments, independence from speech style and role, missing-setting fallback, and the existing behavioral cases using explicit lean fixtures. Validation: npm test passes 956/956 (0 failures, cancelled, skipped, or todo); npm run sample passes all six audit checks; git diff --check is clean. No external API calls were made.

## Personality strategy lean (2026-11-16)

D-030 Phase A was merged in PR #101. In `village9`, votes and response requests share the personality-adjusted top suspect: roller/gray preferences can switch candidate sides within four suspicion points, and strategy proposals receive agreement or disagreement naming that target. Claim publication and maintenance retain priority. Five-player behavior, suspicion updates, CO decisions, fabricated results, and night actions are unchanged. The new suite covers mapping, boundaries, candidate eligibility, tie ordering, vote/reply consistency, proposal vocabulary, broadcast, and claim precedence. The rollback-runbook test now normalizes CRLF before checking fenced code, allowing the same assertions on Windows checkouts.

Validation: `npm test` passes 954/954 (0 failures, cancelled, skipped, or todo); `npm run sample` passes all six audit checks; `git diff --check` is clean. No external API calls were made.

## Phase 6 ask-path claim maintenance slice

D-029 is merged (PR #100). On the ask path, claimed players now maintain their claims: genuine claimants publish fresh results as before or restate the published ones, and fake claimants extend their fabricated seer, knight, and medium claims under the same fabrication rules as the day-start and rescue decision points, so the pre-claim deflection no longer exposes a fake claimant who is asked directly. Found in the 2026-11-16 self-play playtest, where a fake knight answered two direct guard-history questions with the unclaimed template and was executed on that tell.

## Phase 6 fake-medium and contradiction slice

D-028 is merged (PR #99). Werewolves and the madman can make privacy-safe, provider-selected medium claims in `village9`; the engine owns fabrication and consistency. Medium-involved result disagreements now charge every living involved claimant symmetrically once per target and never reverse prior claim effects. D-025 and D-027 are superseded.

## Evidence text fix

Fixed the mid-game "no response" failures from the 2026-11-13 real-AI playtest: the `knight_guard` and `medium_result` knownInfo entries carried no `text`, so when a question mentioning the relevant player selected one as private stance evidence, the server-side request validator rejected the whole NPC response request (`bad_request: context.privateStanceEvidence[0].text must be a string`) and the NPC failed to answer. In the playtest this silenced the knight three times in a row on day 5 (every question mentioned the player he had guarded on night 4). Both entry types now record a `text`, matching the seer_result entry. New `tests/evidenceText.test.mjs` adds 2 cases; full regression passes and `npm run sample` PASS.

## Player vote

The player now holds one vote (D-018), decided with the user on 2026-11-13: equal weight to an NPC's, cast simultaneously so NPC votes never react to it, and changeable when a rescue claim pauses the resolution for a re-vote. Engine: `cast_player_vote` action plus an optional target on `advance_vote`; the vote is tallied and recorded as voter `player` （あなた）, ties still break by aggregate NPC suspicion, and `runNight` refuses while a re-vote is pending. Browser: a "Your vote" target selector beside the Vote button; CLI: `vote [<npcId|name|alias>]` with a pause notice instead of the usual night auto-chain. New `tests/playerVote.test.mjs` adds 6 cases; full regression passes and `npm run sample` PASS.

## Broadcast rate-limit fix

The answer failures in the 2026-11-11 real-AI playtests (NPCs failing to answer during broadcast questions) were traced to the web server's own rate limiter, not OpenAI: `/api/npc-response` rejected requests past the configured per-minute cap with the same 429 "Too many requests" shape, and the default cap was 10/minute — less than one nine-NPC broadcast plus a follow-up. The default `OPENAI_MAX_REQUESTS_PER_MINUTE` is now 30, which fits broadcasts and normal paced play while keeping the cost guard; the limiter itself is unchanged. New `tests/rateLimitBroadcast.test.mjs` adds 2 cases; full regression passes and `npm run sample` PASS.
## Mention-matching fix (romaji names)

Fixed the defect behind the 2026-11-11 playtest slip in which an NPC asked about Hana (romaji "hanaと対決するか？") answered about the dead Aoi: `extractMentionedPlayerIds` substring-matched Aoi's one-letter alias "A" inside "hana" and returned roster order, so the first "mentioned" player was Aoi. One-letter labels now count only when they stand alone (non-letter boundaries), and matches are ordered by longest matching label. New `tests/mentionMatching.test.mjs` adds 6 cases; full regression 839/839 and `npm run sample` PASS.

## Log export (Save Log) slice

A Save Log button (D-017) downloads a text export of the current game: player log and votes from the public snapshot, plus the developer snapshot and full developer event log when Developer Mode is on. The pure builder lives in `public/logExport.mjs`; sessions remain unpersisted (D-009). New `tests/logExport.test.mjs` adds 3 cases; full regression 833/833 and `npm run sample` PASS.

## Broadcast question （全員に話しかける) slice

Broadcast questions (D-016) are implemented. The new `ask_all` player action asks one question to every living NPC in roster order through the ordinary per-NPC response path: the question is logged once (addressed to 全員）, question pressure is applied exactly once, and ask-based claims can fire for any NPC under the existing conditions. The browser gained an "Ask All" button next to Ask, and the CLI an `ask-all` command. New `tests/askAll.test.mjs` adds 6 cases; full regression 830/830 and `npm run sample` PASS. Awaiting the user's real-AI playtest.

## Rescue claim （土壇場CO) slice

Rescue claims (D-015) are implemented. Inside the now-asynchronous `runVote()`, a living, not-yet-claimed seer, medium, or knight who would be executed by the provisional tally claims first — engine-fabricated from their own private knowledge, including a bare declaration when they have no results yet — and the vote is re-cast with the claim's suspicion effects applied. Registered public claims now shift other NPCs' suspicion on every registration path: uncontested claims are believed by default (claimant −3, seer results ±4), contested seer claims raise suspicion of both claimants (+2) with weaker results (±2). A rescue seer claim with results runs the D-019 werewolf decision and then the existing D-014 madman decision before the re-vote, so a rescue claim is not automatically believed. Only final votes are recorded. Werewolves and the madman do not rescue-claim. Awaiting the user's real-AI playtest.

## Role-leak wording unification

The deterministic denial and deflection wordings in `buildNpcResponseRequest` no longer depend on the hidden role: the werewolf-only phrasings found in the 2026-11-09 playtest are gone, and every role uses the same text. Regression coverage in `tests/deflectionWording.test.mjs`. This covers the fixed template (pseudo) wording; the real-AI composition path can only be checked by playtest.

## Phase 6 werewolf fake-seer decision slice

D-019 is implemented for `village9`. The first living werewolf may counter a genuine proactive or rescue seer publication (W-A), an alive werewolf claimant may add one result after a later proactive publication (W-B), and a werewolf may claim first during the existing day-start sequence when no proactive or public seer claim exists (W-C). Werewolf decisions run before the madman, provider failures safely become silence, the engine owns fabricated contents and claim effects, black fabrications exclude both werewolves, and decision requests expose no other role or private knowledge. Default five-player and `sample` behavior remain unchanged. Automated regression: 862/862; sample audit PASS.

## Phase 6 madman counter-CO decision slice

The D-014 controlled `chooseAction` trial is implemented for the nine-player madman countering proactive seer claims. The engine owns candidate validation, safe-silence fallback, fabricated results, claim registration, and privacy boundaries. `runNight()` now awaits the day-start decision; the existing browser, CLI, and sample dispatch paths already await commands. Default and sample five-player behavior remains unchanged.


Last updated: 2026-11-08

## Current State

- 占い師の能動的なCOを、branch `feat/proactive-seer-claim` で実装中である。従来はプレイヤーが役職を直接聞いたときだけ占い師が名乗る仕組みで、通常プレイでは誰もCOしなかった（2026-11-08 のユーザー実プレイで確認）。`runNight()` が朝の開始アナウンス直後に新規 `emitProactiveSeerClaim()` を呼ぶようになり、生存している占い師NPCに未公開の占い結果があれば、質問時COと同じ登録経路（player log、`npc_response`／`public_claim` の public info、`publicClaims`、developer log）で自動的に発表する。新規の純粋関数 `buildProactiveSeerClaim`（`src/responseGenerator.mjs`）は従来のゲート（占い師役職と `claim_when_directly_asked_after_result` ポリシー）を維持し、対象が生存している結果だけを発表する。死者への結果は公開せず、質問時に聞かれた場合の経路に残す。すでに公開済みの結果は繰り返さず、初回はCOの文面、2回目以降は追加結果の文面になる。人狼は従来どおり名乗らず、claim とゲーム状態は engine 管理のまま（D-007）。発表文は決定的に生成し、provider を経由しない。なお既存の仕様上、公開済みの占い師は人狼の襲撃対象として優先されるため、能動的COは情報と引き換えに占い師の身を危険にさらす、本物の人狼らしいトレードオフになる。新規 `tests/proactiveSeerClaim.test.mjs` 7件を含む full regression 804/804、sample PASS、実 OpenAI call なし。レビューと merge は pending である。
- 生成NPC発話の構成方法は、PR #72 で `master` へ merge 済みである。OpenAI provider の固定指示は従来、`responsePlan.baseText` を絶対的な事実ベースとして言い換えることだけを許可していたため、実 AI 利用時も発言内容が pseudo とほぼ同一だった（2026-11-08 のユーザー実プレイで確認）。変更後は、baseText をゲーム側が決めた立場・結論と位置づけ、モデルは渡された `publicEvidence` と `shareableKnownEvidence` の範囲で理由づけや意見を含む発言を自分の言葉で組み立てる。事実の捏造、立場との矛盾、隠し情報の開示（claim は `publicClaimAllowed` のときだけ）は引き続き禁止し、出力は発話テキストのみ、ゲーム状態は engine が管理する境界（D-007）を維持する。併せて `selectRelevantPublicInfo` の材料範囲を広げた（候補プールは直近16件、提供は言及一致を優先して最大8件、最低4件を直近文脈で補完し、時系列順）。pseudo provider と決定的な baseText は変更していない。新規 `tests/npcUtteranceComposition.test.mjs` 3件を含む full regression 797/797、sample PASS、実 OpenAI call なし。ユーザーによる実プレイでの体感確認が次のステップである。
- 自然言語の意図解析の最小改善は、PR #70 で `master` へ merge 済みである。Issue #68 での Codex 調査提案に基づき、`PseudoInterpreterProvider` に決定的なフィクスチャを1件追加した。生存している他メンバーを名指しし、文末（文の終わり、句読点、終助詞）で閉じる明示的な投票宣言（例:「Aoiに投票する」）だけを `vote_declaration` として解釈し、それ以外（対象なし、死亡・本人への言及、複数名の言及、「投票するかどうか迷っている」のような逡巡）は従来の question / non_game_statement フォールバックを維持する。schema、validation、commit pipeline は変更しておらず、vote フェーズでのみ `validatePhase3Response` が candidate_valid として受け入れることを新規テストで確認した。TODO の「Improve natural language intent parsing」自体は未完了のままで、これはその第一歩である。新規 `tests/interpreterPseudoVoteDeclaration.test.mjs` 9件を含む。PR #69 と合わせた merge 後の full regression は 794/794、sample PASS、実 OpenAI call なし。
- 生成NPC発話の構造検証は、PR #69 で `master` へ merge 済みである。既存の `validateNpcUtteranceStructure`（`src/utteranceGuard.mjs`）は単体テストのみで本番経路から呼ばれていなかったため、共有の受け入れ点である `validateProviderResponse`（`src/responseProvider.mjs`）に接続した。改行、制御文字、JSON／Markdownラッパー、役割接頭辞、段階指示、240コードポイント超過などの形式違反は、違反コード付きの `TypeError` で invalid provider response として拒否され、Engine 側の既存の provider-error 経路で graceful に処理される。HTML マークアップだけはこの層では拒否しない。表示側が Browser の `textContent` と CLI の terminal sanitizer で無力化する契約（BLR-010）に従い、ガード自体は引き続き違反として報告する。Phase 6 Structured Route、Candidate Validation、Commit、Delivery、schema、feature flag default は変更していない。新規 `tests/responseProvider.test.mjs` 10件を含む。実 OpenAI call なし。

- Release-readiness audit Finding F-01のOpenAI NPC candidate cost-control hardeningは、通常の2-parent merge commit `4a510d902c7d455d7ed7c3c1e96a5d89c814f9ea`で`master`へ取り込み済みである。Candidate invoker instanceはprocess-localな60秒rolling fetch-start budget、bounded concurrency lease、configured `max_output_tokens`を所有し、Server handler lifetime／CLI process lifetimeで共有する。Local denialはqueue、hidden retry、synthetic Retry-After、pseudo fallbackなしでfail closedする。

- Finding F-02／F-03 hardeningは、approved head `492c549e9c171a0ecb906744735184e9aed43145`をsecond parentとする通常の2-parent merge commit `a039bd1f19e83bbe8ba65573071c0dc64f3b15c9`で`master`へ取り込み済みである。Structured Route／authoritative NPC Commitとlive Deliveryを分離し、engine-private handoffはPlayer publicationが`acknowledged`または`evidence_recorded`になるまでNPC pumpを開始しない。Browser／CLIはPlayer writerをawaitした後だけ明示completionを呼ぶ。Player表示失敗またはDeliveryの`retry_required`／非terminal failureでは同一frozen actionとhandoffを保持し、Browserの同一Ask controlまたはCLIの`retry` commandからだけ再開する。`repeat_sink`／`ack_only`はorchestrator-owned retry identityへ戻し、Provider、Validation、Preparation、Commit、Player action dispatchを再実行しない。Terminal deliveryだけがengine handoffをsettleし、それまではauthoritative mutation gateを閉じたままにする。Browser New Gameは旧generationを先にinvalidateし、旧session NPC DOM nodeをbookkeeping reset前に除去し、stale sink callbackとuntracked node再挿入を拒否する。Authority、Provider、Validation、Preparation、Commit、Delivery controller／orchestrator／sink contractは変更せず、`NPC_STRUCTURED_REACTION_MODE`はdefault-offである。Approved headのfull regressionは657/657 PASSであり、merge-commit workflow runは主張しない。

- Finding F-04 NPC production observabilityは、approved head `c4a1bc2f4fe485b17dd6a1b3da4ed65f537757e3`をsecond parentとする通常の2-parent merge commit `759b645591d479979d3ad50cab420adb1f8879ab`で`master`へ取り込み済みである。Browser／CLIは各enabled sessionにcapacity 200のprivate in-memory ledgerを1つ作り、既存Structured Route、Delivery Controller、Delivery Orchestratorのstrict redacted eventを同じ同期observerへ接続する。Ledgerはexact 21-field normalized record、oldest-first eviction、saturating counters、last-safe-order exhaustion、strict frozen snapshot、fixed single-line formatterを提供する。Browser Developer Modeは最新100件、CLI `dev`は最新20件、`--show-dev`はaction後の未表示recordだけを投影する。Flag-offまたは外部注入CLI gameはledgerを作らず、Player-facing UI／通常CLI出力、authoritative state、public/developer snapshot、provider/route/delivery contractを変更しない。New Game／process終了でledgerをreset・discardし、persistence、remote telemetry、network、raw prompt／response、Known Information、role／team、provider exceptionの保持は0である。Approved headのfull regressionは681/681 PASSであり、merge-commit workflow runは主張しない。

- Finding F-05 rollback hardeningは、approved head `5417d5175aaab16368b3ed57f7e2d08e08c0fe0c`をsecond parentとする通常の2-parent merge commit `35ddce7ffba21253b89c17ece92a98316cfaa7e4`で`master`へ取り込み済みである。日本語operator runbookと決定的なtestsは、Structured-only／process-wide rollback、flag capture、restart、in-flight／commit／delivery、privacy、fail-closed verificationを固定する。Approved headのfull regressionは688/688 PASSであり、merge-commit workflow runは主張しない。Production runtime差分、API key操作、実OpenAI API call、billable smokeは0で、`NPC_STRUCTURED_REACTION_MODE`はdefault-offのままである。

- Structured lifecycle／fallback correctionは、approved head `b9670de1a8c0740321f02dbdcd0861f8ec4a48ec`をsecond parentとする通常の2-parent merge commit `fa7757f72cf4b95b2f52c1f94c0fc6ee2f12b98b`で`master`へ取り込み済みである。Successful structured NPC commitはcanonical graph appendと同じatomic replacementでlive phaseを`player_question -> day_discussion`へ閉じ、terminal pre-NPC failureはexact ownerを確認するengine-private CAS settlementで同じphaseを閉じる。Structured mode ONのaccepted `ask_npc`はInterpreterのnonvalidated／malformed／unknown outcomeでもlegacy Provider／displayへfall throughしない。Approved-head CIは731/731 PASSであり、merge-commit workflow runは主張しない。

- Replacement F-06 broader pseudo／mock acceptanceは、approved head `ed613c7aeb5ce420a73ce045547259129dea9049`をsecond parentとする通常の2-parent merge commit `a5295e2606b55917cae20d937024aebb0d64a4ae`（PR #66）で`master`へ取り込み済みである。Merged evidenceはEngine 17/17、Browser 5/5、CLI／Server 10/10、新規32/32、focused 600/600、全体763/763とsample PASSを含む。このbaselineからE4 manual real-browserを開始し、E4-001〜005、E4-006 source drain、E4-007 source abandonはPASSしたが、fresh disabled Browserのlegacy API／Engine responseが成功しているのに最終DOM reconciliationがIDなしlegacy NPC nodeを除外するHIGH defectを確認したため、E4は未完了のBLOCKED outcomeとして停止した。E4-008／009とE5は`NOT_RUN`である。過去の未完了Goal recordはユーザーにより手動削除済みだが、削除をcompletionまたはresumeとして扱わない。

- Browser legacy display reconciliation correctionは、baseline `a5295e2606b55917cae20d937024aebb0d64a4ae`からbranch `fix/phase6-browser-legacy-display-reconciliation`で実装中である。`playerFacingLog`の全entryをvisible model authorityとして保持し、IDなしlegacy nodeを最終`replaceChildren()`から除外しない。Canonical NPCの`afterPlayerCount`は引き続きpublication-backed Player nodeだけを数える。Production changeは`public/browserApp.mjs`だけで、Engine、API、Provider、Route、Commit、Delivery、schema、feature flag defaultは変更しない。BLR-001〜010 suite 12/12、focused Browser／legacy／rollback bundle 115/115、full regression 775/775、sampleがPASSする。独立レビューとmergeはpendingで、real-browser correction verificationはまだ主張しない。

- The Phase 6 NPC authority-integration architecture decision and Slices 1–6 are merged on `master`; PR #58 was incorporated by the normal two-parent merge commit `6d10fc9e0d06723bcfd8c24b0fb7b32522664572`. Slice 6 wires the existing default-off `NPC_STRUCTURED_REACTION_MODE` to the production Player-question boundary: disabled sessions retain the unchanged legacy NPC provider/display path, while enabled sessions exclusively invoke the Structured Route, suppress legacy fallback for that logical reaction, and use eligible committed outcomes only as hints to the delivery orchestrator. Browser and CLI construct their existing safe sink wrappers; the server registers the strict candidate endpoint only while the flag is enabled. Delivery discovery remains controller-owned, authoritative writes remain `WerewolfGame.state`-owned, route/provider failures stay redacted, reset invalidates route/delivery callbacks, and no delivery failure reruns Provider, Validation, Preparation, or Commit. The original Structured Route Goal was not resumed. It was superseded by the rewritten replacement Goal. After the replacement implementation was merged, the obsolete BLOCKED Goal was manually removed from the goal-management system. Its historical context remains in Git history and project documents.

- Conversation pipeline migration Phases 1-5 are merged on `master`: pure domain contracts/renderers, shadow transport, authoritative player-candidate validation, atomic player conversation commit, exact compatibility mapping, structured player history/delivery, explicit pre-cutover drain, and browser/CLI sink acknowledgement. Migration feature flags remain default-off with strict dependencies.
- Phase 4 writes exactly one strict `PlayerLegacyDisplayCompatibilityRecord` for each structured player publication and unchanged legacy entry in the same atomic `N -> N+1` transaction. Phase 5 resolves that identity without positional/text inference and keeps history, live delivery, and acknowledgement separate.
- Phase 6 architecture is defined in `docs/conversation-pipeline-design.md`. The merged foundation provides the default-off flag, engine-owned logical/attempt identity domains, pure known-information projection, and no-op route compatibility; it does not call a candidate provider or perform an NPC structured commit.
- The browser-safe engine identity/fingerprint implementation and SHA-256 boundary coverage are merged. No weak random fallback, Node-only browser import, dependency, polyfill, or bundler was added.
- The Phase 6 NPC candidate-validation contract is defined authoritatively, including exact raw success-response transport evidence, the pure validation input, observed-candidate fingerprint ownership, live applicability snapshot, all pending/logical status routes, terminal duplicate/conflict versus hard-stale precedence, total evaluation order, transport reason-code ownership, request/response envelopes, proposal authorization, immutable validated value, redacted rejection union, and validation-only lifecycle boundary. Header shape/semantic ownership, the exact active 18-code set and 25 step/stage/location tuples, reserved non-rejection identifiers, and exact `result_claim` first-failure precedence are closed.
- Phase 6 actor-ineligibility failure ownership is now explicitly layer-scoped. `actor_ineligible` remains reserved and unexported only in the candidate-validation rejection union, where current actor applicability changes are `stale_request`; it remains active in the distinct Preparation and Authoritative Commit rejection unions, where an engine-owned current actor that is absent, dead, or unable to speak fails before policy/reference/target/fact checks. `permission_denied` remains policy/disclosure-only. No runtime, test, schema, version, provider, coordinator, commit, delivery, or route behavior changed.
- The isolated validation-only implementation is merged on `master` and exposes one synchronous `validateNpcReactionCandidate(input)` entrypoint plus closed constants and `NpcReactionCandidateValidationInvariantError`. It implements exact stages 0 through 18, raw transport validation, the active 18-code set, strict detached candidate reconstruction, engine-owned fingerprints, authorization, stale/duplicate/conflict classification, stage-17 deterministic rechecks, and recursively frozen results. It is not imported by `WerewolfGame`, browser, CLI, server, provider, or HTTP adapters and performs no provider call, route change, state mutation, version increment, publication, or display.
- The authoritative Phase 6 preparation contract defines the canonical-only `NpcReactionPlan`, pure `prepareNpcReaction(input)` boundary, strict snapshot/allocation/order inputs, all closed logical/attempt/actor applicability states, the shared four-claim candidate/allocation/result cap, exact proposal-to-artifact mapping, zero-effect Phase 6/8 boundary, deterministic presentation policy, canonical `NpcReactionCommitDelta`, closed preparation result/rejection/invariant contracts, and uncommitted idempotency reservation.
- The authoritative Phase 6 commit contract is defined: replay/conflict precedes stale applicability and CAS, a separate reaction idempotency record plus shared session uniqueness constraints protect the complete graph, copy-on-write publishes one canonical plan/claim/event/segment/publication/result graph from the commit input's precondition `N` to result `N+1`, and coordinator cleanup remains a separate nonauthoritative root transaction without another increment. The isolated non-routing implementation now provides this commit primitive and exact replay result, but it is not imported by `WerewolfGame` or any provider, route, endpoint, browser, CLI, delivery, or Renderer path.
- Docs PR C1 closes runtime ownership and ledger semantics without adding runtime: the existing `state.conversation.publications`, `nextPublicationSlotOrder`, and `nextRecordAppendOrder` fields form one authoritative registry shared by player, NPC, and future Phase 7 publication records, with dense integrity, exhaustion, replay, rollback, and delivery separation. Renderer/provider/selection/fallback/delivery/acknowledgement processing is nonauthoritative. A future `NpcUtterancePublicationFinalized` append is instead a separate authoritative copy-on-write transaction that reuses the reserved slot, increments the record counter and `stateVersion` once on success, and increments neither on replay/failure. Its record `stateVersion` remains originating-reaction provenance; the exact Phase 7 append API/version evidence is still undefined.
- C1 defines one nonauthoritative session-local `NpcReactionCoordinatorControlRoot` containing logical reactions, attempts, terminal reservations, tombstones, and terminal order. Complete planned-logical creation atomically inserts its logical entry and reservation, consumes one terminal order only on root replacement, and checks an engine-built authoritative committed-plan collision projection. Authoritative reaction commit and coordinator cleanup are separate root transactions: after authoritative commit, cleanup failure preserves the byte-identical pre-terminalization control root (`active`, validated winner, prior nonwinner statuses, reservation, no tombstone). Cleanup pending is a runtime-private cross-root condition, not a new logical/attempt enum or record, and only the coordinator may retry one detached cleanup transaction; replay remains separate and authoritative-first. Reset destroys the full root and runtime handles. Combined reservation/tombstone capacity is 1024. Slice 6 now reaches this coordinator only through the default-off Structured Route; the legacy provisional NPC route remains available only on the disabled cutover branch.
- The Phase 6 C2 canonical NPC delivery contract is now defined without runtime changes. One independent session-local `NpcPublicationDeliveryController` owns strict discovery, head-of-line slot ordering, canonical payload preparation, deadlines/abort, opaque sink receipts, acknowledgements, exact retry tokens, duplicate/stale suppression, reset invalidation, and redacted observations. Current publication state is separate from a bounded retained-attempt registry (1024 current records, 3072 attempts), so consumer replacement preserves old-generation abandoned identity while publishing a new pending current record and invalidating old callbacks/capabilities. `ack_only` originates only from sink success; no transport failure produces it. Proved no-effect retry exhaustion is `terminal_exhausted`, while unknown visible effect is `terminal_ambiguous`. Browser DOM attachment and CLI configured-write fulfillment are the only sink evidence; history and commit replay never deliver or acknowledge. Phase 6 canonical delivery does not activate the AI Renderer, provider, server, or endpoint, and every delivery outcome leaves the committed reaction at `N+2`.
- Canonical NPC renderer version `1` remains a synchronous pure module and is now reached by enabled production delivery through the controller. It accepts only one strict committed-graph reference context plus one strict local rendering projection, applies the exact locale tables in plan order, preserves display-name code points, and returns one detached frozen fingerprinted payload. It still performs no sink write, receipt, acknowledgement, retry, provider call, history write, authoritative mutation, or `stateVersion` change.
- NPC sink begin/settlement is now closed as a docs-only C2 sub-contract. The exact frozen delivery request is a one-shot begin capability; the controller alone issues the branded settlement capability and attempt `AbortSignal`; monotonic time owns the exact 15,000 ms deadline and 1,000 ms cleanup grace; strict browser/CLI failure evidence cannot choose disposition; and one private gate linearizes success, failure, timeout, reset, capability consumption, handle cleanup, and observer order. No runtime method, test, root/attempt/receipt/token schema, route, provider, Renderer, legacy fallback, authoritative mutation, or `stateVersion` change was added.
- The NPC delivery controller retains its exact eleven-method API and session-local nonauthoritative state. Slice 6 constructs it behind the default-off production integration and supplies only the engine's narrow committed-graph/rendering-context read port. One-head discovery, renderer resolution, one-shot settlement, acknowledgement, retry tokens, consumer generation, and reset remain controller-owned and never mutate `WerewolfGame.state` or `stateVersion`.
- Browser and CLI now construct the existing NPC publication sink wrappers only when the production flag is enabled. Browser delivery uses injected text nodes and exact attachment evidence without HTML interpretation; CLI delivery awaits its writer and preserves the terminal-control policy. Both retain full private delivery identity, expose no receipt capability or controller token, and perform no automatic retry or acknowledgement outside the orchestrator.
- Phase 6 Runtime Contract Alignment preserves strict successful-attempt ownership, exact precondition `N` to result `N+1`, committed-graph completeness, and the four-claim bound. Slice 6 connects the already-implemented Provider, Candidate Validation, pure Preparation, Coordinator, atomic Commit, renderer, delivery controller, and sink wrappers only through the feature-gated Structured Route/integration boundary; their schemas and authority ownership are unchanged.
- Pure Preparation remains synchronous and side-effect-free. The enabled Structured Route now supplies its strict snapshot/allocation/order inputs and consumes its frozen prepared result before the engine-owned atomic Commit; Preparation itself still generates no IDs, advances no counters, reads or writes no authoritative state, and imports neither `WerewolfGame` nor delivery code.
- The Phase 6 NPC reaction retry-policy maximum and tombstone evidence contracts are implemented by the isolated coordinator foundation. `maxAttempts` is a safe integer in `1..8`, while `3` remains only the initial default. Each logical reaction captures an immutable engine-owned snapshot, and both committed and non-commit `ReactionTombstone` variants require its exact historical value. Terminalization validates the real logical IDs, attempt records, and ordered summaries before deleting source entries; afterward the tombstone alone validates its bound and terminal evidence. Cleanup retry, eviction, reset/destroy, privacy, the seven-field root, and schema version `1` need no external policy registry.
- The Phase 6 candidate-fingerprint ownership contract is implemented by the isolated coordinator foundation. Each strict `PendingNpcReactionAttempt` owns one required `candidateFingerprint: Sha256Fingerprint | null`; `null` is the sole unobserved representation, the first successful validation publishes the engine-computed fingerprint atomically with `candidate_received -> validated`, and the value is immutable. The closed eight-status matrix requires fingerprints for `validated`/`accepted`, forbids them for `attempting`/`candidate_received`/`failed`/`timed_out`, and preserves the source observation state for `rejected`/`aborted`. Cleanup copies root-contained attempt evidence exactly into tombstone observation variants, and tombstone-only/`already_cleaned` validation needs no external registry.
- The Phase 6 active identity-conflict terminalization contract is implemented by the isolated coordinator foundation. `attempting` and `candidate_received` become `aborted` with `null`; `validated` becomes `rejected` with its fingerprint; terminal `failed`, `timed_out`, `rejected`, and `aborted` attempts preserve their exact status and observation evidence while the active logical reaction becomes `rejected`. `accepted` is unreachable on this path because it exists only transiently inside committed cleanup; active/accepted is an invariant. The closed transition table, 7-by-8 applicability matrix, tombstone summaries, seven-field root, and schema version `1` remain aligned.
- The Coordinator Control-Root Foundation remains an exact seven-field schema-version-1 nonauthoritative module. The enabled Structured Route now owns its session-local instance and uses its planned/active attempts, reservations, tombstones, fingerprint assignment, terminalization, cleanup, and reset rules; `WerewolfGame.state` does not absorb coordinator metadata.
- The authoritative commit primitive remains pure over a detached transaction projection and is now invoked only inside the engine-owned atomic authority port reached by the enabled Structured Route. Replay, rejection, invariant, and fault paths still publish no partial graph; the final live root replacement remains solely owned by `WerewolfGame`.
- The candidate Provider boundary is now registered in `webServer.mjs` only while `NPC_STRUCTURED_REACTION_MODE` is enabled and is used directly through an equivalent local transport in CLI pseudo/OpenAI operation. It still performs exactly one upstream invocation per engine attempt, validates/detaches every binding, preserves reserved-kind ownership for Candidate Validation, uses conditional retryability, enforces raw HTTP/media/UTF-8/64 KiB rules, and never mutates authority or performs hidden fallback. The OpenAI Responses request uses one strict root object with a nested supported `anyOf` proposal union and no `oneOf`; 429 retry evidence is accepted only from an explicit decimal delta-seconds header within the existing two-second bound, while missing or malformed evidence remains nonretryable.
- Validation-only success is explicitly nonauthoritative: no descriptor/claim/event/publication/commit ID, delta, `N+1 -> N+2`, display, acknowledgement, or legacy fallback is created by candidate validation.
- Exact replay performs no redisplay or provider call, and all migration feature flags remain default-off.
- `WerewolfGame` owns session/turn/order/version metadata for both browser and CLI and applies each compatibility command as one isolated authoritative transaction.
- The optional `village9` Phase 6 slice is implemented with medium, knight, and madman fundamentals; the default and `sample` scenarios remain five-player games.
- 5-player werewolf prototype is implemented.
- Current roles are 1 werewolf, 1 seer, and 3 citizens.
- The game can run through player question, NPC response, vote, execution, night, seer action, werewolf attack, and win check.
- NPC response generation uses an injectable asynchronous provider interface.
- Added a secure server-side OpenAI response provider using the official Responses API raw HTTP shape.
- Support for `LLM_PROVIDER=openai` with strict environment variable configuration.
- Server-side API endpoints include:
  - `GET /api/runtime-config`
  - `POST /api/npc-response`
  - `POST /api/interpret-player-input` while the corresponding Interpreter flag is enabled
  - `POST /api/generate-npc-reaction-candidate` while `NPC_STRUCTURED_REACTION_MODE` is enabled; the endpoint is absent and returns `404` while the flag is disabled
- Implemented strict server-side request validation with a 64 KiB byte-limit and allowlisted fields.
- Redaction of private evidence (seer results) when public claim is not allowed.
- Browser-side `HttpResponseProvider` and `SessionManager` for robust stale response prevention and request cancellation.
- Configurable concurrency limit and RPM limit for OpenAI calls.
- Transient error fallback to `PseudoResponseProvider` for game continuity.
- Added a controlled one-call real OpenAI smoke-test workflow (`npm run smoke:openai`) for local verification.
- UI-independent asynchronous action API is available through `await dispatchPlayerAction(action)`.
- Public UI state can be read through `getPublicSnapshot()`.
- A first browser UI adapter is available through `npm.cmd run web`.
- **Developer Mode** is implemented in the browser UI, providing detailed diagnostics including raw Responses API status, error details, and fallback status.
- Player-facing logs and developer logs are separated.
- Core game, conversation contracts, Phase 2-5 migration boundaries, Phase 6 canonical foundation/projection, Structured Route, Delivery controller/orchestrator/sinks, production integration, browser-safe identity generation, response-provider invariants, diagnostics, configuration, request validation, and API endpoints have automated coverage. The current verified count is recorded below.

## Last Verified

- Date: 2026-07-24
- Commands:
  - `npm.cmd test`
  - `npm.cmd run sample`
  - `git diff --check`
  - documentation JSON/schema/fingerprint, UTF-8, conflict-marker, privacy/secret, and forbidden-Unicode validation
- Result: authorized baseline `a5295e2606b55917cae20d937024aebb0d64a4ae`でfull regression 763/763とsampleがPASSした。変更前のactual Browser entrypoint reproducerはlegacy endpoint 1／candidate 0にもかかわらず最終legacy NPC node 0を再現した。Browser-only correction後はBLR-001〜010 suite 12/12、focused Browser／legacy／rollback bundle 115/115、full regression 775/775、sampleがPASSする。Latest Draft PR HEAD CIはPR上で最新HEADに対して確認し、merge-commit workflow runは主張しない。Manual E4再実行、E5、API key操作、実OpenAI API call、billable smokeは0である。
- **Real OpenAI Smoke Test**:
  - Result: PASS
  - Date: 2026-07-01
  - Model: `gpt-5.4-mini`
  - Provider: `openai`
  - Outbound requests: Exactly 1 billable request
  - Status: Completed (HTTP 200)
  - Fallback used: False
  - Retries: Disabled
  - Usage: 571 input tokens, 27 output tokens (598 total)
  - Elapsed time: 2378 ms
  - Security: API key was not committed or stored. Key was removed from the local shell environment immediately after verification (Test-Path Env:OPENAI_API_KEY returned False).
  - Scope: Validates controlled local integration using the production server and provider paths. This does not make the project production-ready; authentication and distributed rate limiting remain unimplemented.

## Next Recommended Task

1. Browser reconciliation correctionのexact Draft PR HEADを`docs/browser-legacy-display-reconciliation-decision.md`とBLR-001〜010に対して独立レビューする。追加findingは同じbranchへの通常correction commitで修正し、Ready化とmerge判断は別操作とする。
2. Approvalとnormal merge後にnew baselineを固定し、replacement E4をfreshに開始する。Human operatorはvisible checkpointsだけ、Codexはtransport count／status／cleanup evidenceを担当する。E5 one-call real OpenAI candidate smokeとflag-on判断はE4 approval後の別工程である。

## Read This First Next Time

1. `README.md`
2. `DEVELOPMENT_STATUS.md`
3. `ROADMAP.md`
4. `DECISIONS.md`
5. `TODO.md`
6. `src/gameEngine.mjs`
7. `src/responseGenerator.mjs`
8. `src/responseProvider.mjs`
9. `tests/gameEngine.test.mjs`

## Current Git/GitHub State

- Local Git repository exists.
- GitHub public repository exists: `https://github.com/rggpix976/llm-werewolf-game`
- `origin` is configured as `https://github.com/rggpix976/llm-werewolf-game.git`.
- Local `master` tracks `origin/master`.
- Current authoritative repository/runtime baseline is the normal PR #66 two-parent merge commit `a5295e2606b55917cae20d937024aebb0d64a4ae`, with first parent `fa7757f72cf4b95b2f52c1f94c0fc6ee2f12b98b` and approved second parent `ed613c7aeb5ce420a73ce045547259129dea9049`. Branch `fix/phase6-browser-legacy-display-reconciliation` contains the isolated Browser reconciliation correction, BLR-001〜010 tests, and decision/status documentation; independent review and merge remain pending. E4 stopped on the confirmed Browser defect and is unfinished; deletion of its old goal-management record is not completion or resume.
- The authoritative Phase 6 docs define candidate validation, preparation, commit, coordinator, renderer, delivery, and sole-authority integration. Slices 1–6 production integration was merged through PR #58 by the normal two-parent merge commit `6d10fc9e0d06723bcfd8c24b0fb7b32522664572`, whose approved second parent was `544a1dd2fcc7421a2340ba56074251bbe9eaa80e`. This is the historical production-integration merge baseline, not the current repository baseline. Subsequent F-01 through F-04 hardening is merged on `master`. `NPC_STRUCTURED_REACTION_MODE` remains default-off: disabled sessions preserve the legacy NPC Provider/display path, while enabled sessions select the Structured Route, engine-owned atomic Commit, and canonical Delivery path without a legacy fallback for the same logical reaction. The original Structured Route Goal was superseded and its obsolete BLOCKED goal-management record was manually removed.
- Game state is intentionally kept in memory only; save/load is not planned.

## Working Rule

At the end of each development session:

- Run the relevant verification command.
- Update this file with the latest status.
- Update `CHANGELOG.md`.
- Commit the completed work.

## Knight claim history and fake knight CO (2026-11-14)

Implemented on `feat/knight-claim-history`. Genuine knight claims publish private guard records only at the controlled claim boundary. In `village9`, an eligible werewolf can claim knight on a no-victim morning or counter a rescue claim with engine-fabricated history; the real knight can counter the morning claim through the D-014 choice contract. Role-fake exclusivity, deterministic fabrication, contested suspicion, and safe-silence failures are enforced by the engine. Review follow-up coverage now exercises K-A ordering, caps and cross-role exclusivity, every new decision fallback, K-C suppression, multi-night fabrication, and five-player exclusion; decision goals remain wolf-aligned for both werewolves and the madman and are village-aligned only for the genuine knight. See D-020 and `tests/knightClaimHistory.test.mjs`.

## Fake seer claim shape choice when self-blacked (2026-11-15)

Implemented on `fix/fake-seer-self-result`. D-021: a fabricated seer claim never contains a result about its own claimant (a genuine seer cannot divine themselves; the defect surfaced in the 2026-11-15 real-AI playtest, where a counter-claiming werewolf white-wrapped himself). When the triggering claim's newest black is on the deciding madman or werewolf himself, the counter-claim and follow-up decisions offer accuse / deny claim shapes plus silence instead of the single default shape; the engine fabricates the chosen shape (accuse blacks the accuser; deny publishes white results only, away from the accuser) and keeps the D-014 safe-silence fallback. The pseudo provider deterministically prefers accuse. New `tests/fakeClaimShapeChoice.test.mjs` adds 10 cases; full regression 885/885 and `npm run sample` PASS. Awaiting merge and the user's real-AI playtest.

## Werewolf attack decision against a claimed knight (2026-11-15)

Implemented on `feat/werewolf-attack-knight-decision`. D-022: the old targeting rule never considered knight claims, so a claimed knight (who can never guard themselves) was untouchable at night. In `village9`, when a living knight claimant other than the acting werewolf exists, the acting werewolf now chooses before the attack — one `attack_knight_<playerId>` candidate per claimant, or `attack_as_usual` for the previous rule (claimed seer first, else lowest suspicion) — through the D-014 contract, with provider failures falling back to attacking as usual and the pseudo provider deterministically attacking the first claimant. The request carries public claims only; the night's guard target is never shared. New `tests/werewolfAttackKnightDecision.test.mjs` adds 10 cases; full regression 895/895 and `npm run sample` PASS. Awaiting merge and the user's real-AI playtest.

## Medium proactive claim in decisive situations (2026-11-15)

Implemented on `feat/medium-proactive-claim`. D-023: the medium previously had no proactive publication path, so a decisive result (in the 2026-11-15 playtest, a werewolf result on the previous day's executee) could stay private all game. At day start in `village9`, after the seer-claim decisions, the living medium is offered `claim_medium` / `stay_silent` only when an executed player had been blacked by a public seer claim registered no later than the execution day and the medium still holds that result unpublished; publication emits all unpublished medium results through the existing claim registration with the ask-path wording. Decision-request goals are now village-aligned for the medium (previously the shared non-knight fallback would have given a village role the wolf-aligned goals). New `tests/mediumProactiveClaim.test.mjs` adds 10 cases; full regression 905/905 and `npm run sample` PASS. Awaiting merge and the user's real-AI playtest.

## Claimed-player result disclosure and disproven-claim reversal (2026-11-15)

Implemented on `feat/claim-disclosure-and-disproof`. D-024: asking an already-claimed player directly for a result ("霊能結果を教えて", "GJ先教えて") previously never reached the claim builder because disclosure was gated on role keywords; result-seeking phrasing now runs the builder for claimed responders, and falls through to ordinary answers when nothing fresh remains. D-025: seer-claim registrations record their exact per-observer suspicion deltas in `state.claimEffects`; when a medium claim contradicts a public seer claim's result for the same target, the claim is proven fabricated and all of its recorded shifts are inverted once, with a `claim_disproven` developer event and a player-log notice. New `tests/claimDisclosureAndDisproof.test.mjs` adds 9 cases; full regression 914/914 and `npm run sample` PASS. Awaiting merge and the user's real-AI playtest.

## Vote intention named in target answers (2026-11-15)

Implemented on `feat/vote-intention-in-answers`. D-026: in the 2026-11-15 playtest, NPCs said the seer was suspicious yet voted for the seer-blacked player, because mentioned-target answers evaluated only the named player and never carried the responder's vote intention. The mentioned-target branch of the response builder now appends the existing top-suspect sentence whenever the discussed player is not the top suspect (ranked identically to vote selection), and the OpenAI provider instructions add a vote-intention rule requiring the composed utterance to make the vote target clear when it differs from the discussed player. New `tests/voteIntentionInAnswers.test.mjs` adds 5 cases; full regression 919/919 and `npm run sample` PASS. Awaiting merge and the user's real-AI playtest.

## Werewolf attack reason label fix (2026-11-15)

Implemented on `fix/attack-reason-label`. Log-only bug found while analysing the user's 2026-11-15 playtest: in `runWerewolfAttack`'s kill branch, the developer log's `reason` was computed after `killPlayer`, when the claimed seer was already dead, so a kill of the claimed seer was always recorded as `lowest_suspicion_target_to_keep_suspects_alive` instead of `attacked_public_seer_claim`. Target selection was never affected. The reason is now decided from the pre-kill state (with an explicit target check). New `tests/attackReasonLabel.test.mjs` adds 2 regression cases (the playtest pattern: GJ on night 1, claimed seer killed on night 2; plus the no-claim lowest-suspicion control). Full regression 921/921 and `npm run sample` PASS. Awaiting merge.

## Disproven-claim liar penalty (2026-11-15)

Implemented on `feat/disproven-claim-penalty`. D-027: in the user's 2026-11-15 playtest, the medium proved the werewolf's seer claim fabricated on Day 3, yet the proven liar was never executed — D-025's reversal had restored her to pre-claim standing, and quiet citizens out-scored her in two aggregate tiebreaks. The disproof now also adds a +4 suspicion penalty toward the claimant in every living observer's scores (once per disproven claim, recorded as `liarPenalty` on the `claim_disproven` event). New `tests/disprovenClaimPenalty.test.mjs` adds 4 cases; the four D-025 expectations that asserted a return to exact baseline now assert baseline + 4. Full regression 925/925 and `npm run sample` PASS. Awaiting merge and the user's real-AI playtest.
