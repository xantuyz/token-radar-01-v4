[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/xantuyz/token-radar-01-v4/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/xantuyz/token-radar-01-v4/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

# Token Radar — radar-3-sizecurve

A token launch radar for make.fun's `token-radar-01` bounty. It reads the sealed
DefiLlama snapshot (`snapshot.json`: 758 protocols, watchlist of 40), ranks every
pre-token protocol by an implied launch value, and writes a static dashboard that
shows the board, a detail view per protocol, and a concrete farm plan for each one.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../token-radar-01-kit/input/snapshot.json
```

Node 22.18+ (standard library only, no install step). The program writes
`out/board.json` (the ranked board), `out/data.js` (the dashboard's full dataset),
copies `dashboard/` and `screenshots/` to `out/`, and writes `out/dossier.json`
with `buildDossier` from `vendor/makefun-board.ts`. Runs are deterministic: two
runs on the same snapshot write byte-identical outputs.

## The model (radar-3-sizecurve)

Comparables-based, derived from the snapshot's own figures — no protocol name is
ever special-cased. v3 replaces v2's category-median multiple with a size curve:
over the snapshot's 128 live protocols, a token's `mcap/TVL` multiple falls as
the protocol gets bigger (corr(log multiple, log TVL) = −0.409), while category
adds nothing once size is accounted for.

- **Size curve**: `log(multiple) = 6.9646 + (−0.4777) × log(tvl_usd)`, ordinary
  least squares over the live (token-trading) protocols. Multiple clamped to
  `[0.05, 3.0]` — ×0.2221 at $50M TVL, ×0.0739 at $500M, ×0.05 (floor) at $5B
  and above.
- **Growth**: `1 + clamp(change_7d ?? 0, -60, 120) / 100 × 0.5`.
- **Maturity**: `0.6 + min(age_days ?? 365, 1095) / 1095 × 0.4` (age = `as_of`
  minus `listed_at`).
- **Breadth**: `1 + min(max(chains − 1, 0), 4) × 0.02`.
- **Implied value**: `max(1, round(tvl × curveMultiple × growth × maturity
  × breadth))`, capped at $100,000,000,000,000.

**Tested blind.** `validateOutOfSample` in `lib/model.ts` recomputes the check
from the snapshot on every run: one time split (fit the 47 older-listed live
protocols, test the 48 newer) plus five seeded 50/50 random splits, each scored
for the v2 category-median model and the size curve. Median |log error|:
time split 1.736 → 1.097, random splits mean 1.602 → 1.220; within-2x share:
0.21 → 0.29 (time), 0.22 → 0.28 (random mean). The curve wins the median
error on all six splits.

## The board

- All 40 watchlist protocols are covered, plus the rankable pre-token protocols
  below the $50M floor (pre-token, not a CEX, name not ending in a version
  marker), by TVL — 186 of them on this snapshot, so 226 rows in total.
- Ranks 1..N, implied value non-increasing with rank, ties broken by slug.
- 24 live-token protocols are set aside in a separate Live view, shown at market
  cap (a fact, not a model).

## Coverage (v4-ledger-only)

v4 adds no model change: the board above is byte-identical to v3's. What it
adds is the audit of the whole snapshot — 758 protocols in 8 groups, each
with its reason, plus a full 758-row ledger (`data.js`, `ledger`), rendered
in the dashboard's Coverage section:

- On the board 226 · Live in the Live view 24 · Live beyond the top 24: 104
  (their market caps fed the size-curve fit) · Token recorded but no usable
  market cap: 288 (272 null, 15 zero, 1 negative) · Pre-token exchange: 42 ·
  Pre-token versioned name: 11 · Pre-token above the $50M floor: 63 (rankable
  but not on the watchlist; the early radar only takes below-floor protocols)
  · Pre-token below the floor, not on the board: 0.
- The 63 above the floor are recorded, not ranked: the group mixes genuine
  protocols with wrapped/bridged/staked assets, so any future expansion past
  the floor would need curation first. No such asset was added to the board.

## Farm plans

Six steps per protocol, from its category, chains, TVL and age only. Twelve
category templates (lending/CDP, DEX/AMM, perps/derivatives, bridge,
staking/restaking, RWA, stablecoin, prediction, curator/vault, insurance,
yield, default) each with its own opening position, weekly action and claim
check. Capital tiers $50/$100/$150/$250 by TVL, gas $2–$8, hold 60/45/30 days
by age.

## Files

- `main.ts` — entry point: read snapshot, build board, write outputs.
- `lib/model.ts` — the model: snapshot parsing, size curve, blind test,
  implied value, farm plans, board building, coverage audit + ledger,
  gate checks, `data.js` writer.
- `vendor/makefun-board.ts` — the kit's dossier library, verbatim.
- `dashboard/` — the static page (no network, reads `data.js`).
- `screenshots/` — board, detail, filtered and coverage views of the dashboard.
- `VALIDATION.md` — the validation report for this build (v4-ledger-only).
