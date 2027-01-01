# Linguistic Data Sources, Experiments, and Provenance

This catalogue distinguishes data shipped in AynAyn, research-only material, and evaluation sets. A file's presence in the workspace does not imply that it is loaded by the extension or may be redistributed.

## Status definitions

- **Runtime**: a source or a documented derivative is loaded by the browser extension.
- **Research**: used by offline analysis, training, prototyping, or rule discovery; not necessarily shipped.
- **Evaluation**: used to measure quality. Held-out evaluation material must not influence rules, weights, thresholds, or model selection.
- **Planned / not found**: discussed as a candidate but not found integrated in the audited workspace. Re-check before acquisition or use.

## Integrated and locally available resources

| Resource | Version / provenance | License / use conditions | Local location | Status and role |
|---|---|---|---|---|
| Maknuune | v1.0.1; Palestinian Arabic lexical resource; CAPHI++ pronunciations | CC BY-SA 4.0; retain attribution and share-alike obligations for covered derivatives | `data/maknuune-v1.0.1/`; analysis and aligned derivatives in `build/` | **Research + partial Runtime**. Runtime currently uses selected derived lexical subsets, not the complete corpus. See [Maknuune analysis](maknuune-analysis.md), [lexicon notes](palestinian-lexicon.md), `scripts/align-maknuune.py`, `scripts/analyze-maknuune.py`, `scripts/build-maknuune-unified.py`. |
| SHAMS | Palestinian Arabic speech corpus; corpus release and annotations as locally licensed | Check `data/LICENSE` and upstream terms before redistribution; audio and annotations may have separate conditions | Evaluation inputs are referenced by scripts/build outputs; see README and experiment artifacts | **Research + Evaluation**. Human pronunciation reference. Existing 230-segment Dev/Holdout split is not proven speaker-independent because speaker IDs are unavailable in the audited split. |
| UniMorph Arabic / CalimaStar-derived paradigms | Pinned UniMorph Arabic sources documented in WebExtension | Derived tables: CC BY-SA 3.0; see WebExtension `src/lex/semitic/lemma-data/NOTICE.md` and `README-UniMorph-Arabic.md` | `web_extension/src/lex/semitic/lemma-data/` | **Runtime (MSA)**. MSA lexical/morphological evidence; not a Palestinian morphology resource. |
| Arabic E-Book Corpus | Hallberg (2024), version 1 | Source editions public domain or CC BY 4.0 as documented; see WebExtension tashkeel NOTICE | `web_extension/src/lex/tashkeel/model-data.js` and its source documentation | **Runtime (MSA tashkeel statistics)**. |
| BAREC-10M | Pinned revision documented in WebExtension NOTICE | CC BY-SA 4.0 for the documented selected source material; check source notice | `web_extension/src/lex/tashkeel/` | **Runtime (MSA tashkeel statistics)**. |
| ClArTTS, Nahw Arabic Tashkeel Speech, ArVoice, LibreTexts selections, Tanzil | Revisions, selections, and weights documented in WebExtension tashkeel NOTICE | Source-specific terms; Tanzil retains publisher terms; see notice | `web_extension/src/lex/tashkeel/` | **Runtime (MSA tashkeel statistics)**. Not Palestinian dialect training data. |
| Rawi Ensemble INT8 | TigreGotico; [revision de3fca3a2f24cf7315a955ba09f73def025209d8](https://huggingface.co/TigreGotico/rawi-ensemble/tree/de3fca3a2f24cf7315a955ba09f73def025209d8) | Apache 2.0; see bundled NOTICE and LICENSE | `web_extension/src/lex/tashkeel/inference/vendor/rawi/` | **Runtime (MSA neural tashkeel)**; evaluated offline with the same word/passages encoding and INT8 model, CPU ONNX Runtime. |
| aynayn-datalog | Integrated Prolog/Datalog engine and JS/browser runtime | MPL-2.0 as recorded with the vendored library | `web_extension/tools/aynayn-datalog/`; build integration in `web_extension/tools/build-palestinian-datalog.mjs` | **Runtime / Research**. Rule engine, not a linguistic corpus. |
| pinyin-pro-data | Pinned `zh-lx/pinyin-pro` revision `0785234b4dc0fa3ea9f244e3d77703b2df6a9db4`; official complete Jieba-based dictionary + seven rare characters + independently supplied `如一`; 348,846 entries; covers all 58,907 current modern-dictionary entries | Current `packages/data` declares MIT and includes package-level MIT LICENSE; Jieba MIT attribution preserved. Avoids redistributing the separate word list extracted from *现代汉语词典*. Older standalone npm package has conflicting ISC metadata and is not the source used | `SitesUnderConstruction/aynayn-helper-site/docs/data/pinyin-pro/` (canonical JSON, gzip delivery copy, LICENSE, LICENSE-JIEBA.txt, NOTICE); resource descriptor in helper-site manifest | **Runtime (optional manual download)**. Integrated with WebExtension Options / Downloads via resource ID `pinyin-pro-zh`; used for contextual Pinyin and as a fallback for Chinese segmentation when Intl.Segmenter is unavailable. Verified against `pinyin-pro` 3.29.5 `addDict()` and tested by downloading/deleting the real resource in disposable Chromium (`web_extension/test/chinese-dictionary-runtime.cjs`). No automatic transfer yet. |

## Candidate resources discussed but not found integrated in the audited workspace

These entries record research leads, not claims of local availability or verified license clearance.

| Resource | Potential value | Access / license note | Status |
|---|---|---|---|
| Curras | Palestinian corpus with morphological annotation; could supply dialect-specific morphosyntactic features | Reported CC BY 4.0; download access may require institutional affiliation. Verify the exact release and terms | **Not found locally; acquisition pending** |
| Baladi | Lebanese varieties; useful for identifying shared Levantine processes and dialect contrasts | Verify release-specific license and dialect labels | **Not found locally** |
| CAMeL Morph / CAMeL Tools | Morphological analysis/generation, including Levantine resources where available | Code and database licenses may differ; inspect the exact database and version. UniMorph's CalimaStar-derived data does not mean CAMeL Morph is integrated | **Indirect lineage only; not integrated as a runtime analyzer** |
| MADAR | Parallel dialect material including Jerusalem Arabic | Research/non-commercial restrictions have been reported; verify the specific release terms. Do not ship or train commercial assets without clearance | **Not found locally; research-only candidate** |
| PADIC | Parallel Arabic dialect corpus | GPLv3 has been reported for the relevant distribution; verify data and annotation licensing separately | **Not found locally** |
| UD Arabic-PADT | Morphological and syntactic annotations | CC BY-NC-SA 3.0 reported; non-commercial restrictions make it unsuitable for commercial product integration absent permission | **Not found locally** |
| UD Arabic-NYUAD | Morphological and syntactic annotations | Verify treebank license and underlying text rights separately; annotation license does not automatically license source text | **Not found locally** |
| Apertium | Declarative finite-state morphology/translation rules; possible design reference | Check each language-pair package and its data license separately | **Not found locally** |
| CODA conventions/tools | Consistent dialect orthographic normalization | A normalization standard is not itself a licensed corpus; identify the specific implementation/data | **Not integrated as a dedicated normalizer** |

## Experiment index

- [MSA deterministic first-stage audit (2026-12-24)](msa-unconditional-stage1-audit-2026-12-24.md) — inventory of source/morphology/syntax-based recovery and a research-only Datalog prototype for unanimous article-split and bound-preposition rules.
  - Rules: [MSA Datalog prototype](../prototype/msa-unconditional.pl); [synthetic consensus tests](../tests/test-msa-unconditional-datalog.cjs); [JS/Datalog parity tests](../tests/test-msa-unconditional-parity.cjs).
- [Astra R01–R26 Datalog rule audit](datalog-rule-audit.md) — maps the proposed rules to current implementation, guardrails, and outstanding hypotheses.
- [Datalog stage 2 comparison (2026-12-24)](datalog-stage2-comparison-2026-12-24.md) — deterministic-rule corrections and Dev/Holdout comparison; documents the speaker-ID limitation and the small Holdout regression.
  - Scripts: [Dev diagnostic](../scripts/benchmark-palestinian-datalog-dev.cjs), [one-time Holdout evaluation](../scripts/benchmark-palestinian-datalog-holdout.cjs), [Smart Latin normalizer and metrics](../scripts/benchmark-romanization-normalized.cjs).
  - Outputs: [Dev results](../results/shams-urban-datalog-dev-diagnostic.json), [Holdout results](../results/shams-urban-datalog-holdout-results.json).

- [SHAMS Arabic diacritization comparison](../../levanti/shams-urban-raw-system-comparison.md) — all 230 rows, unified mark inventory, optional-sukun exclusion, absolute wrong-inserted-mark count (FP) as the primary metric, with FN reported separately. Scripts: [raw diacritics](../../levanti/score-shams-raw-diacritics.py), [coverage](../../levanti/score-shams-coverage.py); machine-readable outputs: [main](../../levanti/shams-urban-diacritic-comparison.json), [coverage](../../levanti/shams-urban-coverage-diacritic-results.json).
- [MSA cross-domain FP comparison](../../levanti/msa-crossdomain-fp-results-2026-12-24.md) — all four benchmarked modes (Rawi, Statistical, Balanced, Higher coverage) and Levanti FP32/INT8 on WikiNewsMax and Wild2Max_test, with absolute FP primary and FN separate. Script: [benchmark](../../levanti/benchmark-msa-crossdomain.py); output: [machine-readable results](../../levanti/msa-crossdomain-results.json).
- [Experimental Arabic JS Datalog backend (2026-12-29)](../../../web_extension/docs/experimental-arabic-analyzer.md) - ten hand-written development examples, existing runtime UniMorph data only; packed-forest grammar, five warm-call timing medians, rule evaluation counts and baseline comparison. Inputs, tests and reproducible JSON-output benchmark: [experimental-arabic-analyzer.cjs](../../../web_extension/test/experimental-arabic-analyzer.cjs). No additional corpus, split, training, or held-out evaluation; no runtime selection change.
- [Joint weighted Arabic Datalog inference (2026-12-29)](../../../web_extension/docs/experimental-arabic-joint-inference.md) - mutual morphology/syntax deduction, weighted forest optimization, reliability-dependent revisions, span-sequence extension and development timings; same hand-written cases and existing runtime lexicon; no corpus training or new data.
- [Arabic AssemblyScript morphology and binary candidate ABI (2026-12-29)](../../../web_extension/docs/arabic-morphology-wasm-abi.md) - existing runtime UniMorph resources, 369 synthetic/manual regression forms, 10 handwritten passages, paired JS/WASM parity and timing; no data import, training, tuning or held-out evaluation. Tests and benchmark commands are linked in the report.
- [Arabic Datalog compiled to WASM (2026-12-29)](../../../web_extension/docs/arabic-datalog-wasm.md) - native relation, weighted forest and scalar/SIMD parity on ten existing hand-written development passages; AMC1/AMC2, direct candidate packet projection, 369 morphology forms, independent rule fixture, paired warm timings and commands in the report. Inputs and scripts: [analyzer tests](../../../web_extension/test/experimental-arabic-analyzer.cjs), [compiler fixture](../../../web_extension/test/datalog-wasm-compiler.cjs); no new data, training, tuning or held-out evaluation.
- [Declarative Arabic verbal valency (2026-12-29)](../../../web_extension/docs/arabic-datalog-wasm.md#declarative-verbal-valency-continuation) - migration of 14 previously implemented root/form exceptions and voice/form/copula guards to compiled Datalog; exact AMC1/AMC2 valency, relation-set and tree parity on 15 handwritten development passages. [Differential test](../../../web_extension/test/experimental-arabic-analyzer.cjs); no corpus, training, tuning or held-out evaluation.
- [MSA clause refinement and forest profiling (2026-12-31)](../../../web_extension/docs/arabic-clause-refinement.md) — paired 60-sentence PADT-dev diagnostic (r2.17, research-only CC BY-NC-SA 3.0); clausal valency, nominative feedback, causal-marker separation, exact top-K pruning, equal syntax/morphology F1 and inference-limit counters. Report links input hashes, both local JSON results, and the profiling script. No held-out tuning or corpus redistribution.
- [MSA rule and case-feedback audit (2026-12-31)](../../../web_extension/docs/arabic-rule-case-audit.md) - paired 60-sentence PADT-dev r2.17 diagnostic with structural case and person-compatibility corrections, independent enumeration hypotheses, and relator genitive government. [Audit script](../../../web_extension/tools/audit-arabic-rule-cases.cjs); report links exact sample, four local JSON outputs, equal syntax/morphology F1, case and dependency errors, and input hashes. Research-only CC BY-NC-SA 3.0; no held-out tuning or corpus redistribution.
- [MSA numeral, independent-pronoun and circumstantial audit (2026-12-31)](../../../web_extension/docs/arabic-numeral-case-audit.md) - continuation on the same 60 PADT-dev r2.17 sentences, research-only; documents paired scalar/robust quality, numeral government, structural case, hal limitations, local outputs and reproduction. No held-out tuning or corpus redistribution.
- [MSA preposition, valency and participle audit (2026-12-31)](../../../web_extension/docs/arabic-valency-participle-audit.md) - paired 60-sentence PADT-dev research diagnostic using the same split, closed preposition readings, form-specific soft valency and accusative participle alternatives; report links exact inputs, script and local results. No held-out tuning or corpus redistribution.
- [Morphosyntax result v1 MSA regression check (2026-12-29)](../../../web_extension/docs/morphosyntactic-analyzer-interface.md#regression-check-2026-12-29) - paired comparison of the pre-refactor and clause-group interfaces on the existing WikiNewsMax evaluation selection (275 passages, 3,121 words), with the same cached INT8 predictions; absolute FP unchanged in all four modes, FN and changed-word counts reported. Existing private scratch benchmark script, input/cache hashes, baseline snapshot and output JSON are linked in the report. No new corpus or threshold tuning.
- [MSA genre-corpus audit (2026-12-24)](../../levanti/msa-genre-corpus-audit-2026-12-24.md) — inventory and vocalization-density analysis of Qur'an, HadithEnc, modern prose and poetry candidates; no training or threshold tuning. Script: [corpus audit](../../levanti/audit-msa-genre-corpora.py); output: [machine-readable summary](../../levanti/msa-genre-corpus-audit-2026-12-24.json).
- [MSA genre-profile comparison (2026-12-24)](../../levanti/msa-genre-profile-comparison-2026-12-24.md) — research-only Traditional/Classical, Modern Prose and Modern Poetry model builds compared with the global model in Statistical-only mode on WikiNewsMax and Wild2Max_test; absolute FP primary, FN separate. Scripts: [prepare profile inputs](../../levanti/prepare-msa-genre-profile-inputs.py), [evaluate profiles](../../levanti/evaluate-msa-genre-profiles.cjs), [prepare exact gold mapping](../../levanti/prepare-msa-genre-gold-map.py); results: [JSON](../../levanti/msa-genre-profile-holdout-results-2026-12-24.json). Generated models/manifests remain under the extension's ignored research temp directory.
- [Unconditional-only Palestinian diagnostic](../../levanti/unconditional-only-fp-results-2026-12-24.md) — 113,759 aligned rows; 39,697 wrong inserted marks (7.57%) after optional-sukun exclusion. This is dialectal-reference diagnostics, not an MSA gold score. Script: [unconditional benchmark](../../levanti/unconditional.cjs); output: [result and error inventory](../../levanti/unconditional-results.json).
- [Datalog comparison with Rawi MSA modes (2026-12-24)](datalog-rawi-modes-2026-12-24.md) — same SHAMS partitions, Balanced and Higher coverage, actual INT8 inference, direct mark provenance and MSA-only control.
  - Script: [benchmark Rawi modes](../scripts/benchmark-palestinian-rawi-modes.cjs); [normalizer](../scripts/benchmark-romanization-normalized.cjs).
  - Inputs: local `research/levanti/shams-urban-eval.jsonl`, `shams-urban-split.json`, cached `shams-urban-levanti-raw-predictions.json`; model and vocabulary identified above (hashes in results). SHAMS records are not redistributed.
  - Outputs: [Dev](../results/shams-urban-rawi-dev.json), [retrospective Holdout](../results/shams-urban-rawi-holdout.json).
- [Paired comparison after the feminine imala fix](datalog-imala-comparison.md) — the same SHAMS Dev and Holdout partitions, with CER, WER and VER before and after the commit. The report links the benchmark, input protocol, and four aggregate JSON files.

The following index links the substantive experiments found in this research repository. Scripts are linked where identifiable; generated files under `build/` are experimental outputs and should not be treated as source-of-truth without checking their producing script and metadata.

### Maknuune and lexical/phonetic alignment

- [Maknuune analysis](maknuune-analysis.md) — corpus structure, CAPHI++ and lexical analysis.
- [Palestinian lexicon notes](palestinian-lexicon.md) — curated lexical findings and integration notes.
- [Alignment script](../scripts/align-maknuune.py), [analysis script](../scripts/analyze-maknuune.py), [unified export builder](../scripts/build-maknuune-unified.py).
- Outputs: `build/maknuune-aligned.jsonl`, `build/maknuune-alignment-summary.json`, `build/maknuune-analysis.json`, `build/maknuune-unified.jsonl`, `build/maknuune-unified-summary.json`, `build/maknuune-extra-candidates.jsonl`, `build/maknuune-short-o.jsonl`.

### SHAMS morphology and phonetic context

- [Morphology audit](shams-morphology-audit.md) — morphology coverage and analysis quality.
- [Morphology quality audit](shams-morphology-quality-audit.md) — reliability limitations of automatic analyses.
- [Morphology–phonetic associations](shams-morphology-phonetic-associations.md) — association analysis for candidate conditional rules.
- Scripts: [SHAMS morphology audit](../scripts/audit-shams-morphology.cjs), [morphological features](../scripts/analyze-shams-morph-features.cjs), [phonetic features](../scripts/analyze-shams-phonetic-features.cjs), [morphology join audit](../scripts/audit-morphology-join.py), [conflict audit](../scripts/audit-shams-conflicts.py).
- Outputs include `build/morphology-full.jsonl`, `build/morphology-full-summary.json`, `build/morphology-sidecar.jsonl`, `build/morphology-join-audit.json`, `build/dialect-audit.json`, and `build/conflict-review-summary.json`.

### Rule/context experiments and Palestinian layer

- [First context experiment](first-context-experiment.md) — initial context-dependent rule investigation.
- [Palestinian layer prototype](palestinian-layer-prototype.md) — design and early implementation experiments.
- [Context evaluation](../scripts/evaluate-context.cjs), [Palestinian layer evaluation](../scripts/evaluate-palestinian-layer.cjs), [family vowel evaluation](../scripts/evaluate-shams-family.py), [weighted vowel evaluation](../scripts/evaluate-weighted-vowels.py).
- Relevant outputs: `build/lexical-*.json`, `build/family-weighted-baseline.json`, `build/context-counts.json`, `build/alignment-summary.json`.

### Levanti and neural-model experiments (historical research; not current runtime architecture)

- [Levanti → SHAMS transfer](levanti-to-shams-transfer.md) — transfer evaluation.
- [Levanti Hebrew diacritizer](levanti-hebrew-diacritizer.md) — transliteration/diacritization experiment.
- [ONNX Runtime Web prototype](onnx-runtime-web-prototype.md) — browser inference feasibility.
- Scripts: [transfer evaluation](../scripts/evaluate-levanti-to-shams-transfer.cjs), [neural tensor preparation](../scripts/prepare-neural-tensors.py), [neural training](../scripts/train-neural-checkpoints.py), [neural ONNX export](../scripts/export-neural-onnx.py), [Levanti Hebrew training](../scripts/train-levanti-hebrew-diacritizer.cjs).
- Outputs include `build/levanti-to-shams-transfer-evaluation.json`, `build/levanti-hebrew-diacritizer-evaluation.json`, and historical neural checkpoints/reports. The updated [Levanti v1 FP-primary benchmark output](../../levanti/benchmark-results-fp-primary.jsonl) reports the absolute wrong-mark count and excludes optional sukun; its [benchmark script](../../levanti/benchmark.py) retains the same rule. These artifacts document prior research and do not imply that the Palestinian neural runtime remains active.

### Reproduction and interpretation

- Inspect each script's CLI arguments and input paths before rerunning; many outputs are generated under `build/`.
- Record command, code revision, input corpus revision, split, random seed, metrics, and output path for every new run.
- Treat old results as historical until reproduced against the current source and current evaluation protocol.
- Keep SHAMS holdout untouched during rule discovery and weight fitting. If speaker IDs are absent, report the limitation explicitly and seek a speaker-labelled independent test set.
- For every Arabic tashkeel comparison table, put the **absolute false-positive count (wrong inserted marks, FP)** first. Also report FP as a percentage of inserted marks and missed marks (FN) separately; do not let a low FP count conceal under-marking.
- Use one shared mark inventory (tanwin, fatha, kasra, damma, shadda, sukun and dagger alif). Ignore optional sukun except on waw/ya, where it can distinguish a consonant. Apply this exclusion to every system and mode, not just AynAyn.
- Report CER/WER separately for downstream transliteration tables; they are not substitutes for mark-level FP/FN. Document the target layer and reference when the MSA input is compared with dialectal output.
- Keep the Arabic source and MSA tashkeel unchanged in dialect-transliteration experiments; apply dialectal changes only in the target transliteration layer.

## Maintenance

Update this catalogue whenever a resource is added, removed, version-bumped, re-licensed, newly integrated into runtime, or used in a substantive experiment. Update the experiment index with direct links to the report, scripts, inputs, outputs, and evaluation split. Do not infer license permissions from a dataset name or from a library's code license.
- [MSA Legacy grammar parity and rule audit (2026-12-31)](../../../web_extension/docs/arabic-legacy-grammar-parity.md) - first manual review of all seven grammar modules, restored constructions and corrected projection/argument constraints; paired PADT-dev r2.17 diagnostic (60 sentences, research-only CC BY-NC-SA 3.0), links to quality and invariant scripts, input hashes and local outputs. Not a completed linguistic validation of all rules; no held-out tuning or corpus redistribution.
- [MSA Legacy grammar parity and rule audit — second pass (2026-12-31)](../../../web_extension/docs/arabic-legacy-grammar-parity.md#second-pass-agreement-clause-roles-and-punctuation-2026-12-31) - conservative nonhuman agreement, V-O-S ordering, attached inna pronouns, copular disambiguation, resumptive-object relatives, VSO/SVO clause coordination; paired PADT-dev diagnostic and runtime invariants. Still in progress; not a completed linguistic validation.
- [MSA Legacy grammar parity and rule audit — third pass (2026-12-31)](../../../web_extension/docs/arabic-legacy-grammar-parity.md#third-pass-numeral-polarity-predicative-pps-and-sentence-boundaries-2026-12-31) - 3-10 numeral gender polarity, kāna/inna PP predicates, independent-vs-subordinate boundary strength; final paired PADT-dev diagnostic and remaining morphology/relative-clause gaps.
- [MSA Legacy grammar parity and rule audit — fourth pass (2026-12-31)](../../../web_extension/docs/arabic-legacy-grammar-parity.md#fourth-pass-unvocalized-indefinite-relatives-2026-12-31) - exact antecedent span and conservative implicit-relative context; paired broad/conservative PADT-dev 60 diagnostic and 545441 structural checks; relative-clause recall remains unresolved. Same research-only split, no held-out fitting.
