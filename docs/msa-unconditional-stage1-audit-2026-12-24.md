# MSA deterministic first-stage recovery audit

Date: 2026-12-24

## Scope

This is the first pass over stage 1 of the MSA restoration pipeline: source-aware and deterministic recovery before statistical model selection or Rawi inference. The audit deliberately excludes statistical candidate ranking, Balanced filtering, Higher coverage, and model fine-tuning.

The current first-stage behavior is distributed across `word-reading.js`, `recovery.js`, `tashkeel/restore.js`, and `tashkeel/syntax-evidence.js`. It runs before or independently of neural/statistical restoration and therefore affects all MSA modes, including Unconditional only.

## Existing deterministic rule inventory

| Rule / module | Current evidence and action | Main safety gate |
| --- | --- | --- |
| `recoverMissingLongVowels` | Inherent vowels shared by all surviving analyses; fatha before eligible simple alif; hamza-seat implications | Source short vowels, lexical analysis agreement, alif/hamza/mater exclusions, silent letters, word-wide marker policy |
| `recoverBoundPrepositionVowels` | Kasra/fatha on attached ب، ك، ل | All analyses must agree on the same confirmed prefix segment, index and vowel; existing marks block |
| `recoverLexicalVowels` | Closed lexical readings for particles, pronouns, common words and numeral forms | Exact spelling, required disambiguating source marks, full mark compatibility, preservation of case endings |
| `recoverPreHamzaSukun` | Sukun before hamza where morphology and spelling establish the position | Candidate must be shared by all analyses; no written vowel/shadda or incompatible mater |
| `recoverArticleShadda` | Shadda on the article's solar onset | Morphology must resolve a distinct article lam; onset must be solar; existing shadda/sukun block |
| `recoverMissingDaggerAlif` | Semantic marks for eligible Allah ligature spellings | Unicode TN46 shape and allowed lam/alif modifiers |
| `recoverGovernedEnding` | Limited genitive/subjunctive endings after adjacent governors | Adjacent governor, no punctuation, inflectable morphology, no suffix and no written conflict |
| `syntax-evidence.js` | Case/mood endings, construct state, governed phrases, agreement, temporal and counted-noun constructions | Agreement across surviving syntax trees plus morphological/orthographic compatibility |

`prepareWordReading` runs the source recovery stages in a fixed order: long-vowel/inherent-vowel analysis, bound preposition, lexical reading, dagger alif, governed ending, selected tashkeel reading, final yud, article shadda and pre-hamza sukun. Certain syntax evidence is also available when source restoration is disabled. Do not conflate the four source-provenance categories with the independent certainty of these deterministic transformations.

## First Datalog prototype

A research-only Datalog rule base is in [`prototype/msa-unconditional.pl`](../prototype/msa-unconditional.pl). It currently expresses two existing first-stage rules:

1. Recover article shadda only when **every surviving morphology analysis** resolves the same distinct article split, the onset is a sun letter, and neither shadda nor sukun is written.
2. Recover a bound-preposition vowel only when **every surviving morphology analysis** agrees on the same prefix position and vowel, and the character has no written vowel, tanwin, shadda, dead mater or silent-letter marker.

The rules consume explicit facts for each word and each morphology analysis. For bound prepositions, stratified negation detects an analysis that lacks the candidate segment or disagrees on its vowel; this consensus is derived in Datalog. For article shadda, the current adapter passes the common article split already resolved by `analyzeArabicWord` and Datalog independently checks that all surviving analysis IDs support it. The deeper resolution of competing article candidates (including different stem positions) remains in the morphology layer for now.

A parity adapter now converts real `analyzeArabicWord` output and parsed-character attributes into facts, then compares Datalog actions with the existing JS implementation across 39 positive and negative word fixtures. It matches exactly: five article-shadda actions and eleven bound-preposition-vowel actions. This is targeted parity, not a corpus-level accuracy claim.

The prototype is not yet wired into the extension runtime. Existing JavaScript remains authoritative. A single Datalog engine should be populated with facts for an entire passage/batch rather than instantiated once per token; performance must be measured before runtime integration.

- [Datalog prototype](../prototype/msa-unconditional.pl)
- [Synthetic rule/consensus tests](../tests/test-msa-unconditional-datalog.cjs)
- [JS/Datalog parity test against real morphology output](../tests/test-msa-unconditional-parity.cjs)

The synthetic test verifies eight compiled clauses, two positive recovery actions, morphology disagreement/missing-analysis cases, and five independent character-state guards. The parity test checks 39 word forms against the current JavaScript implementation.

## Existing test baseline

The following tests passed on the current worktree:

- `node --experimental-vm-modules test/arabic-syntax.cjs`
- `node --experimental-vm-modules test/arabic-tashkeel.cjs`
- `node --experimental-vm-modules test/silent-alif-before-hamza.cjs` (src, Chrome and Firefox)
- `node --experimental-vm-modules test/arabic-unconditional-options-runtime.cjs`
- `node --experimental-vm-modules test/tashkeel-provenance.cjs`
- `node tests/test-msa-unconditional-datalog.cjs` (research repository)
- `node --experimental-vm-modules tests/test-msa-unconditional-parity.cjs` — exact action parity with current JS on 39 word fixtures (133 morphology analyses; five article-shadda and eleven bound-prefix actions).

`test/arabic-morphology.cjs` currently fails at `recoverFinalYud` with a private-field receiver error in `CharacterAttributes.copyRecoveredModifiers`. This needs isolation before treating it as either a production regression or a test-loader defect. It was not changed in this pass.

## Mark-level evaluation convention

For Arabic tashkeel benchmarks, the primary metric is the absolute number of erroneous inserted marks (FP), reported before percentages. Optional sukun is ignored for every system and mode except on waw/ya, where it can distinguish a consonant from a long-vowel carrier. Report FP as a percentage of inserted marks and missed gold marks (FN) separately. Use tanwin, fatha, kasra, damma, shadda, sukun and dagger alif as the shared mark inventory. CER/WER are downstream transliteration metrics and must not replace mark-level FP/FN.

## What is not yet established

- No new deterministic rule has been enabled in production.
- No MSA corpus-level before/after accuracy claim is made for the prototype. The synthetic Datalog tests establish rule semantics only.
- The current research SHAMS/Levanti corpus is Palestinian, not a suitable gold MSA benchmark for deciding MSA first-stage rules.
- The `msa-source-rows.json` lexical/context rows used in prior cross-domain comparisons contain bare spellings and are not, by themselves, a gold MSA tashkeel corpus.
- The current first-stage functions have substantial targeted unit coverage, but no unified per-rule attribution report showing which recovery action helps or harms against an independent MSA gold corpus.

## Next steps for stage 1

1. Build the real morphology/character fact adapter and assert parity with JS for the existing regression cases.
2. Extend the Datalog prototype to lexical-vowel compatibility and unanimous inherent-vowel recovery. Keep spelling-specific lexical inventories as facts, not as hidden JS branches.
3. Audit long-alif and hamza-seat rules against an independent, genuinely MSA vocalized corpus. Separate source-written marks, fixed-rule marks, and uncertain morphology.
4. Add per-rule diagnostics: candidate count, accepted count, source-mark conflicts, agreement across analyses, and corpus precision/recall for each recovered mark type.
5. Only promote a rule into the production first stage when it has a clear orthographic/morphological condition, regression tests, and measurable benefit on development data without control-set tuning.

The objective is not to maximize the number of inserted marks. It is to recover every mark justified by source spelling, morphology and syntax while preserving uncertainty wherever the analyses do not agree.
