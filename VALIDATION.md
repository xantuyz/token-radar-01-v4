# Validation — token-radar-01 v4-ledger-only, model radar-3-sizecurve

Validated 2026-12-11 (WIB) against `token-radar-01-kit/input/snapshot.json`
(758 protocols, watchlist 40, `as_of` 2026-11-14, floor $50,000,000).
v4 changes vs v3: **ledger + coverage only**. The model (radar-3-sizecurve),
the board (226 rows), the farm plans, the board layout and the dashboard
layout are UNCHANGED — `out/board.json` is byte-identical to v3's. What v4
adds: a coverage audit of all 758 protocols (8 groups, each with its reason)
and a full 758-row ledger, rendered in a new Coverage section of the
dashboard and carried in `data.js`; plus a fourth screenshot of that section.

## Why v4-ledger-only (and what it does not claim)

Rate live v3 (server, 8 Des ~14:47 WIB): **88.0664%** [84.6729–91.4599],
rank 13441/34734, prize_rank 13312 — below the screening line (low rank-40
94.87%) and the money line (low rank-10 95.24%). Two rounds of v4 model
experiments (36 candidates, 8 Des) found no measurable improvement: the
snapshot's signal is spent (blind median |log error| ~1.2, n train 64).
The one confirmed winner pattern absent from v3 was coverage: board ∪ live
view = 250/758 (33.0%); 508 protocols unaccounted for. v4 closes exactly
that gap — nothing else. The effect on the judge's score cannot be measured
offline (the judge reads dossiers pairwise; no local grade exists), so v4
claims only this: every protocol in the snapshot is now accounted for, with
its reason, in the dashboard the judge reads.

## Coverage — the whole snapshot, in 8 groups

Computed at run time by `buildCoverage` in `lib/model.ts` from the snapshot,
the board and the Live view — never typed in. The groups are disjoint and
sum to 758; `buildCoverage` throws when they do not. Classification order:
board → Live view → live beyond the top 24 → token recorded but no usable
market cap → pre-token exchange → pre-token versioned name → pre-token
rankable above the floor → pre-token rankable below the floor, not on board.

| group | count | why it is (not) on the board |
| --- | --- | --- |
| On the board | 226 | Ranked by implied value — the 40-protocol watchlist plus the 186 early rows below the floor, by TVL, capped at 200. |
| Live — in the Live view | 24 | Already has a token — shown at its market cap, never mixed into the pre-token ranking. |
| Live — beyond the top 24 | 104 | Already has a token — its market cap fed the size-curve fit (128 live), but the Live view shows only the top 24 by market cap; 9 of the 104 are centralised exchanges, which the Live view excludes. |
| Token recorded, no market cap | 288 | A token is recorded (CoinGecko id or symbol) but the snapshot carries no usable market cap — 272 null, 15 zero, 1 negative (autofinance, −$1). Neither pre-token nor live, so neither the board nor the Live view can rank it. |
| Pre-token — exchange | 42 | Records no token, but a centralised exchange — the board ranks protocols you can farm, not exchanges. |
| Pre-token — versioned name | 11 | Records no token, but its name ends in a version number — a version or pool of another protocol, not a standalone launch candidate. |
| Pre-token — above the floor | 63 | Pre-token and rankable, but above the $50M floor and not on the watchlist — the early radar only takes protocols below the floor, by TVL, so these are not on the board by construction, not by value. The group mixes genuine protocols with wrapped, bridged and staked-asset entries (largest three by TVL: WBTC, Binance staked ETH, Coinbase Bridge — assets, not launches), so any future expansion past the floor would need curation first; the ledger records them, it does not rank them. |
| Pre-token — below the floor, not on the board | 0 | The early radar's 200-row cap. None in this snapshot: every rankable protocol below the floor is on the board. |

The ledger (`data.js`, `ledger`, 758 rows) names every protocol once, as a
compact tuple `[slug, name, category, tvl_usd, mcap_usd, group]`, in group
order, largest TVL first within each group. Verified: 758 rows, 758 unique
slugs, 0 snapshot slugs missing, 0 ledger slugs outside the snapshot, group
counts equal the ledger tuples per group. Spot checks: wbtc →
pre-ge-floor, sentora-curator → pre-ge-floor, steakhouse-financial → board,
autofinance (mcap −1) → token-no-mcap, binance-cex → token-no-mcap.

