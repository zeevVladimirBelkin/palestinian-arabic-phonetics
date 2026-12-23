# Levanti → SHAMS zero-shot transfer

Date: 2026-12-22. Research-only; no model is integrated into AynAyn.

## Question

Do the character-context patterns learned from Levanti's Palestinian Arabic subset transfer to an independently held-out SHAMS partition? In particular, does training the model on Levanti's Hebrew niqqud tier provide a useful signal when the output must be expressed using SHAMS Arabic diacritics?

## Protocol

Script: scripts/evaluate-levanti-to-shams-transfer.cjs.

- Training source: Levanti Palestinian subset only (113,707 sentences, 1,372,824 aligned tokens, 5,830,521 character observations).
- Evaluation source: SHAMS holdout partition only (77 segments, 1,143 forms).
- No SHAMS holdout examples are used for training, calibration, feature selection or threshold selection.
- Evaluation contains 5,075 character positions. Eighteen tanwin-marked positions are excluded because tanwin is not a productive target for ordinary Palestinian dialect output.
- All Arabic letters in this SHAMS holdout subset are present in the Levanti training vocabulary (zero unseen-letter positions).
- Features are the current Arabic letter, two neighboring letters on each side, word position and word-length bucket.
- All models use the same character-level Naive Bayes prediction approach.

Three models are compared:
1. Levanti Arabic-haraka model, trained against Levanti's generated Arabic diacritics.
2. Levanti Hebrew-niqqud model, trained against the generated Hebrew tier and then mapped to SHAMS Arabic marks. This mapping is intentionally lossy: Hebrew /e/→kasra and /o/→damma; sheva→no mark because SHAMS does not annotate sukun.
3. A SHAMS in-domain reference trained on the SHAMS development partition only, evaluated on SHAMS holdout. This is a useful comparison, but its training set is much smaller than Levanti's.

## Results

| Model | Accuracy | Macro F1 | Marked-class F1 |
|---|---:|---:|---:|
| Levanti Arabic haraka → SHAMS | **77.62%** | **0.7087** | **0.6668** |
| Levanti Hebrew niqqud → mapped SHAMS marks | 77.60% | 0.7030 | 0.6652 |
| SHAMS development-only model → holdout | 74.25% | 0.6730 | 0.6559 |
| Levanti letter-only baseline | 57.71% | 0.4022 | 0.4044 |

The Levanti Arabic model exceeds the SHAMS development-only reference by 3.37 percentage points in accuracy, 0.0357 macro F1 and 0.0109 marked-class F1. A paired bootstrap resampling the 77 SHAMS segments (2,000 replicates) gives a 95% interval of +1.72 to +4.85 percentage points for the accuracy difference. The Hebrew-derived model is effectively tied with direct Arabic-haraka prediction: its accuracy is 0.02 percentage points lower, macro F1 is 0.0057 lower and marked-class F1 is 0.0016 lower.

### Per-class F1

| SHAMS target | Levanti Arabic | Levanti Hebrew mapped | SHAMS dev model |
|---|---:|---:|---:|
| Fatha | 0.6726 | 0.6693 | 0.6954 |
| Kasra | 0.6759 | 0.6850 | 0.6492 |
| Damma | 0.6127 | 0.5793 | 0.5167 |
| No mark | 0.8738 | 0.8784 | 0.8308 |

The Hebrew-derived path improves kasra F1 slightly over the direct Arabic path (0.6850 vs 0.6759), but loses on fatha and especially damma. This is not a net improvement.

## Interpretation

1. There is a promising zero-shot transfer signal: a model trained on synthetic Levanti labels performs competitively on the SHAMS holdout, and in this experiment exceeds the small SHAMS development-only reference.
2. The Hebrew tier does not improve prediction of SHAMS Arabic harakat after mapping its extra vowel distinctions back into Arabic. It should not be promoted as a better Arabic-diacritization model on this evidence.
3. The Hebrew tier may still be useful for a separate phonetic output layer that retains /e/ and /o/. SHAMS has no Hebrew/phonetic target tier here, so that hypothesis cannot be validated by this test.
4. The Levanti advantage over the SHAMS reference is not a controlled claim that Levanti is intrinsically better: the training volumes differ dramatically (millions of Levanti character observations versus 7,165 SHAMS development characters), and the holdout is small. The bootstrap interval describes variation across these 77 segments; it does not remove corpus-selection or annotation bias.
5. SHAMS holdout is external to model fitting, but this research project has previously examined SHAMS development data. Treat this as a held-out cross-corpus experiment, not a blind benchmark. SHAMS transcription labels are not independently verified acoustic ground truth.
6. All Levanti labels are synthetic, and its generated Arabic, Hebrew and Latin tiers are correlated pseudo-labels.

## Decision

Keep the Levanti Arabic model as a promising transfer baseline. Retain the Hebrew model as a candidate for a richer phonetic layer, not as a proven improvement to Arabic tashkīl. Before integration, test on a larger independently annotated Palestinian corpus, preserve speaker/source separation, and report calibration and confidence-aware coverage as well as accuracy.

