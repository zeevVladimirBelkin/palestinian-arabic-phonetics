# SHAMS morphology quality audit

Date: 2026-12-22. Exploratory audit; analyzer and extension unchanged.

## Scope

Audited the existing AynAyn MSA-oriented morphology/syntax analyzer on the 153-segment SHAMS development subset. The 77-segment retrospective holdout was not used for rule selection. SHAMS speaker IDs are not exposed; the split is by source/original-file grouping and is not known to be speaker-disjoint.

The dev subset contains 2,024 Arabic tokens in the morphology output: 519 recognized (25.6%), 343 ambiguous (16.9%), and 1,162 unknown (57.4%). The all-split totals from the previous run remain 3,167 tokens: 829 recognized, 561 ambiguous, 1,777 unknown.

## Structural findings

| Check | Result |
|---|---:|
| Recognized tokens | 519 |
| Recognized tokens with no dictionary forms | 164 (31.6%) |
| Ambiguous tokens | 343 |
| Ambiguous with multiple POS candidates | 164 (47.8%) |
| Ambiguous with multiple root candidates | 73 (21.3%) |
| Ambiguous analyses relying only on pattern evidence | 292 (85.1%) |
| Ambiguous with lexical evidence | 50 (14.6%) |
| Ambiguous with UniMorph evidence | 30 (8.7%) |

Ambiguous analysis candidates are not duplicates, but many are competing pattern fits rather than independent lexical evidence. A single token may carry several analyses and the POS/root counts overlap.

## Spot-check observations

A deterministic random sample of 30 tokens per status was saved locally as `build/shams-morphology-manual-sample.json`. It includes the surrounding utterance, candidate analyses and dictionary forms for human review. The following obvious failure modes appeared in the sample:

- `كثِير` was analyzed as noun on pattern `فِعْل` with root `ثير` and prefix `ك`, despite the obvious lexical segmentation being the adjective/adverb كثير. This is a false root/prefix segmentation.
- `أَضِيف` was classified as noun with prefix `أ` and root `ضيف`; in context this form can be a first-person verb ("I add") or another form, so the single POS assignment is unjustified without context.
- `عَايشِة` was parsed as participle `فَاعِل` with suffix `ة`, which may approximate the surface structure but the parser does not establish the dialectal lemma/inflection reliably.
- `هَلَّأ` was forced into a Form-II-like verb analysis, although it is the common Palestinian adverb "now". This is a clear dialect lexeme false positive.
- `وبِنتَك` generated several verb analyses with root `وبن` and suffix `ت`, alongside a plausible noun بنت plus conjunction and possessive suffix. The word-level ambiguity is not resolved by the MSA pattern engine.
- `ومِن` generated several verb analyses with root `ومن`, despite مِن being a preposition and the conjunction و being attached.
- `يَعنِي` produced adjective and multiple verb parses with different roots/affix analyses. Context and dialect lexicon are needed to disambiguate.
- `مَوجُودِه` produced a participle with pronoun `ه`; surface form could also be feminine adjective موجودة under dialect spelling/diacritics conventions. Needs corpus-specific adjudication.

These are qualitative spot-check examples, not a statistically estimated precision score. The deterministic sample and all source records are retained in ignored `build/` for further review.

## Syntax audit

The SHAMS dev subset produced 11 complete and 179 partial syntax fragments (plus unparsed fragments). Only 88 syntax-tree nodes were available for inspection; 64 could be matched to morphology records. No direct POS contradictions were detected among those matched nodes under the parser's own coarse POS mapping. This small count is not evidence of high syntax accuracy: the parser produces very few tree nodes relative to 2,024 tokens, and tree construction depends on the same MSA-oriented candidate analyses. Some clearly dialectal constructions remain unresolved or are assigned implausible roles. Syntax must remain weak contextual evidence, never a hard phonetic constraint.

## Audit conclusion

The analyzer is useful for candidate features but not as a gold morphology annotator for Palestinian Arabic. In particular:

1. `recognized` means a rule/pattern matched, not that the lemma/root/POS is correct.
2. `ambiguous` is often pattern ambiguity; 85% of ambiguous tokens in this subset have pattern-only evidence.
3. Prefix/suffix segmentation can be wrong (e.g. ك in كثير) and may corrupt positional/morpheme-boundary features.
4. Unknown tokens include many frequent dialect forms (e.g. بدّي, مش, عندو, بتعملي, بحاولوا); they must not be discarded.
5. Syntax coverage is sparse; use only high-confidence, locally validated relations as optional features.

## Recommended feature policy for phonetic research

- Keep raw analyzer output, but expose separate confidence flags: lexical evidence, UniMorph evidence, pattern-only, ambiguous POS, ambiguous root, uncertain affix boundary.
- Do not use a single selected parse when candidates disagree on POS/root/affixes. Encode candidate sets or mark the feature unknown.
- Trust dictionary/lexicon-supported lemma/POS more than pattern-only inference, but still audit dialect senses and inflections.
- Add a small Palestinian dialect lexicon/affix recognizer before attempting broad retraining; handle common clitics and dialect particles explicitly.
- Extract orthographic position, syllable shape and local consonant context independently of morphology so coverage does not collapse on unknown words.
- Use SHAMS dev for discovery only. Keep retrospective holdout untouched until normalization and feature definitions are frozen; seek a speaker-labelled independent test for generalization claims.
- Treat Levanti as a source of candidate hypotheses, never as evidence that overrides SHAMS.

## Artifacts

- `build/shams-morphology-manual-sample.json` — deterministic 30-token sample for each status.
- `build/shams-morphology-strata.json` — status and evidence breakdown.
- `build/audit-syntax-contradictions.cjs` — syntax consistency audit script.
- `build/shams-dev-morph-phonetic-summary.json` — preliminary alignment/morphology association, with known transliteration-normalization caveat.

No extension code, source corpus, or distributable data was modified. No commit or push.
