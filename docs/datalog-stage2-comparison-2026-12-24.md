# Palestinian Datalog stage 2: deterministic-rule audit and evaluation

Date: 2026-12-24

## Scope and evaluation protocol

This report records the deterministic Datalog corrections made after the initial JS-to-Datalog comparison.

- SHAMS split: 153 Dev segments and 77 Holdout segments.
- The split groups by source and original file. Speaker IDs are unavailable, so speaker independence is **not established**.
- Dev was used for rule diagnosis. Holdout was run once after the changes and was not used to select or tune rules.
- Primary output: Smart Latin with comments suppressed.
- The normalizer now preserves unresolved `ẗ`; it does not silently equate unknown tāʾ marbūṭa with a silent /t/. A known silent /t/ is omitted by the renderer, while a known pronounced /t/ is written as `t`.
- CER and WER are calculated on normalized Smart Latin. VER is edit distance over the vowel sequence. Optional Arabic sukun does not enter Smart Latin scoring. The neutralized metrics are supplementary and do not replace the phonemic metrics.
- Levanti results below are Levanti-predicted Arabic followed by MSA transliteration. This is an external reference baseline, not a direct evaluation of a complete Levanti-to-Palestinian transliteration pipeline.

## Results

All error rates are percentages. These are downstream Smart Latin metrics, not Arabic mark-level tashkeel scores. For Arabic diacritization tables, the primary metric is the absolute count of erroneous inserted marks (FP), excluding optional sukun except on waw/ya; missed marks (FN) are separate. See the [direct SHAMS Arabic diacritization comparison](../../levanti/shams-urban-raw-system-comparison.md).

### Dev (153 segments; rule discovery)

| Input | System | CER | WER | VER | Neutral CER | Neutral WER |
|---|---|---:|---:|---:|---:|---:|
| SHAMS vocalized Arabic | Legacy JS | 14.78 | 58.39 | 20.07 | 13.21 | 54.29 |
| SHAMS vocalized Arabic | Datalog deterministic | 14.51 | 58.24 | 19.71 | 12.93 | 53.85 |
| Unvocalized + MSA restoration | Legacy JS | 34.84 | 89.12 | 64.65 | 32.85 | 87.46 |
| Unvocalized + MSA restoration | Datalog deterministic | 35.04 | 89.37 | 64.61 | 33.04 | 87.71 |

On the vocalized input Datalog is marginally better than legacy JS. On unvocalized input it is marginally worse on CER/WER, while VER is effectively unchanged.

### Holdout (77 segments; one-time final check)

| Input | System | CER | WER | VER | Neutral CER | Neutral WER |
|---|---|---:|---:|---:|---:|---:|
| SHAMS vocalized Arabic | Legacy JS | 15.44 | 62.69 | 19.77 | 13.31 | 56.95 |
| SHAMS vocalized Arabic | Datalog deterministic | 15.56 | 62.95 | 19.92 | 13.41 | 57.20 |
| Unvocalized + MSA restoration | Legacy JS | 35.68 | 91.60 | 61.48 | 33.06 | 88.85 |
| Unvocalized + MSA restoration | Datalog deterministic | 35.95 | 91.68 | 61.63 | 33.32 | 88.94 |

Datalog is slightly worse than legacy JS on this Holdout for both input types. The differences are small, but the Dev improvement does **not** generalize as a demonstrated quality gain. The current conclusion is that Datalog provides a more declarative and maintainable rule representation, but this pass does not establish superior transliteration accuracy.

### Levanti reference baseline on Holdout

| System | CER | WER | VER |
|---|---:|---:|---:|
| Levanti FP32 → MSA transliteration | 24.41 | 80.62 | 36.78 |
| Levanti INT8 → MSA transliteration | 24.54 | 80.79 | 36.97 |

These numbers should not be read as a direct model-versus-Datalog contest: the Levanti predictions are passed through MSA transliteration, not through a matched dialect-specific output pipeline.

### Runtime

