# SHAMS morphology and Palestinian vowel prediction

Date: 2026-12-22.

This report documents the four-stage research pass. All models and lexical changes remain research-only; the AynAyn WebExtension and its MSA analyzer were not modified.

## 1. Curated Palestinian lexicon

The separate dialect lexicon now contains 83 normalized forms with POS, lemma, confidence and provenance. Reviewed entries include high-frequency function words, demonstratives, interrogatives, the desiderative paradigm بدّي, possessive forms built on عند / على / في, and selected derivational families. Explicit roots and templates are recorded only where reviewed.

On the full SHAMS development morphology set, lexical recognition is 554/2,024 tokens (27.37%); another 128 tokens receive low-confidence segmentation candidates. Combined coverage is 33.70%. The retrospective holdout figure is 31.23%, but it is not an untouched test: development examples informed lexicon expansion, and speaker-disjointness is unknown.

See docs/palestinian-lexicon.md for the entry model and limitations.

## 2. MSA pattern audit

The audit joins 1,353 SHAMS development Arabic/Latin pairs to morphology records, consolidating repeated Arabic spellings across available analyzer outputs. It compares MSA pattern candidates with reviewed dialect entries; it does not treat the MSA analyzer as gold.

| Audit result | Pattern candidates | Share |
|---|---:|---:|
| Explicitly compatible with reviewed dialect template | 29 | 3.13% |
| Rejected by reviewed lexical/template evidence | 59 | 6.36% |
| Unresolved; insufficient independent dialect evidence | 839 | 90.51% |
| Total | 927 | 100% |

There are 488 tokens with at least one pattern candidate; some tokens carry multiple candidate patterns, hence the 927 candidate total. Unresolved does not mean wrong. It means there is not enough independent evidence to accept or reject the candidate.

Selected groups:

| MSA pattern | Tokens | Compatible | Rejected | Unresolved |
|---|---:|---:|---:|---:|
| مَفْعُول | 24 | 18 | 0 | 6 |
| فَاعِل | 46 | 6 | 0 | 40 |
| فَال | 49 | 5 | 12 | 32 |
| فِعْل | 65 | 0 | 23 | 42 |

The clearest root failures are كبير and كثير: the analyzer repeatedly proposes بير and ثير, while the curated lexical entries record كبر and كثر and the template فَعِيل. These account for 13 token-level root-conflict observations across two unique spellings. The audit also records 52 token-level POS incompatibilities. Counts are development-sample diagnostics, not estimates of analyzer error rates.

The useful distinction is now explicit:

- مَفْعُول is often compatible with known Palestinian passive-participle/adjectival words such as موجود, مطلوب, محدود and محفوظ.
- فَاعِل is compatible for reviewed items such as قادر, صاحب, طالع and عارف, but most analyzer candidates remain unresolved.
- فَال is valid for reviewed hollow perfects such as كان and صار, but is rejected for lexicalized discourse/adverbial items such as كمان and demonstrative هاي.
- فِعْل is rejected for reviewed forms such as كيف, كثير and كبير; the analyzer's apparent root extraction can be spurious.

The audit deliberately does not turn every unresolved pattern into a hard rejection.

## 3. Phonetic, morphological and syntactic associations

The token-level analysis uses 129 SHAMS development segments with equal Arabic/Latin token counts: 1,401 aligned tokens and 3,099 vowel observations. Vowels are read from the Latin reference. Root, POS and morpheme features come only from the curated dialect lexicon. Syntax roles are extracted from the existing parse trees where a word span matches exactly.

Conditional entropy reduction for the observed vowel class:

| Feature | Reduction |
|---|---:|
| Following consonant | 0.329 bits |
| Preceding consonant | 0.327 bits |
| Position within word (initial / medial / final) | 0.153 bits |
| Curated dialect POS | 0.118 bits |
| Vowel ordinal (first / middle / last) | 0.085 bits |
| Syntactic dependency role | 0.070 bits |
| Word length | 0.058 bits |
| Curated root | 0.083 bits |
| Derivational class | 0.037 bits |
| Person | 0.025 bits |
| Number | 0.016 bits |
| Gender | 0.014 bits |
| Stem vs possessive/feminine ending position | 0.016 bits |

