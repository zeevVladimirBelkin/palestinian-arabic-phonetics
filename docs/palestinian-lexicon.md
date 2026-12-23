# Palestinian dialect lexicon and morphology layer

Date: 2026-12-22. Research-only; not integrated into AynAyn.

## Scope and representation

The curated lexicon is maintained in scripts/palestinian-morphology.cjs. It currently contains 83 normalized forms across ten POS categories. Entries carry a lemma, dialect POS, gloss, confidence, provenance and optional morphological features. Reviewed features include root, derivational template, person/number/gender and explicit possessive-pronoun morphemes.

The lexicon is intentionally separate from the MSA analyzer. It never imports an MSA root or pattern merely because the analyzer proposed one. An entry may record a familiar derivational template only when the lexical analysis was explicitly reviewed. For example:

- موجود / موجودة — root وجد, template مَفْعُول, passive participle used adjectivally.
- مطلوب / مطلوبة — root طلب, template مَفْعُول.
- موضوع — root وضع, template مَفْعُول, lexicalized noun/masdar use.
- قادر — root قدر, template فَاعِل.
- كثير — root كثر, template فَعِيل, commonly adverbial in Palestinian usage.
- كبير — root كبر, template فَعِيل.

Possessive forms such as عندي, عندك, عندو, عندها, عليهم, عليه and عليها carry structured possessor features. Where the surface form reflects a dialectal allomorph, the morpheme record distinguishes lemma and surface realization instead of pretending that concatenation is always transparent.

## Coverage

Current SHAMS development evaluation:

| Result | Tokens | Share |
|---|---:|---:|
| Curated lexical | 554 / 2,024 | 27.37% |
| Low-confidence segmentation candidate | 128 / 2,024 | 6.32% |
| Lexical + candidate | 682 / 2,024 | 33.70% |

The retrospective holdout gives 290 lexical and 67 candidate tokens out of 1,143 (31.23% combined). This is descriptive only: the lexicon was expanded after examining development examples, and the split is not known to be speaker-disjoint. Do not interpret it as an independent generalization estimate.

The separate 1,353-pair phonetic audit has 325 lexical matches (24.02%). Its alignment source and token selection differ from the full morphology evaluation; the denominators should not be mixed.

## Confidence policy

- high: a curated lexical fact or a reviewed inflection. It may override a conflicting pattern-only MSA analysis.
- medium: a context-sensitive function or lexical reading. It is returned as a candidate, not a hard disambiguation.
- low: productive-looking clitic/inflection segmentation without a confirmed stem. No root or POS is inferred.

A template is not automatically accepted because the MSA analyzer returns it. If a reviewed lexical entry has a compatible template, that template can be retained; if a closed-class lexical entry conflicts with an MSA pattern, the dialect lexical analysis takes precedence. Unreviewed cases remain unresolved.

## Reproduction

    node scripts/evaluate-palestinian-layer.cjs
    node scripts/audit-shams-morphology.cjs
    node --test tests/test-palestinian-morphology.cjs

The evaluator writes local aggregate output under ignored build/. SHAMS utterances, alignments and word-level review samples are not distributed.