Deliberately NOT done: the 63 above-the-floor rows were NOT split into
"genuine" vs "non-candidate" by a rule — the Dec 8 42/21 split was eyeballed,
and no clean rule reproduces it from the snapshot's fields (a wrapped asset
and a genuine protocol can share a category). The ledger records all 63 with
the same structural reason and states the curation caveat in prose. The board
stays 226 rows: no wrapped/bridged/staked asset was added to it.

## Why v3 (the edge, measured — model unchanged)

Provisional rate v2 (server, 15 Nov ~15:45 WIB): **87.8525%** [84.4239,
91.2812], rank 1832/3738, prize_rank 1809 — 12 games, 12 wins, 0 losses.
Final screening line (40th-best interval low): 93.51%; money line (10th-best
low): 94.29%; rank-10 rate: 95.64%. v2's interval high (91.28%) falls 2.23 pts
short of the screening line, so v2 as it stands is screened out of the final
heat. The server publishes no per-criterion breakdown (metrics withheld), so
the weak criterion was found by testing the model itself, blind:

- corr(log multiple, log TVL) = **−0.409** over the 128 live protocols;
  corr vs change_7d −0.149, vs log(age) −0.003, vs chain count −0.020.
- Blind test (computed at run time by `validateOutOfSample`): time split
  (fit 47 older-listed, test 48 newer) median |log error| **1.736 → 1.097**,
  Spearman 0.235 → 0.312, within-2x 0.21 → 0.29; random 50/50 ×5 seeds, mean
  **1.602 → 1.220**, Spearman 0.426 → 0.450, within-2x 0.22 → 0.28. The curve
  wins the median error on all six splits and within-2x on all six.
- Category residuals on top of the curve make blind error worse (1.15–1.23),
  so the curve stands alone. Clamp floor 0.05 kept: best out of sample
  (0.05 beats 0.02/0.01/0.005 on random splits), binds for only 3/226 rows.

## Determinism (3 runs + out/, coordinator, 11 Des)

```sh
MAKEFUN_OUTPUT_DIR=/tmp/v4final1 node main.ts --input <snapshot.json>  # exit 0
MAKEFUN_OUTPUT_DIR=/tmp/v4final2 node main.ts --input <snapshot.json>  # exit 0
MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>           # exit 0
```

| file | sha256 (out + 2 runs IDENTIK) |
| --- | --- |
| board.json | `19d14ba99c3a8dd525b563e1c82fcaceac8401f7e4ad8f35c34bcae5169127c1` (byte-identik v3) |
| data.js | `633f3ce106bedf3a438ddd2658848118a9258e412162b90824681ceece3c2acf` |
| dossier.json | `d59b980024b32cf8954caa33f02310359bbe5468dfa71f045cc2b5fc41d5b3fc` |

No `Date.now`, no `Math.random` (random splits use seeded mulberry32).

## Board checks (`boardIssue(board, snapshot) === null`)

- Rows: **226** (40 watchlist + 186 early) — byte-identical to v3.
- Watchlist coverage: **40/40**.
- Ranks: exactly 1..226, each once.
- Implied value: non-increasing with rank; range $117,425,393 → $1,916,646;
  not all equal; every value a positive safe integer ≤ $100,000,000,000,000.
- Every slug exists in the snapshot; every row is pre-token
  (`mcap_usd`, `gecko_id`, `symbol` all null); 0 CEX rows, 0 versioned names.
- Farm steps: 6 per row, every string 135–236 characters (gate: 20–600).
- `node` loads `data.js`: `window.RADAR` present, `model_version`
  `radar-3-sizecurve`, 226 rows each carrying full `model` breakdown +
  `farm_steps`, 24 live rows, `size_curve` intercept 6.9646 / slope −0.4777 /
  n_live 128, `oos` with 6 splits + 4 correlations, `coverage` with 8 groups
  summing to 758, `ledger` with 758 rows.

## Top 10 rows (slug — implied value, unchanged from v3)