A parse-node label matches 565/1,401 tokens (40.33%), but only 231/1,401 (16.49%) receive a unique non-root dependency relation such as subject, possessor, preposition or object. Role counts are uneven and the parser is not an independent gold annotation. The syntax association is therefore exploratory.

The strongest signal is local phonetic context, especially the consonant immediately before or after a vowel. Curated POS contributes a smaller signal; root and morpheme-position features are sparse and weak in this lexicon. This argues against giving morphology priority over local segmental context at the current stage.

The entropy reductions are in-sample descriptive statistics, not significance tests. Repeated words and speakers may occur, and no speaker-disjoint split is available.

## 4. Direct character-level diacritizer experiment

A Naive Bayes character model was trained to predict the diacritic label on each Arabic letter from its unvocalized spelling context. The target is the diacritization present in SHAMS Arabic transcripts; it is not independently verified acoustic ground truth.

- 2,024 development tokens, 8,824 letter samples.
- Split by normalized word type: 7,182 training letters, 1,642 test letters.
- 858 unique word types in training and 225 in test.
- Evaluation compares per-letter majority, phonetic-context-only, morphology-only and combined context+morphology models.

### Vowel-mark prediction

| Model | Accuracy | Macro F1 | Non-empty mark F1 |
|---|---:|---:|---:|
| Per-letter majority baseline | 56.99% | — | — |
| Phonetic context | 72.52% | 0.652 | 0.628 |
| Morphology only | 54.27% | 0.343 | 0.273 |
| Context + morphology | 72.28% | 0.641 | 0.618 |

### Shadda prediction

| Model | Accuracy | Positive-class F1 |
|---|---:|---:|
| Per-letter majority baseline | 94.58% | 0.000 |
| Phonetic context | 95.43% | 0.516 |
| Morphology only | 92.45% | 0.000 |
| Context + morphology | 94.82% | 0.444 |

The SHAMS Arabic transcription sample contains no sukun labels and only a small number of tanwin-fath labels; tanwin-damm and tanwin-kasr are absent. Tanwin should not be treated as a required productive target for Palestinian Arabic. The separate Levanti Hebrew tier contains a sheva class aligned with Arabic sukun and is documented in docs/levanti-hebrew-diacritizer.md.

Tanwin-marked positions (43 in this extraction) are excluded from vowel training and evaluation, rather than treated as Palestinian output classes. The context-only model generalizes better than the morphology-only or combined model on the word-type holdout. At this point the curated morphology features do not improve the diacritizer. The trained model weights are saved locally in ignored build/shams-direct-diacritizer-model.json; they are not packaged or integrated.

A supplementary Latin-vowel correction experiment on 1,353 current AynAyn/reference pairs gives 74.48% unchanged-baseline accuracy, 78.67% for phonetic context alone and 76.57% for context plus morphology. This is a useful cross-check, but it predicts Latin vowel symbols rather than Arabic marks.

## Conclusion and next research decision

The four steps support a revised priority:

1. Continue expanding the dialect lexicon from reviewed, attested forms and add explicit paradigms, especially verb person/aspect and possessive clitics.
2. Preserve only MSA templates corroborated by reviewed dialect entries; keep most analyzer-only candidates unresolved.
3. Prioritize neighboring-consonant and word-position context. Syntax may become useful, but the current parse coverage and reliability do not justify hard conditioning.
4. Keep the context-only diacritizer as an experimental baseline. It is promising but incomplete, corpus-dependent and not ready for AynAyn integration. More independently reviewed and acoustically grounded Palestinian data are needed. Tanwin is not a required target for ordinary Palestinian dialect speech; the missing SHAMS sukun labels should be investigated using the Levanti sheva tier only as synthetic supporting evidence.

## Reproduction

    node scripts/evaluate-palestinian-layer.cjs
    node scripts/audit-shams-morphology.cjs
    node scripts/analyze-shams-phonetic-features.cjs
    node scripts/train-shams-vowel-model.cjs
    node scripts/train-shams-diacritizer.cjs
    node scripts/train-levanti-hebrew-diacritizer.cjs
    node --test tests/test-palestinian-morphology.cjs
    python -m unittest discover -s tests

All detailed token-level outputs, review packs and trained weights remain under ignored build/. SHAMS utterances and alignments are not distributed.




