# SHAMS morphology and syntax audit

Date: 2026-12-22. Exploratory analysis only; no resolver changes.

## Corpus and split caveat

The available SHAMS extract contains 230 segments: 153 development and 77 retrospective holdout. The existing split groups by source/original_file (fallback title/segment prefix); metadata says no speaker ID is exposed. Therefore it is not demonstrably speaker-disjoint. Dev was used for feature/error inspection; holdout was parsed for morphology coverage only and not used to select rules.

## AynAyn analyzer coverage

The existing MSA-oriented morphology and syntax analyzers were run unchanged on pointed Arabic text.

| Corpus | Tokens | Recognized | Ambiguous | Unknown | Dictionary forms |
|---|---:|---:|---:|---:|---:|
| Levanti (synthetic) | 1,378,496 | 339,676 (24.6%) | 139,435 (10.1%) | 899,385 (65.2%) | 620,774 |
| SHAMS (all splits) | 3,167 | 829 (26.2%) | 561 (17.7%) | 1,777 (56.1%) | 1,702 |

SHAMS syntax output: 15 complete, 266 partial and 30 unparsed fragments. Levanti: 619 complete, 113,943 partial and 12,608 unparsed fragments. These are fragments, not sentence counts.

The parser has partial coverage on real SHAMS data, but most dialectal tokens remain unknown. Some analyses can be linguistically implausible because colloquial forms are forced into MSA patterns. Treat status as a feature, not gold morphology. Preserve grammar, root, pattern, stem, prefix/suffix and pronoun fields for auditing.

## Initial phonetic association audit (SHAMS dev only)

The previous SHAMS alignment yielded 1,353 Arabic/transliteration token pairs. All matched a morphology record by exact pointed form. Rough transliteration normalization counted 774 word mismatches and 987 vowel edits. Tokens were paired by consonant skeleton; this cannot estimate consonant error and mixes phonetic differences with notation differences (long vowels, initial hamza, short vowels, etc.). These are not CER/WER benchmark figures.

| Morphology status | Tokens | Words with mismatch |
|---|---:|---:|
| Recognized | 342 | 191 (55.8%) |
| Ambiguous | 230 | 118 (51.3%) |
| Unknown | 781 | 465 (59.5%) |

This descriptive association does not show that morphology improves prediction; confounding by word type and transliteration convention is substantial. POS groups overlap where analyses are ambiguous.

## Conclusions and next steps

1. Existing MSA morphology supplies candidate features, but needs validity auditing and dialect-aware normalization.
2. Syntax coverage is limited and mostly partial; do not use incomplete trees as hard constraints.
3. Normalize SHAMS notation to Smart Latin independently before computing phonetic labels.
4. Audit stratified SHAMS examples across recognized/ambiguous/unknown forms; reject spurious MSA parses.
5. Extract word position, syllable and affix boundaries independently of morphology.
6. Preserve retrospective holdout until features/rules are frozen. No speaker IDs are exposed, so do not claim speaker-disjoint validation.
7. Levanti remains weak prior/pseudo-label evidence and must not override SHAMS.

No SHAMS text or token-level annotations are published in distributable data; detailed local outputs remain in ignored build/.
