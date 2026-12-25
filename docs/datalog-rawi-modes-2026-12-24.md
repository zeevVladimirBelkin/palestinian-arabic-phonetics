# Datalog stage 2: comparison with actual Rawi MSA modes

Date: 2026-12-24. Follow-up to [the stage 2 diagnostic](datalog-stage2-comparison-2026-12-24.md).

## Protocol

- SHAMS Palestinian/Urban, 153 Dev segments (2,050 reference words) and 77 retrospective Holdout segments (1,166 reference words). The two existing partitions are grouped by source/file where possible; speaker independence is not established. Holdout was not used to change any phonetic rule or threshold in this experiment, but had been examined in earlier work.
- The unvocalized `transcription` tier is fed to the actual MSA first stage, then Rawi Ensemble INT8 (TigreGotico, revision `de3fca3a2f24cf7315a955ba09f73def025209d8`). Use the extension's source segmentation, passage grouping, character normalization, 1024-character batching and `gated_cls` decoding. The same proposals are filtered with `filterRawiReadings(..., true)` for Balanced and `false` for Higher coverage. The resulting readings and per-mark provenance are passed directly to both dialect converters, not reinserted as original source text. Assertions check all passage, word and character dimensions and that both modes actually accept Rawi-dependent marks. No silent statistical fallback is allowed.
- ONNX Runtime 1.32.0 CPU (one thread) rather than browser WASM; inference is cached only within each run, shared by both modes. Model and vocabulary hashes are checked against the bundled NOTICE. This is not an end-to-end browser latency benchmark.
- Load the actual local UniMorph inflection table in both renderers; optional prosody and dictionary-agreement filters are disabled. Re-run Statistical only, gold-pointed input and cached Levanti with this same harness; small differences from the preceding diagnostic reflect the changed dictionary setup and provenance plumbing.
- Gold condition uses the human **dialect-vocalized** Arabic tier with MSA restoration disabled. It is a diagnostic of conversion performance when good dialect pointing is supplied, not an oracle MSA-vocalization benchmark or the expected performance on unvocalized MSA.
- Legacy JS denotes the resolver from `experimental/palestinian-phonetics` (commit `ff8635db976f5dda0e8a3d00003c79cc06127d24`) with the current shared renderer and MSA stack; Datalog denotes the working tree based on `0b957c4d110ff9307200635001b90a53c1190c3e`. MSA-only control disables the Palestinian converter, keeping the same MSA readings. Levanti uses the existing cached FP32 and INT8 predictions with the same MSA Smart Latin renderer and restoration disabled.
- Score **Smart Latin without comments** versus SHAMS human transliteration using the previous normalizer. Arabic sukun is not itself scored as a character (phonemic distinctions such as diphthongs are retained); unresolved `ẗ` remains distinct from /t/ and zero. CER excludes spaces, WER uses normalized whitespace and VER is edit distance on the vowel sequence (not position-aligned vowel accuracy). Lower is better. No corpus text, per-segment predictions, or adaptations are redistributed.

## Results

All values are error rates (%) as CER / WER / VER. This table measures downstream Smart Latin, not Arabic mark-set accuracy; do not interpret CER/WER/VER as counts of wrong tashkeel. The primary Arabic mark-level metric is the absolute FP count, with optional sukun excluded and FN shown separately; see the [direct SHAMS diacritization comparison](../../levanti/shams-urban-raw-system-comparison.md).

| Input / MSA mode | System | Dev | Retrospective Holdout |
| --- | --- | ---: | ---: |
| Nonvocalized / Statistical only | MSA-only | 35.47 / 90.93 / 65.62 | 36.45 / 93.22 / 61.83 |
| | Legacy JS | 34.83 / 89.12 / 64.65 | 35.66 / 91.60 / 61.51 |
| | Datalog | 35.03 / 89.37 / 64.61 | 35.92 / 91.68 / 61.67 |
| Nonvocalized / Balanced | MSA-only | 34.46 / 88.00 / 58.14 | 35.89 / 91.25 / 56.00 |
| | Legacy JS | 33.10 / 84.10 / 56.55 | 34.59 / 88.59 / 55.81 |
| | Datalog | 33.44 / 84.34 / 56.53 | 35.02 / 88.77 / 55.92 |
| Nonvocalized / Higher coverage | MSA-only | 40.84 / 91.80 / 60.81 | 41.37 / 95.45 / 57.48 |
| | Legacy JS | 34.04 / 81.90 / 51.90 | 34.50 / 86.88 / 50.25 |
| | Datalog | 34.67 / 82.24 / 53.40 | 35.08 / 87.14 / 51.38 |
| Gold dialect pointing | MSA-only | 19.70 / 70.63 / 30.67 | 20.42 / 74.53 / 29.44 |
| | Legacy JS | 14.77 / 58.39 / 20.04 | 15.44 / 62.69 / 19.77 |
| | Datalog | 14.47 / 58.20 / 19.69 | 15.56 / 62.95 / 19.92 |
| Nonvocalized / independent Levanti | FP32 | 23.79 / 76.49 / 38.23 | 24.46 / 80.45 / 36.93 |
| | INT8 | 23.73 / 76.34 / 38.43 | 24.58 / 80.62 / 37.13 |

