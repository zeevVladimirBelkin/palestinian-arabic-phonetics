# Palestinian Arabic phonetics

Experimental, reproducible research for urban Palestinian Arabic reading in AynAyn. This repository investigates phonetic ambiguities in pointed Arabic, rather than translating MSA into dialect.

## Sources and separation

- Levanti (Guy Mor-Lan), revision ae684866be5ba6bdc23bc0bb99f755cae42b9680, CC BY-SA 4.0. Its synthetic Arabic, generated pointing and model-produced Hebrew/Latin transcriptions are pseudo-labels, not independent human evidence.
- SHAMS is an external evaluation corpus with source-specific licensing. Its sentences and individual alignments are not distributed here. The existing split is retrospective and is not known to be speaker-disjoint.

## Reproduce

Python 3.11+ from the repository root:

    python scripts/analyze.py --csv ../levanti/dataset/levanti_v1.csv
    python -m unittest discover -s tests

The Levanti script verifies the input SHA-256, checks parallel word counts and strictly aligns Arabic and Hebrew graphemes, with a Latin/Hebrew vowel-sequence audit (excluding ambiguous a). Unaligned cases are rejected rather than forced. See data/README.md for scope and licenses. This first pass estimates written vowel quality; it does not establish phonetic vowel length, stress or hamza deletion.

Local detailed alignments and word signatures are under ignored build/. Aggregate Levanti data under data/ are CC BY-SA 4.0. Original scripts are MPL-2.0. See THIRD_PARTY_NOTICES.md.

## Palestinian morphology and diacritization

A separate research-only Palestinian lexicon and conservative morphology layer is available in scripts/palestinian-morphology.cjs. It records reviewed lemmas, POS, selected roots/templates and possessive morphemes without importing unverified MSA analyses. See docs/palestinian-lexicon.md.

The Maknuune lexicon inventory and CAPHI++ phonetic-supervision audit are documented in docs/maknuune-analysis.md. Maknuune v1.0.1 contributes 36,302 entries with diacritized Arabic forms and phonological CAPHI++ transcriptions, including /e/, /o/, /ee/ and /oo/. Its cover symbols and sparse geographic metadata require careful filtering before region-specific training. The raw TSV remains local under data/maknuune-v1.0.1/ and is excluded from Git. The SHAMS morphology audit and phonetic-context analysis are documented in docs/shams-morphology-phonetic-associations.md. A separate Levanti Hebrew-niqqud experiment is documented in docs/levanti-hebrew-diacritizer.md. Its zero-shot transfer to the SHAMS holdout is documented in docs/levanti-to-shams-transfer.md: Levanti Arabic-haraka prediction reaches 77.62% accuracy, exceeding a SHAMS development-only reference (74.25%; segment-bootstrap 95% CI for the difference: +1.72 to +4.85 percentage points); the Hebrew-derived path is effectively tied, not better. Levanti labels are synthetic pseudo-labels, not speech ground truth. No model is integrated into the WebExtension.

## Reproduction of the Palestinian research pass

    node scripts/evaluate-palestinian-layer.cjs
    node scripts/audit-shams-morphology.cjs
    node scripts/analyze-shams-phonetic-features.cjs
    node scripts/train-shams-vowel-model.cjs
    node scripts/train-shams-diacritizer.cjs
    python scripts/analyze-maknuune.py
    node scripts/train-levanti-hebrew-diacritizer.cjs
    node scripts/evaluate-levanti-to-shams-transfer.cjs
    node --test tests/test-palestinian-morphology.cjs
    python -m unittest discover -s tests

The existing AynAyn resolver remains the baseline; no change should be integrated without measured improvement on external evidence.

The first ONNX Runtime Web prototype for the General Palestinian phonetics checkpoint is documented in docs/onnx-runtime-web-prototype.md. It runs separately from the WebExtension and does not change the existing MSA/hybrid tashkil algorithm.


