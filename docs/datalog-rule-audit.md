# Palestinian Datalog rule audit: Astra R01–R26

Date: 2026-12-24. This is a source-to-implementation audit, not a claim that every rule has passed corpus-level evaluation.

## Status vocabulary

- **Implemented**: the rule's essential transformation exists in the current Datalog/runtime path.
- **Implemented with guardrails**: transformation exists, but it is narrower than the original sketch or depends on validated input evidence.
- **Research only**: hypothesis is intentionally not active in runtime.
- **Needs corpus validation**: code exists, but its coverage/error contribution still needs a controlled SHAMS-dev and Maknuune evaluation.

## Rule-by-rule mapping

| Rule | Intended phenomenon | Current implementation | Status / remaining work |
|---|---|---|---|
| R01 | Remove productive MSA case endings | `remove_ending_action/2`, nominal/perfect analysis and eligible-case guards | Implemented with guardrails; verify morphology ambiguity and false-positive rate on Dev. |
| R02 | Remove productive tanwin, preserve lexicalized forms | `productive-tanwin` action; lexicalized list طبعًا، شكرًا، فعلًا، تقريبًا | Implemented; list may need expansion only with corpus evidence. |
| R03 | Silence accusative tanwin alif, not arbitrary alif | `accusative-tanwin-alif` consume action gated by tanwin and nominal case | Implemented with guardrails. |
| R04 | Article initial /e/ in selected el-profile | `definite-article` vowel action | Implemented; profile-specific convention, not universal Palestinian. |
| R05 | Solar assimilation and gemination | `article_assimilation/1`, sun-letter inventory, renderer-owned gemination | Implemented; ensure no duplicate gemination. |
| R06 | Elide article vowel after pronounced proclitic | `prefixed-article-elision` consume action | Implemented with explicit proclitic and mater guards. |
| R07 | Silent final ة in absolute state | `silent_ta_marbuta/1` with regular feminine ending and absolute state | Implemented. |
| R08 | Pronounce ة as /t/ in construct state | construct-state handling in runtime projection | Implemented; do not infer idafa from adjacency alone. |
| R09 | Feminine ending /e/ after trigger consonants | `candidate_vowel/3` R09, absolute state, regular feminine morphology, trigger inventory | Implemented with guardrails; needs broader corpus validation. |
| R10 | Preserve /a/ after blockers | `candidate_vowel/3` R10 and blocker inventory | Implemented with guardrails; blocker classes are not exceptionless. |
| R11 | /-āra/ ending → /-āra/ rather than general imala | `special_feminine_ara` and R11 candidate | Implemented with additional `regular_feminine_ending` and `confirmed_mater` guards added in this pass. |
| R12 | /-ūra/ ending | `special_feminine_ura` and R12 candidate | Implemented with additional `regular_feminine_ending` and `confirmed_mater` guards added in this pass. |
| R13 | Lexical feminine-vowel exceptions | `feminine_lexical_vowel/2` and R13 candidate | Implemented; current lexical facts are sparse and should be expanded only from reviewed evidence. |
| R14 | /ay/ → /ē/ | Confirmed /ay/ and lexical diphthong facts; action requires reliable fatha and reliable sukun | Implemented with conservative lexical/provenance guards. |
| R15 | /aw/ → /ō/ | Confirmed /aw/ and lexical diphthong facts; action requires reliable fatha and reliable sukun | Implemented with conservative lexical/provenance guards. |
| R16 | Recover glide from confirmed lemma | `lexical_diphthong/2`, `confirmed_stem/1`, compatible bare carrier | Implemented with guardrails; MSA morphology is evidence, not gold. |
| R17 | 3ms possessive ه after consonantal stem → /o/ and silent h | Masculine possessive recognition and suffix/vowel actions | Implemented with guardrails; distinguish confirmed suffix from lexicalized final ه. |
| R18 | Block R17 after long vowel | `not long_vowel_carrier(Prev)` in suffix actions | Implemented. |
| R19 | Shorten 3fs suffix /hā/ → /ha/ in selected class | No active Datalog action | Research only; requires dialect/region-stratified evidence. |
| R20 | ق → /ʔ/ in inherited urban lexemes, retain exceptions | `consonant_reflex/3`, `inherited_stem/1`, exceptions | Implemented with lexical gate; do not generalize to names, learned/religious vocabulary or all qaf tokens. |
| R21 | ث → /t/ in inherited urban lexemes | `consonant_reflex/3` and inherited-stem gate | Implemented with lexical gate and exceptions. |
| R22 | ذ → /d/ in inherited urban lexemes | Same consonant-reflex mechanism | Implemented with lexical gate and exceptions. |
| R23 | ظ → /ḍ/ in inherited urban lexemes | Same consonant-reflex mechanism | Implemented with lexical gate and exceptions. |
| R24 | Delete initial short vowel in reducible patterns | No active deletion action | Research only. Requires validated stress, morphology, and attested onset evidence. |
| R25 | Block R24 where resulting onset is impermissible | No active blocking relation | Research only. Absence from Maknuune is not proof of phonotactic impossibility. |
| R26 | Syncope of unstressed high vowel in open syllable | No active deletion action | Research only. Requires dialect-specific stress/syllabification validation. |

