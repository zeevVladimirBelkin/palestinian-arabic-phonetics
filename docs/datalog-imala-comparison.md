# SHAMS comparison after the feminine imala fix

Paired run of `0b957c4` and `195330a` on the existing SHAMS Palestinian/Urban split. Dev has 153 segments and retrospective Holdout has 77. Speaker independence has not been established. The split was used for evaluation.

The [Rawi benchmark](../scripts/benchmark-palestinian-rawi-modes.cjs) used the same local corpus, split, Rawi model and vocabulary, and cached Levanti predictions described in the [previous protocol](datalog-rawi-modes-2026-12-24.md). The run read changed source modules from each Git revision and redirected the aggregate JSON output. Both revisions required raising the Datalog engine's proof limit to 4096 in memory. For the older revision the benchmark counts Rawi-derived marks under its historical statistical provenance label. All 230 segments were retained.

Results are CER / WER / VER in percent. Lower is better.

| Condition | Dev before → after | Holdout before → after |
| --- | --- | --- |
| Statistical only | 34.74 / 89.27 / 64.61 → 34.19 / 88.88 / 64.25 | 35.58 / 91.68 / 61.71 → 35.19 / 91.34 / 61.63 |
| Balanced | 33.17 / 84.20 / 56.53 → 32.73 / 84.10 / 56.06 | 34.75 / 88.85 / 55.88 → 34.55 / 88.51 / 55.65 |
| Higher coverage | 33.80 / 81.80 / 52.80 → 33.39 / 81.56 / 51.81 | 34.43 / 87.05 / 51.03 → 34.14 / 86.71 / 50.29 |
| Human dialect pointing | 14.15 / 57.66 / 19.87 → 14.08 / 57.56 / 19.66 | 15.00 / 62.18 / 19.69 → 15.09 / 62.18 / 19.92 |

Aggregate results including controls, input hashes, and mark provenance are available for [Dev before](../results/imala-0b957c4-dev-cap4096.json), [Dev after](../results/imala-195330a-dev-cap4096.json), [Holdout before](../results/imala-0b957c4-holdout-cap4096.json), and [Holdout after](../results/imala-195330a-holdout-cap4096.json).
