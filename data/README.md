# Research data inventory

## Levanti-derived aggregates

See the original Levanti attribution and scope below. alignment-summary.json and context-counts.json are aggregate-only adaptations of the Palestinian subset. They are not raw source rows.

Attribution: Guy Mor-Lan, Levanti, https://huggingface.co/datasets/guymorlan/levanti (revision ae684866be5ba6bdc23bc0bb99f755cae42b9680), licensed CC BY-SA 4.0. Adaptation by the Palestinian Arabic phonetics project: selected rows, normalized, aligned and aggregated. See LICENSE and ../THIRD_PARTY_NOTICES.md.

- alignment-summary.json: input provenance, rejection counters, vowel-mark transitions, frequent changed forms.
- context-counts.json: context tuple [Arabic vowel, position, current letter, previous letter, next letter, possible mater status, gemination status] and Hebrew mark counts. # denotes word boundary, _ no mark, 0 sheva/sukun. Hebrew a/e/i/o/u are written mark categories. Context counts are not calibrated probabilities of real speech.

Strict alignment is deliberately incomplete. No SHAMS-derived text is included. The Latin and Hebrew tiers are correlated pseudo-labels.

## Maknuune source data

Maknuune v1.0.1 was downloaded separately and extracted locally to maknuune-v1.0.1/. Its upstream LICENSE.txt is preserved beside the TSV. The TSV and original ZIP are excluded from Git; do not redistribute them without retaining all CC BY-SA 4.0 attribution and ShareAlike notices.

Attribution: Shahd Salah Uddin Dibas, Christian Khairallah, Nizar Habash, Omar Fayez Sadi, Tariq Sairafy, Karmel Sarabta and Abrar Ardah, “Maknuune: A Large Open Palestinian Arabic Lexicon,” WANLP 2022, DOI 10.18653/v1/2022.wanlp-1.13. https://sites.google.com/nyu.edu/palestine-lexicon . License: CC BY-SA 4.0.

The aggregate-only inventory and CAPHI++ audit are documented in ../docs/maknuune-analysis.md and reproduced by ../scripts/analyze-maknuune.py. No source entries or example sentences are copied into that report.