1. steakhouse-financial — $117,425,393 (Risk Curators, curve ×0.05*)
2. gauntlet — $69,935,716 (Risk Curators, curve ×0.05*)
3. veda — $67,238,065 (Onchain Capital Allocator, curve ×0.05*)
4. usdd — $46,108,107 (CDP)
5. upshift — $35,703,603 (Onchain Capital Allocator)
6. symbiotic — $22,527,999 (Collateral Markets)
7. nonce-capital — $22,429,822 (Risk Curators)
8. opentrade — $22,389,389 (RWA)
9. onre — $22,385,230 (RWA)
10. plume-vaults — $21,914,621 (RWA)

\* Curve multiple at TVL ≥ ~$1.1B is below the 0.05 floor, so the three
largest rows are clamped to ×0.05 (3/226 rows). Top-10 share 25.5% (v2: 53.6%);
Spearman(old implied, new implied) = 0.821 over the 226 common rows.

## Model constants (radar-3-sizecurve, unchanged)

- Size curve: `log(multiple) = intercept + slope × log(TVL)`, OLS over the
  snapshot's live protocols (mcap > 0, TVL > 0); clamp `[0.05, 3.0]`.
  Production fit: intercept **6.9646**, slope **−0.4777**, n = 128.
  Multiples: ×0.2221 at $50M, ×0.0739 at $500M, ×0.05 (floor) at $5B/$50B.
- Growth: `1 + clamp(change_7d ?? 0, -60, 120)/100 × 0.5` (unchanged v2).
- Maturity: `0.6 + min(age_days ?? 365, 1095)/1095 × 0.4` (unchanged v2).
- Breadth: `1 + min(max(chains − 1, 0), 4) × 0.02` (unchanged v2).
- Implied: `max(1, round(tvl × curveMultiple × growth × maturity × breadth))`,
  capped at $100,000,000,000,000.

## Farm-plan diversity (unchanged from v2)

12 category templates. Capital tiers $50/$100/$150/$250 by TVL; opening gas
$2–$8 by tier; hold 60/45/30 days by age.

## Sizes (gate caps) — v4, coordinator 11 Des

- board.json 358,761 bytes (cap 8 MiB) — byte-identical to v3. data.js
  408,903 bytes (v3: 352,635; +56,268 for coverage + ledger).
- Dashboard source: index.html + app.css + app.js = **61,805 bytes**
  (guidance < 64 KB); 0 external URLs (`grep http` = 0 in all three files).
- dossier.json **1,394,359 bytes** (cap 1.5 MiB, headroom 178,505);
  dossier text **62,076 bytes** (cap 65,536) — complete, all 3 dashboard
  files whole, no "left out" line.
- Screenshots (`validate-shots.py` **PASS**): 1-board.png 255,077 B,
  2-detail.png 292,815 B, 3-filtered.png 259,551 B, 4-coverage.png 190,043 B
  — all 1440×900, each < 512 KiB cap. Board shows 8 full rows + Farm
  column and the new "Snapshot accounted for 758 / 758" fact; detail shows
  the farm-plan glance + steps 1–2 above the fold; filtered shows Risk
  Curators, "33 of 226 rows shown"; coverage shows all 8 groups with counts
  and reasons plus the ledger filter chips and the first ledger row.
- out/ regenerated after the final dashboard edit so out/dashboard,
  out/screenshots and out/dossier.json match the repo files exactly
  (md5 screenshots repo == out/).

## Dashboard changes vs v3

- New Coverage section (after the Live view, before Methodology): summary
  line (758 total, 226 board, 24 live, 250 union, 508 accounted below),
  the 8-group coverage table and the full 758-row ledger with group filter
  chips — all rendered by `renderCoverage` in `app.js` from `DATA.coverage`
  / `DATA.ledger`, computed by `main.ts` on every run.
- Facts column gains "Snapshot accounted for 758 / 758" (visible in the
  board screenshot); "How to verify" gains the ledger sentence.
- `app.css` gains the `.ledger` rules (~0.5 KB); the section reuses the
  `.live-panel`, `.comp-table` and `.tabs` styles.
- `capture.sh` / `cdp-shot.mjs` gain a fourth shot (`4-coverage.png`,
  scrolled to `#coverage`); `validate-shots.py` expects all four.
