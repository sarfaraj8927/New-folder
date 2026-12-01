# Resource estimation (QRAM-aware)

Crossover ε* (QRAM) for degrees, where quantum beats classical:

| N | ε* (QRAM) | logN/N |
|---|---|---|
| 10 | 1.0000 | 3.32e-1 |
| 20 | 1.0000 | 2.16e-1 |
| 40 | 1.0000 | 1.33e-1 |
| 80 | 1.0000 | 7.90e-2 |
| 160 | 1.0000 | 4.58e-2 |
| 320 | 1.0000 | 2.60e-2 |
| 640 | 1.0000 | 1.46e-2 |
| 1280 | 1.0000 | 8.06e-3 |

Without QRAM, state prep is O(N) so total quantum cost is O(N²/ε) — never beats classical (needs ε>1).
