# Palestinian Arabic morphology layer — prototype

Date: 2026-12-22. Research-only component; not integrated into AynAyn.

## Design constraints

The SHAMS audit confirms that MSA pattern matches cannot be treated as gold dialect morphology. The prototype therefore keeps a separate curated Palestinian lexicon, records explicit provenance and confidence, and avoids speculative root extraction. High-confidence lexical entries override conflicting pattern-only analyses. A reviewed lexical entry may retain a compatible template (for example, مَفْعُول for موجود / مطلوب); unreviewed MSA candidates remain unresolved.

The lexicon stores lemma, dialect POS, gloss, confidence and optional root/template/inflection data. Possessive forms carry explicit possessor features and morpheme records. Productive-looking imperfect segmentation remains low confidence and never asserts a root or POS.

## Current coverage

The curated lexicon contains 83 normalized forms. On SHAMS development, 554/2,024 tokens are lexical (27.37%) and 128 more receive a low-confidence segmentation candidate, for 33.70% combined coverage. The retrospective holdout gives 31.23%, but it is descriptive only: development examples informed the lexicon and speaker-disjointness is unknown.

The detailed lexical inventory and evaluation policy are documented in docs/palestinian-lexicon.md.

## Pattern validation

The morphology audit separates compatible, rejected and unresolved MSA pattern candidates. On the 1,353-pair development audit, 29/927 candidate patterns are explicitly compatible with reviewed dialect templates, 59 are rejected by lexical/template evidence and 839 remain unresolved. This is not a pattern accuracy estimate; unresolved is not synonymous with incorrect.

The most obvious MSA root failures include كبير → بير and كثير → ثير. Their curated dialect entries instead record كبر and كثر with template فَعِيل.

## Safety checks

- كثير and كبير are retained as complete lexical entries, not split into false roots.
- كيف and هيك are classified as interrogative/adverbial dialect items rather than MSA nouns.
- Demonstratives and complementizers are not forced into verbal patterns.
- Possessive forms such as عليها and عندو expose the possessor feature and morpheme boundary.
- Productive imperfect prefixes remain low-confidence candidates without root/POS assertions.

## Reproduction

    node scripts/evaluate-palestinian-layer.cjs
    node scripts/audit-shams-morphology.cjs
    node --test tests/test-palestinian-morphology.cjs

SHAMS utterances, word alignments and detailed review samples remain local under ignored build/.

