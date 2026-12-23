# ONNX Runtime Web prototype

The General Palestinian phonetics checkpoint is exported as a small, dynamic-shape ONNX model. This research-only browser adapter validates inference and the preprocessing contract without changing the AynAyn WebExtension or its current Arabic tashkīl pipeline.

## Artifacts

- build/general-palestinian-phonetics.onnx — FP32 model, 854,324 bytes.
- build/general-palestinian-onnx.json — export and PyTorch/ONNX parity report.
- build/neural-tensors-meta.json — training vocabulary and label IDs.
- prototype/palestinian-phonetics.js — batched browser adapter.

The adapter consumes one or more Arabic words that already contain at least one vowel-bearing haraka per word. It encodes each grapheme as [letter_id, orthographic_mark_id, shadda_flag] and returns probability distributions for vowel quality, vowel length and grapheme realization. It does not rewrite Arabic text. A word with no vowel-bearing input mark returns null instead of generating unsupported predictions.

## Runtime and browser verification

AynAyn already bundles ONNX Runtime Web 1.31.1 under web_extension/src/onnxruntime, including its MIT license and upstream third-party notices. The prototype reuses that exact runtime; no npm dependency or WebExtension change is needed. The existing extension CSP already permits WASM execution and same-origin workers. The existing Rawi worker configures one WASM thread and an explicit wasmPaths directory.

The browser test used Chromium 150 with a disposable profile and loaded only the unpacked dist/chrome extension. The test page itself was served from localhost, not from the extension origin, so this validates the exact bundled runtime and model adapter but is not yet a final extension-origin/CSP integration test. The page was not cross-origin isolated; the runtime was configured for one thread.

Results:

- Model and metadata load: approximately 0.54 s.
- Batched inference for 512 Rawi candidate words: 0.375 s, approximately 0.73 ms per word (about 1,366 words/s).
- Dynamic batch and sequence dimensions work; tested words were up to 10 graphemes in the Rawi-candidate fixture.
- No out-of-vocabulary letters in the SHAMS fixture.
- Preprocessing matched the Python encoder for every tested word.
- All three predicted class heads matched ONNX Runtime Python exactly; probability distributions were normalized.
- Fully unvocalized input is rejected by the adapter.

The raw WASM binary is 14,848,852 bytes (about 3.79 MB gzip), but it is already present in the extension. The additional FP32 model is 854,324 bytes (about 787 KB gzip).

## Evaluation after Rawi

The model is not a standalone diacritizer. On completely unvocalized SHAMS input it predicts almost exclusively no vowel (VER 100%). It needs a pointed candidate as input.

A more relevant experiment used the existing Rawi INT8 model to generate candidate harakāt from unvocalized SHAMS words, then passed those candidates through the new phonetic classifier. Vowel Error Rate (VER) measures edit distance between predicted and reference vowel sequences; lower is better.

| Split | Words | Rawi alone | Rawi + phonetic classifier |
| --- | ---: | ---: | ---: |
| SHAMS dev | 1,180 | 63.75% | 61.65% |
| SHAMS holdout | 693 | 59.29% | 58.42% |

Exact predicted-vowel-count matches also increased from 411 to 425 words on dev and from 209 to 217 on holdout. A paired word bootstrap (20,000 replicates) estimates a +2.11 percentage-point dev improvement (95% CI: +1.18 to +3.05; 80 words improved, 33 regressed) and a +0.87-point holdout improvement (95% CI: -0.21 to +1.95; 35 improved, 23 regressed). The holdout interval includes zero, so the external improvement is not yet statistically conclusive. The model was selected using development data; the holdout result was not used for tuning.

This is a promising development result and a positive but uncertain holdout point estimate in the raw Rawi candidate path. It does not yet demonstrate an improvement over the complete AynAyn Balanced pipeline, which also applies lexical, statistical and syntactic filters.

## Integration constraints

1. Run this model as a phonetic-correction stage after AynAyn's existing three-stage vocalization. Rawi remains optional upstream; the correction stage must not replace the MSA or hybrid resolver.
2. Feed it the resolver's pointed candidate, whether produced with Rawi or without it, not the original unvocalized text. If a word has no vowel-bearing marks, leave the existing result unchanged.
3. Return phonetic annotations to AynAyn's existing token-generation stage. Do not encode Hebrew or Latin characters inside the model; the existing representation encoders remain responsible for Hebrew (default) and Latin output.
4. Keep the Arabic article and tāʾ marbūṭa policies deterministic; the model's realization head is not sufficiently reliable for those cases.
5. Treat e and o as phonetic labels, not direct Arabic harakāt. Their rendering needs a separately evaluated dialect orthography policy.
6. Use vowel-quality output first. Length and realization remain diagnostic until their task-specific behavior is validated.
7. Preserve the original Arabic input and expose predictions/confidence before any text mutation.
8. Before integration, run the model from the actual extension-origin worker, check the current worker/CSP path, and evaluate memory use on long passages. Reuse the existing ORT runtime rather than bundling another copy.

## Reproduction

The browser harness, fixtures and temporary browser profiles are generated under ignored build/wasm-probe/. They are intentionally not part of the source distribution. See scripts/export-neural-onnx.py, scripts/prepare-onnx-runtime-metadata.py, scripts/benchmark-neural-vowels-holdout.py, scripts/benchmark-neural-after-rawi-holdout.py and scripts/bootstrap-neural-after-rawi.py.