## Provenance of input marks actually received by Datalog

Group original and unconditional as the most reliable source/fixed-stage category, keeping the original distinction internally. Count every Arabic haraka or shadda except optional sukun outside waw/yāʾ. These counts are not percentages of all required marks, nor independent accuracy estimates; they include tanwin, shadda and meaningful sukun.

| Mode | Token source | Dev | Holdout |
| --- | --- | ---: | ---: |
| Gold | original | 4,806 | 2,777 |
| Gold | unconditional | 59 | 42 |
| Statistical only | unconditional | 699 | 471 |
| Statistical only | statistical | 1,277 | 741 |
| Balanced | unconditional | 753 | 516 |
| Balanced | rawi_confirmed | 1,767 | 1,014 |
| Higher coverage | unconditional | 753 | 516 |
| Higher coverage | rawi_unfiltered | 5,595 | 3,167 |

Previously, the Rawi filter mislabeled accepted model-dependent marks as statistical and some grammar-confirmed additions as unconditional. The corrected direct provenance distinguishes the four categories: original/unconditional, statistically or morphosyntactically confirmed Rawi, unfiltered compatible Rawi, and statistical alone. Confirmed and unfiltered Rawi retain null confidence because gated class IDs do not provide a calibrated probability. The Datalog predicates recognize the new categories as computed, not unconditionally reliable, without changing the deterministic phonetic rule selection. The dependency of post-inference deterministic recoveries on inferred morphology is a separate future provenance issue.

Neural inference itself took 847 ms on Dev and 506 ms on Holdout (session initialization about 23 ms each), shared between Balanced and Higher coverage. JSON reports also retain filtering and rendering times; cached Levanti rendering time excludes its neural inference.

## Interpretation and next research priority

1. With gold dialect pointing, both converters outperform Levanti by about 9 percentage points in CER on both splits. On the raw input there is a roughly 19-point CER gap between Datalog Balanced/Higher coverage and the gold-pointed condition, versus a JS–Datalog difference of no more than 0.63 points for the same input and mode. This identifies the input pointing/reading quality as the largest observed opportunity, not a reason to discard Datalog.
2. Actual Rawi improves over Statistical only in Balanced on the CER/WER/VER metrics. Higher coverage accepts about 3.1 times as many model-dependent marks as Balanced. It improves WER and VER relative to Balanced, but CER is slightly worse for Datalog. Thus increasing the number of marks is not equivalent to improving the reading. Both raw-input modes remain worse than dedicated Levanti.
3. The raw-to-gold gap combines missing/incorrect source marks, MSA-versus-dialect domain mismatch, and interactions with deterministic rules; it cannot be attributed exclusively to MSA diacritization errors on genuine MSA. The MSA-only control also shows that dialect conversion helps, particularly in Higher coverage.
4. Prioritize improving the shared MSA tashkeel system across modes. Measure original/fixed, statistical, confirmed Rawi and unfiltered Rawi separately on genuinely MSA reference corpora (precision/recall, omission and substitution, coverage, DER/WER ignoring optional sukun) and on SHAMS Dev for downstream phonetic consequences. Inspect errors by grammatical role, missing lexical readings, vowels, vowel length and inflectional endings. Improve shared recovery and morphology first; then statistical coverage and the hybrid confirmation filter. Preserve MSA input spelling and recognize that some dialect-specific phenomena require the dialect layer. Use an untouched new control set before selecting weights or making claims of generalization.

## Reproduction

From the research repository:

```powershell
node --experimental-vm-modules scripts/benchmark-palestinian-rawi-modes.cjs dev
node --experimental-vm-modules scripts/benchmark-palestinian-rawi-modes.cjs holdout
```

Requires the sibling WebExtension source and its local Rawi/UniMorph assets, the SHAMS/Levanti local evaluation files under `research/levanti`, and Python with NumPy and ONNX Runtime in the research `.venv` (or set `BENCHMARK_PYTHON`). The harness uses the previous scoring and normalization functions, including supplementary neutral metrics, and writes aggregate JSON only. Source, corpus, split and model SHA-256 values are recorded there.

- [Benchmark script](../scripts/benchmark-palestinian-rawi-modes.cjs)
- [Dev results](../results/shams-urban-rawi-dev.json)
- [Retrospective Holdout results](../results/shams-urban-rawi-holdout.json)
- [Data sources and experiment index](data-sources.md)
