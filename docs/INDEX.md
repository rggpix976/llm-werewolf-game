# Slice / Feature Index

A compact index of what exists, what state it is in, and where the detail
lives. One line per slice or feature. Detail belongs in
`DEVELOPMENT_STATUS.md` (current state) and `DECISIONS.md` (decisions and
reasons); this file only points.

States: `planned` / `in progress` / `in review` / `merged` / `on hold`

| Slice / feature | State | Last update | Detail |
| --- | --- | --- | --- |
| 9-player village (medium, knight, madman) | merged | 2026-11-09 | PR #75; DEVELOPMENT_STATUS.md |
| Madman counter-CO against a seer claim | merged | 2026-11-09 | PR #77; DEVELOPMENT_STATUS.md |
| Rescue claim before execution, with re-vote | merged | 2026-11-11 | PR #79; DEVELOPMENT_STATUS.md |
| Player vote (one equal vote, simultaneous) | merged | 2026-11-13 | PR #84; DECISIONS.md D-018 |
| Evidence-text fix for mid-game "no response" failures | merged | 2026-11-13 | PR #85; DEVELOPMENT_STATUS.md |
| Werewolf fake CO | merged | 2026-11-14 | PR #88; DECISIONS.md D-019 |
| Knight guard-history and fake knight CO | merged | 2026-11-15 | PR #90; DECISIONS.md D-020 |
| Recording protocol (this index + AGENTS.md rules) | merged | 2026-11-14 | PR #86; AGENTS.md "Project Memory and Recording" |
| Fake seer claim shape choice when self-blacked | merged | 2026-11-15 | PR #91; DECISIONS.md D-021 |
| Werewolf attack decision against a claimed knight | merged | 2026-11-15 | PR #92; DECISIONS.md D-022 |
| Medium proactive claim in decisive situations | merged | 2026-11-15 | PR #93; DECISIONS.md D-023 |
| Claimed-player result disclosure and disproven-claim reversal | merged | 2026-11-15 | PR #94; DECISIONS.md D-024, D-025 |
| Vote intention named in target answers | merged | 2026-11-15 | PR #95; DECISIONS.md D-026 |
| Disproven-claim liar penalty | merged | 2026-11-15 | PR #97; DECISIONS.md D-027 |
| Fake medium claims and claim contradictions | merged | 2026-11-16 | PR #99; DECISIONS.md D-028 |
| Ask-path claim maintenance | merged | 2026-11-16 | PR #100; DECISIONS.md D-029; DEVELOPMENT_STATUS.md |
| Personality strategy lean | merged | 2026-11-17 | PR #101 (Phase A), PR #102 (Phase B); DECISIONS.md D-030; DEVELOPMENT_STATUS.md |
| Fabricated claim night cap | merged | 2026-11-22 | PR #103; DECISIONS.md D-031; DEVELOPMENT_STATUS.md |
| Persuasion: player assertions and NPC declarations | merged | 2026-11-22 | PR #104; DECISIONS.md D-032; DEVELOPMENT_STATUS.md |
| Board assessment for contested claim groups | merged | 2026-11-24 | PR #105; DECISIONS.md D-033; DEVELOPMENT_STATUS.md |
| Yakuza cast selection and voice/address materials (Slice 1) | merged | 2026-11-25 | PR #106; DECISIONS.md D-034; DEVELOPMENT_STATUS.md |
| Claim announcements in per-character set phrases | merged | 2026-11-25 | DECISIONS.md D-035; DEVELOPMENT_STATUS.md |
| Ask-path claim announcements delivered verbatim (D-036) | merged | 2026-11-25 | DECISIONS.md D-036; DEVELOPMENT_STATUS.md |
| Per-observer seer-result trust (claim trust) | merged | 2026-11-25 | DECISIONS.md D-037; DEVELOPMENT_STATUS.md |
| Rival-claimant results carry no weight; earlier results cancelled on rivalry | merged | 2026-11-28 | DECISIONS.md D-038; DEVELOPMENT_STATUS.md |
| Address forms enforced by deterministic rewrite of provider speech (D-039) | merged | 2026-12-15 | DECISIONS.md D-039; DEVELOPMENT_STATUS.md |
| Later claims doubted more: arriving claim charged per public rival (D-040) | merged | 2026-12-16 | PR #117; DECISIONS.md D-040; DEVELOPMENT_STATUS.md |
| Claim-order points once; dead-target seer results published (D-041) | merged | 2026-12-18 | PR #118; DECISIONS.md D-041; DEVELOPMENT_STATUS.md |
| Japanese bulletin board and character roster (D-042) | merged | 2026-12-18 | PR #119; DECISIONS.md D-042; DEVELOPMENT_STATUS.md |
| Seer results outrank the score table in suspect selection (D-043) | merged | 2026-12-18 | PR #120; DECISIONS.md D-043; DEVELOPMENT_STATUS.md |
| Vote results and controls side by side (D-042 tuning) | merged | 2026-12-26 | PR #121; DEVELOPMENT_STATUS.md |
| Controls left, vote results right (D-042 tuning) | merged | 2026-12-26 | PR #122; DEVELOPMENT_STATUS.md |
| 9-player village is the default scenario | merged | 2026-12-26 | PR #123; DEVELOPMENT_STATUS.md |
| Final words on execution and night death (D-044) | merged | 2026-12-26 | PR #124; DEVELOPMENT_STATUS.md |
| Catchphrase and ending strengthening (D-045) | merged | 2026-12-26 | PR #125; DEVELOPMENT_STATUS.md |
| Relationship reactions (D-046) | merged | 2026-12-26 | PR #126; DEVELOPMENT_STATUS.md |
| Speech polish fixes (possessive, gray mention, self-reference) | merged | 2026-12-26 | PR #127; DEVELOPMENT_STATUS.md |
| Question-pressure direction fix | merged | 2026-12-26 | PR #128; DEVELOPMENT_STATUS.md |
| Fake seer follow-up publication (D-047) | merged | 2026-12-26 | PR #129; DEVELOPMENT_STATUS.md |
| Genuine seer morning silence (D-048) | merged | 2026-12-26 | PR #130; DEVELOPMENT_STATUS.md |
| Broadcast speaking order (D-049) | merged | 2026-12-26 | PR #131; DEVELOPMENT_STATUS.md |
| Chained reaction after individual questions (D-050) | merged | 2026-12-26 | PR #132; DEVELOPMENT_STATUS.md |
| Reaction chain up to four speakers (D-051) | merged | 2026-12-27 | PR #133; DEVELOPMENT_STATUS.md |
| Endgame vote survival (D-052) | merged | 2026-12-27 | PR #134; DEVELOPMENT_STATUS.md |
| Random village members (D-053) | merged | 2026-12-31 | PR #138; DEVELOPMENT_STATUS.md |
| AI-chosen portrait expression (D-054) | merged | 2026-12-31 | PR #144; DEVELOPMENT_STATUS.md |
| Clarify ambiguous proposals once (D-055) | merged | 2027-01-01 | PR #145; DEVELOPMENT_STATUS.md |
| Fake dead-target results, suspected reactions, visible silence (D-056) | merged | 2027-01-01 | PR #146; DEVELOPMENT_STATUS.md |
| Gemini provider for development (D-057) | in review | 2027-01-01 | DEVELOPMENT_STATUS.md |

Maintenance: update a row in the same pull request that starts, changes, or
merges the slice (see AGENTS.md, "Project Memory and Recording").