| Split / input | Legacy JS | Datalog deterministic |
|---|---:|---:|
| Dev, vocalized | 1.72 s | 26.63 s |
| Dev, unvocalized + MSA restoration | 2.50 s | 28.95 s |
| Holdout, vocalized | 1.35 s | 19.43 s |
| Holdout, unvocalized + MSA restoration | 1.83 s | 19.51 s |

The current Datalog execution is roughly 11–16 times slower in this offline harness. This is a trade-off to measure, not a reason by itself to abandon the declarative rules.

## Corrections made

1. **Tāʾ marbūṭa has a profile-level system and explicit token state.** Urban Palestinian uses `alternating` and records `unknown`, `silent`, or `pronounced`. The `invariant-h` system records `never` for profiles with a vowel ending in every context. Hebrew uses `ה` without mappiq as the vowel-ending notation for `never`. In the comment-suppressed Smart Latin used for scoring, an unresolved ending keeps `ẗ`, a spoken /t/ is written `t`, and a silent or vowel-only ending retains only the vowel. [Current rendering rules](datalog-rule-audit.md#current-ta-marbuta-rendering)
2. **The state inference is conservative.** Explicit syntax or unanimous morphology can establish absolute/construct state. Missing or conflicting evidence remains unknown. Adjacency alone is not treated as proof of idafa.
3. **Imala is independent of tāʾ marbūṭa realization.** R09/R10 no longer require absolute state. They operate on regular feminine endings and the trigger/blocker environment, with the existing source/unconditional vowel-provenance guard.
4. **Unanalysed feminine endings can still receive R09/R10.** The fallback is limited to regular feminine ending structure and reliable vowel evidence; it does not authorize model-only statistical guesses.
5. **ث is no longer globally changed to ت.** The broad reflex was removed. A lexical exception for كثير → /ktīr/ is retained because it is attested in SHAMS. Other words such as ثاني preserve /ṯ/ unless separately evidenced.
6. **Consonant-exception output mapping was corrected.** Datalog's output consonant, rather than the source consonant, is now used for the target spelling; the target map includes ت. This allows reviewed exceptions such as ذ → ز and ث → ت to reach the renderer.
7. **The masculine 3ms suffix rule remains narrow.** R17 applies only to a confirmed ـه suffix after a consonantal stem, producing short /o/ and silent source ه. R18 blocks it after a long-vowel carrier. Do not apply a blanket final-ه deletion or /u/→/o/ rule. Forms after long vowels, including فيه, need separate evidence and remain outside R17.

## Interpretation and remaining limitations

- The vocalized Dev result is slightly better, but the Holdout result is slightly worse. Do not claim a quality improvement from this pass.
- Unvocalized performance remains a little worse because deterministic rules rely on original or unconditional MSA vowel evidence and do not treat model-only statistical marks as certain. Using their confidence is part of the next weighted-Datalog stage, not a reason to weaken the deterministic guard.
- Some SHAMS tokens still have unresolved tāʾ marbūṭa state. The renderer preserves that uncertainty instead of guessing. The syntax analysis should be improved only with separately validated evidence.
- SHAMS transcript spelling is not identical to phonetic ground truth in every case. Audio/annotator review is still needed for ambiguous realizations.
- The profile-level `invariant-h` tāʾ marbūṭa branch is unit-tested synthetically but is not used by the Urban Palestinian benchmark; Urban Palestinian remains `alternating`.
- Because speaker IDs are unavailable, this split is not a speaker-independent evaluation. A speaker-labelled independent corpus is needed before making strong generalization claims.

## Reproduction

- Dev: `node --experimental-vm-modules scripts/benchmark-palestinian-datalog-dev.cjs`
- Holdout: `node --experimental-vm-modules scripts/benchmark-palestinian-datalog-holdout.cjs`
- Normalization and metric definitions: `scripts/benchmark-romanization-normalized.cjs`
- Dev output: `results/shams-urban-datalog-dev-diagnostic.json`
- Holdout output: `results/shams-urban-datalog-holdout-results.json`
- The scripts expect the locally licensed SHAMS evaluation files and Levanti predictions in the sibling `research/levanti/` directory. These source datasets are not copied into this repository.

No commit or push was made.
