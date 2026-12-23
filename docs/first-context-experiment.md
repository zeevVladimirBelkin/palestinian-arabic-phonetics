# First Levanti contextual experiment (2026-12-22)

Analyzed all 113,780 annotated Palestinian sentences (all synthetic). Out of 1,378,671 Arabic tokens, 1,377,709 were in equal-token-count sentences. 1,372,824 passed the positional Arabic/Hebrew grapheme mapping and Latin/Hebrew non-a vowel audit (99.58% of all tokens). 4,885 pairs failed strict grapheme mapping; 73 sentences failed the token count gate. No paired token failed the e/i/u/o sequence audit. High agreement is evidence of shared encoding, not independent human annotations. Tokenization is script-run based and rejects mismatched counts, not a gold word alignment.

## Vowel quality

| Arabic point | Next letter | Target change | Count / total | Percentage |
|---|---|---|---:|---:|
| kasra | not potential mater | e | 259066 / 681850 | 37.99 |
| kasra | potential mater | e | 23142 / 365956 | 6.32 |
| damma | not potential mater | o | 59592 / 202190 | 29.47 |
| damma | potential mater | o | 18576 / 133548 | 13.91 |

These are orthographic point/mark correspondences, not sound frequencies or evidence of vowel length. Many cases concentrate in repeated lexical patterns (including the -h environment). The strict alignment does not support general hamza deletion, consonant substitutions or syllable-level reduction, and cannot distinguish true matres from glides without additional analysis. The synthetic corpus is not representative speech.

## External evaluation

Run from root: node --experimental-vm-modules scripts/evaluate-context.cjs. Requires the existing sibling levanti and AynAyn extension worktrees. It uses the prior benchmark normalization, unchanged current resolver, pointed SHAMS and existing recording-disjoint split. Candidate contexts require >=30 occurrences and >=90% target proportion, and exclude a potential following mater. The experiment replaces only matching short output vowels where explicit source points and output vowel sequence have compatible counts/qualities. This is an exploratory output-space trial, not a production resolver patch; it does not test Hebrew changes or unpointed MSA. SHAMS was already used in previous research and is not a pristine holdout.

| Experiment | Split | Changed words | Strict CER | Strict WER | Neutral CER | Neutral WER |
|---|---|---:|---:|---:|---:|---:|
| Current resolver | dev | 0 | 13.58 | 55.85 | 11.95 | 50.29 |
| All 627 contexts | dev | 83 | 13.92 | 57.46 | 12.28 | 51.90 |
| Current resolver | holdout | 0 | 14.68 | 61.49 | 12.56 | 55.32 |
| All 627 contexts | holdout | 53 | 15.33 | 63.55 | 13.22 | 57.29 |
| i→e only | dev | 59 | 13.90 | 57.46 | 12.25 | 51.90 |
| u→o only | dev | 24 | 13.61 | 55.85 | 11.97 | 50.29 |
| u→o before final ه | dev | 24 | 13.61 | 55.85 | 11.97 | 50.29 |

Follow-up families (i, u, u-before-final-h CLI arguments) were tested only on dev; no further holdout selection. All trials rejected for integration. The current baseline reproduces the previous validated benchmark exactly. Changes to scripts/data are confined to this repository, not the extension. Four alignment unit tests passed.

Next: analyze exact lexical types rather than unweighted synthetic token multiplicity, distinguish suffix morphology and matres, inspect systematic differences in annotation conventions, and obtain fresh independent recordings before evaluating another selected candidate. Do not infer that Levanti-based corrections are useless; these particular local-context projections failed.
