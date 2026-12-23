# Maknuune inventory and phonetic-supervision audit

Date: 2026-12-23. Source release: Maknuune v1.0.1. Research-only; no model has been trained or integrated from this source yet.

## Provenance and license

Maknuune is the open Palestinian Arabic lexicon by Shahd Salah Uddin Dibas, Christian Khairallah, Nizar Habash, Omar Fayez Sadi, Tariq Sairafy, Karmel Sarabta and Abrar Ardah. The downloaded archive includes its own LICENSE.txt, which identifies CC BY-SA 4.0. The TSV SHA-256 is 0c92f52340e8907f3a81cf362990ab805c3ca9ece859644c5ef52eddc14a937d.

Citation: Dibas et al. (2022), “Maknuune: A Large Open Palestinian Arabic Lexicon,” Proceedings of WANLP 2022, pp. 131–141, DOI: 10.18653/v1/2022.wanlp-1.13. Project/download page: https://sites.google.com/nyu.edu/palestine-lexicon .

CC BY-SA 4.0 permits commercial reuse, provided attribution and ShareAlike obligations are met. If we distribute an adapted dataset containing a substantial portion of this lexicon, apply CC BY-SA 4.0 (or a compatible license), retain attribution and indicate changes. Do not assume that the legal treatment of trained model weights is automatically identical; assess separately before publishing weights.

## Local inventory

The downloaded maknuune-v1.0.1.tsv has 36,302 records, 16,821 unique lemmas, 3,704 distinct root strings in this exact release, and 34,617 unique NFC-normalized form strings. There are 3,543 entries tagged PHRASE (9.76%); 3,334 form strings contain whitespace. 18,140 entries contain an example-usage field.

Every record has a CAPHI++ transcription. 36,133 records (99.53%) contain at least one Arabic diacritic, but this does not mean every letter is vocalized: only 60.32% of Arabic base-letter positions in the FORM field carry a vowel or sukun mark in this extraction. Observed mark counts are:

| Mark | Count |
|---|---:|
| Fatha | 48,858 |
| Kasra | 30,089 |
| Damma | 6,397 |
| Sukun | 22,323 |
| Shadda | 11,285 |
| Tanwin fath | 18 |
| Tanwin kasr | 1 |
| Tanwin damm | 0 |
| Dagger alif | 2 |

The lexicon therefore supplies extensive, but not fully complete, orthographic vocalization. Tanwin is effectively absent, consistent with its dialectal nature.

## CAPHI++ is the key extra signal

FORM is the Arabic-script form, FORM_BW is its Buckwalter-style orthographic transliteration, and CAPHI++ is a phonological transcription. CAPHI means Camel Phonetic Inventory; it is inspired by IPA and ARPABET but deliberately uses keyboard-accessible symbols. It is not literal IPA.

The release contains the following vowel-phone token counts:

| Short vowel | Count | Long vowel | Count |
|---|---:|---|---:|
| a | 41,072 | aa | 9,075 |
| i | 28,594 | ii | 2,745 |
| u | 4,819 | uu | 1,964 |
| e | 2,848 | ee | 776 |
| o | 742 | oo | 764 |

This is important for the dialect model: CAPHI++ explicitly represents /e/ and /o/, and their long counterparts /ee/ and /oo/. Arabic short-vowel marks alone cannot encode this distinction. CAPHI++ can therefore supervise a phonological layer that is richer than ordinary Arabic harakat.

However, 8,121 entries contain an uppercase CAPHI++ cover symbol. These symbols deliberately collapse different realizations across Palestinian subdialects: for example, Q covers /q/, /k/, /2/ and /g/, while K covers /k/ and /tsh/. The paper explicitly says that the lexicon aims to cover Palestinian subdialects and does not claim to represent their full breadth. For an Israeli urban target, a cover symbol must not be treated as one precise local pronunciation. Preserve it as an ambiguity/set of alternatives or exclude it from a region-specific target until the source variety is known.

## Geographic and annotation limitations

The paper states that this initial lexicon phase focuses on West Bank subdialects, with urban, rural and Bedouin diversity. In the downloaded TSV, the SOURCE field is populated for only 830 of 36,302 records (58 distinct strings). These include West Bank localities and a small number of Israeli locations such as Yafa, Kafr Qasim, Nazareth, Acre and Galilee. This is useful metadata, but far too sparse to claim that the lexicon is an Israeli-Palestinian corpus or to train a reliable Israeli regional classifier.

Three annotator names occur. One annotator accounts for 35,042 records, while the other two account for 635 and 625. This should be considered when designing validation: the entries are not a balanced multi-annotator speech corpus.

There are 300 normalized forms with more than one CAPHI++ transcription and 964 forms with more than one analysis. These are not necessarily errors: some reflect subdialect variants, multiple POS analyses or context-specific entries. Do not collapse them by keeping the first row.

## Lexical overlap with existing local research data

A simple NFC/diacritic-stripped exact-token comparison (no stemming, clitic segmentation or fuzzy matching) gives the following coverage against the local files:

| Partition | Token occurrences | Unique types | Types found in Maknuune single-word forms | Token coverage |
|---|---:|---:|---:|---:|
| Levanti aligned Palestinian subset | 1,372,824 | 80,558 | 8,691 (10.79%) | 42.12% |
| SHAMS development partition | 6,321 | 471 | 169 (35.88%) | 31.06% |
| SHAMS holdout partition | 3,588 | 320 | 111 (34.69%) | 30.74% |

Maknuune contributes 24,857 distinct single-word forms after this normalization; the remaining forms are phrases or other multiword entries. These overlap figures measure exact lexical coverage only, not pronunciation accuracy or dialectal equivalence. They are not a reason to add SHAMS holdout material to training or tune against it.

## Recommended use in AynAyn research

1. Use Maknuune as a lexicon-level source for Palestinian word forms, roots, lemmas, POS/features and phonological supervision.
2. Treat Arabic diacritics as partially vocalized orthographic labels, not complete phonetic ground truth.
3. Treat CAPHI++ as a phonological target separate from Arabic harakat. In particular, retain /e/, /o/, /ee/ and /oo/ instead of mapping them prematurely to kasra/damma or to a single generic vowel.
4. Keep uppercase cover symbols as sets/ambiguous targets. Do not let their pooled subdialect realizations silently become the target dialect's pronunciation.
5. Keep phrase entries separate from word-level training and split by lemma/form family to prevent leakage between inflectional variants.
6. Use the sparse SOURCE field only as positive provenance where present. Missing source is unknown, not evidence for a default region.
7. Compare against Levanti and SHAMS only after normalization and duplicate/lemma-family controls. Keep SHAMS holdout out of training and tuning.

The next technical step should be a grapheme-to-CAPHI alignment audit on single-word entries, stratified by POS and CAPHI cover-symbol presence. Only high-confidence alignments should become per-character phonetic supervision. The current audit is aggregate-only and does not export lexicon entries or examples.

## Reproduction

    python scripts/analyze-maknuune.py
    python -m unittest discover -s tests

The raw TSV and downloaded ZIP remain local and are ignored by Git. The upstream license file is retained beside the extracted TSV.