## Findings and safeguards

1. R09–R13 are not five interchangeable spellings of one rule. R11/R12 are special long-vowel sequences; R13 is lexical override; R09/R10 are the broader conditional environment.
2. Maknuune reports 1,449 forms with /e/, 36 with /a/, and 7 with both in the selected trigger group. These are lexicon-level counts, not population estimates. The SHAMS matched sample reports 86 /e/, 9 /a/, and 1 /i/. Keep the small but real counterexamples and regional ambiguity visible.
3. The ـارة sequence has 55/55 /a/ in the reviewed strict Maknuune sample. ـورة has 39/40 /a/. ـيرة is mixed (16 /a/, 10 /e/) and must not be generalized from either special ending.
4. Do not introduce global /i/→/e/ or /u/→/o/ rules. The prior 627 high-frequency local contexts worsened SHAMS CER/WER from 14.68/61.49 to 15.33/63.55.
5. R24–R26 remain hypotheses. In particular, stress and syllabification must correspond to the Palestinian candidate, not merely MSA stress; use positively attested onset clusters rather than treating an unseen cluster as forbidden.
6. The existing SHAMS 153/77 split is by source/original-file grouping; speaker independence is unverified. Use Dev for discovery only and preserve Holdout from rule selection. Seek a speaker-labelled independent evaluation set.
7. Keep the original Arabic text and MSA tashkīl immutable. Rule actions affect only the derived phonetic/transliteration projection.

## Changes in this audit pass

- Tightened R11 and R12 so their long-vowel carrier must be confirmed by MSA vowel evidence, and the final tāʾ marbūṭa must be a regular feminine ending.
- Removed a temporary `TANWIN TRACE` console dump from the source Datalog adapter.
- Added regression coverage for the existing R11/R12 positive examples. The first attempted negative test on unvocalized spellings was discarded because the MSA unconditional stage can legitimately supply the missing vowel; spelling-only tests would have misrepresented the actual pipeline.

## Verification

- `node tools/build-palestinian-datalog.mjs` — compiled 493 clauses.
- `node --experimental-vm-modules test/urban-palestinian-reading.cjs` — passed for src, Chrome and Firefox.
- `node --experimental-vm-modules test/arabic-syntax.cjs` — passed.
- `node --experimental-vm-modules test/tashkeel-provenance.cjs` — passed.
- `git diff --check` still reports pre-existing trailing blank lines at EOF in unrelated tracked files (third-party notices, syntax-evidence copies, and the existing test file). No unrelated whitespace cleanup was performed.
