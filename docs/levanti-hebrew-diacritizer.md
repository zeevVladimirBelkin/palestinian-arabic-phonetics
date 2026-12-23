# Levanti Hebrew-tier experiment

Date: 2026-12-22. Research-only; not integrated into AynAyn.

## Why the Hebrew tier matters

The Levanti Palestinian subset contains aligned Arabic diacritics, Hebrew transliteration with niqqud (hebrew_taatik_EXP) and Latin transliteration (english_translit_EXP). The Hebrew tier distinguishes seven character-level states in this extraction:

- a: pataḥ
- e: tsere
- i: ḥiriq
- o: ḥolam
- u: qubuts
- 0: sheva
- _: no vowel mark

Unlike Arabic short-vowel marks, the Hebrew tier explicitly preserves /e/ and /o/ as separate written vowel categories. In the aligned corpus, Arabic kasra → Hebrew tsere occurs 282,208 times, and Arabic damma → Hebrew ḥolam occurs 78,168 times. This is a substantial signal, not an occasional spelling difference.

The Hebrew and Latin tiers are correlated generated pseudo-labels. Upstream metadata marks all 113,780 annotated rows in this Palestinian subset as synthetic. They are not human phonetic annotation and do not establish acoustic truth. The dataset source is Levanti, revision ae684866be5ba6bdc23bc0bb99f755cae42b9680, CC BY-SA 4.0; see THIRD_PARTY_NOTICES.md.

## Experiment

Script: scripts/train-levanti-hebrew-diacritizer.cjs.

Input: unvocalized Arabic character context, optionally augmented with the Arabic vowel mark already attached to the same letter. Target: Hebrew niqqud class. A separate parallel experiment predicts the Arabic vowel-mark class itself.

- 113,707 aligned sentences; 1,372,824 aligned tokens.
- 5,830,521 character samples.
- Split by normalized Arabic word type: 64,349 training word types and 16,209 held-out word types.
- 4,552,900 training character samples; 1,277,621 test samples.
- No normalized Arabic word spelling is shared between train and test.
- Character-level Naive Bayes; no morphology features and no external model weights.

### Held-out results

| Target and input | Accuracy | Macro F1 | Marked-class F1 |
|---|---:|---:|---:|
| Hebrew niqqud, per-letter baseline | 50.88% | — | — |
| Hebrew niqqud, Arabic spelling context | 74.98% | 0.6673 | 0.6597 |
| Hebrew niqqud, Arabic vowel mark only | 93.50% | 0.6648 | 0.8931 |
| Hebrew niqqud, context + Arabic vowel mark | **97.34%** | **0.9378** | **0.9565** |
| Arabic haraka, per-letter baseline | 51.32% | — | — |
| Arabic haraka, Arabic spelling context | 75.29% | 0.4911 | 0.6657 |

The strong result with Arabic vowel marks as input is expected in part: the generated Arabic and Hebrew tiers are aligned representations of the same synthetic material. It measures how well one generated orthographic tier predicts another, not how well the model recovers real speech. The context-only Hebrew model is the more relevant measure of what can be inferred from unvocalized spelling alone.

### Class-level result with Arabic mark + context

| Hebrew target | Test support | F1 |
|---|---:|---:|
| Sheva (0) | 144,416 | 0.9999 |
| Pataḥ (a) | 328,486 | 0.9873 |
| Ḥiriq (i) | 152,557 | 0.9201 |
| No mark (_) | 501,088 | 0.9995 |
| Ḥolam (o) | 38,652 | 0.9702 |
| Tsere (e) | 44,279 | 0.7049 |
| Qubuts (u) | 68,143 | 0.9824 |

Tsere remains the difficult class. The context-plus-mark model improves its F1 from 0.4983 (context alone) to 0.7049. This suggests that the source Arabic mark is useful, but the surrounding letters are needed to resolve when kasra corresponds to /i/ versus /e/.

## Interpretation for AynAyn

1. The Hebrew tier is valuable as a phonetic supervision layer because it distinguishes /e/ and /o/, which Arabic harakat do not encode as separate short-vowel marks.
2. Do not treat the Hebrew spelling as a new Arabic diacritic inventory. It is a more detailed phonetic target representation.
3. A future dialect pipeline can use an Arabic vocalizer's output as a prior, then predict a dialect-specific vowel-quality layer (including /e/ and /o/) using context. If the final output is Arabic script, the dialect-specific qualities must be mapped back to the available Arabic orthography without pretending that kasra and /e/ are phonologically identical.
4. The result does not validate direct use of Levanti-generated labels for production. It needs independent Palestinian speech data or careful human review.
5. SHAMS remains a separate evaluation source. This Levanti experiment does not claim cross-corpus validation: the current SHAMS aligned subset does not provide this Hebrew tier.

## Reproduction

    node --check scripts/train-levanti-hebrew-diacritizer.cjs
    node scripts/train-levanti-hebrew-diacritizer.cjs

The script reads local ignored build/aligned.jsonl and writes aggregate results and model parameters under ignored build/. No Levanti rows, word alignments or trained model weights are distributed in the repository.
