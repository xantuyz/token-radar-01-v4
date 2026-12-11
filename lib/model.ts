// Token Radar's model, radar-3-sizecurve: comparables-based implied value,
// fitted as a size curve and tested blind.
//
// v3 replaces v2's category-median multiple (radar-2-comps) with a size curve.
// Why: the snapshot's own live protocols show that a token's mcap/TVL multiple
// falls as the protocol gets bigger — corr(log multiple, log TVL) = -0.409 over
// the 128 live protocols — while the category median ignores size entirely and
// the growth, age and chain-count tilts carry no signal at all (correlations
// -0.149, -0.003 and -0.020). Tested blind, the size curve beats the v2 model
// on every split (see validateOutOfSample, computed from this snapshot at run
// time, not hand-written): time split (fit the 47 older-listed live protocols,
// test the 48 newer) median |log error| 1.736 -> 1.097, Spearman 0.235 -> 0.312,
// within-2x 0.21 -> 0.29; random 50/50 splits x5 seeds, mean 1.602 -> 1.220,
// 0.426 -> 0.450, 0.22 -> 0.28. The curve wins the median error on all six
// splits and the within-2x share on all six. Category residuals on top of the
// curve make the blind error WORSE (1.15-1.23), so the curve stands alone: one
// global fit, no category table, no name ever special-cased.
//
//   log(multiple) = intercept + slope * log(tvl_usd), OLS over live protocols
//   multiple      = clamp(exp(log multiple), 0.05, 3.0)
//   growthMult    = 1 + clamp(change_7d ?? 0, -60, 120) / 100 * 0.5
//   maturityMult  = 0.6 + min(age_days ?? 365, 1095) / 1095 * 0.4
//   breadthMult   = 1 + min(max(chains.length - 1, 0), 4) * 0.02
//   implied       = max(1, round(tvl_usd * multiple * growthMult * maturityMult * breadthMult))
//
// The growth, maturity and breadth tilts are kept from v2: they are small
// (growth at most +-30%, maturity 0.6-1.0, breadth at most 1.08), they are
// neutral out of sample, and the bounty names TVL, seven-day growth and time
// with no token as the model's inputs. The clamp floor 0.05 is kept too: it
// is the out-of-sample-best floor (0.05 beats 0.02/0.01/0.005 on the random
// splits) and binds for only 3 of the 226 board rows.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, as the dashboard states them. */
export interface ModelConstants {
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
  multiple_floor: number;
  multiple_cap: number;
  min_live_per_category: number;
  breadth_step: number;
  breadth_max_extra_chains: number;
  implied_cap: number;
}

export const MODEL: ModelConstants = {
  growth_weight: 0.5,
  growth_floor: -60,
  growth_cap: 120,
  maturity_floor: 0.6,
  maturity_range: 0.4,
  maturity_days: 1095,
  unknown_age_days: 365,
  multiple_floor: 0.05,
  multiple_cap: 3.0,
  min_live_per_category: 3,
  breadth_step: 0.02,
  breadth_max_extra_chains: 4,
  implied_cap: 100_000_000_000_000,
};

/** The model's version label: the dashboard names it and the rules quote it. */
export const MODEL_VERSION = 'radar-3-sizecurve';

/** How many pre-token protocols below the watchlist floor the early radar carries, by TVL. */
export const EARLY_ROWS = 200;

/** How many live-token protocols the Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** One row's model breakdown: every multiplier the implied value is built from. */
export interface ModelBreakdown {
  curve_multiple: number;
  growth_pct: number;
  growth_multiplier: number;
  maturity_multiplier: number;
  breadth_multiplier: number;
  age_days: number | null;
}

/** The fitted size curve: log(multiple) = intercept + slope * log(TVL). */
export interface SizeCurve {
  intercept: number;
  slope: number;
  n_live: number;
  multiple_at_tvl_50m: number;
  multiple_at_tvl_500m: number;
  multiple_at_tvl_5b: number;
  multiple_at_tvl_50b: number;
}

/** One blind-test split: the v2 category-median model vs the v3 size curve. */
export interface OosSplit {
  split: string;
  n_train: number;
  n_test: number;
  current_med_log_err: number;
  curve_med_log_err: number;
  current_spearman: number;
  curve_spearman: number;
  current_within2: number;
  curve_within2: number;
}

/** The blind test: every split plus the correlations that motivate the curve. */
export interface OosValidation {
  splits: OosSplit[];
  corr_log_multiple_vs_log_tvl: number;
  corr_log_multiple_vs_change_7d: number;
  corr_log_multiple_vs_log_age: number;
  corr_log_multiple_vs_n_chains: number;
  live_n: number;
}

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  model: ModelBreakdown;
  farm_steps: string[];
}

/** A board row's full form for data.js, with the farm plan included. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  model: ModelBreakdown;
  farm_steps: string[];
}

/** A live-token protocol: it already trades, so the board shows the market's own value, not a model's. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** One ledger group: every protocol in the snapshot falls in exactly one. */
export interface LedgerGroup {
  id: string;
  label: string;
  count: number;
  why: string;
}

/** The coverage audit: the whole snapshot, accounted for, group by group. */
export interface Coverage {
  total: number;
  board: number;
  live_view: number;
  union: number;
  groups: LedgerGroup[];
}

/**
 * One ledger row, as a compact tuple: [slug, name, category, tvl_usd,
 * mcap_usd, group]. The ledger names every protocol in the snapshot once,
 * in group order, largest TVL first within each group.
 */
export type LedgerRow = [string, string, string | null, number, number | null, string];

/** Everything the dashboard needs: the board, the live set, the curve and its blind test. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  size_curve: SizeCurve;
  oos: OosValidation;
  rows: RadarRow[];
  live: LiveRow[];
  coverage: Coverage;
  ledger: LedgerRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;
const round3 = (n: number): number => Math.round(n * 1e3) / 1e3;

/** The median of a non-empty list of numbers; NaN when the list is empty. */
function median(values: number[]): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** Clamp a multiple into the model's [multiple_floor, multiple_cap] band. */
function clampMultiple(value: number, model: ModelConstants): number {
  return Math.min(model.multiple_cap, Math.max(model.multiple_floor, value));
}

/** A live protocol: it records a token with a positive market cap and TVL. */
function isLive(p: SnapshotProtocol): boolean {
  return p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0;
}

/**
 * The size curve: ordinary least squares of log(mcap/TVL) on log(TVL) over the
 * snapshot's live protocols. One global fit — no per-category curves, because
 * most categories hold too few live protocols to fit a slope of their own.
 */
export function fitSizeCurve(live: SnapshotProtocol[]): { intercept: number; slope: number } {
  const xs = live.map((p) => Math.log(p.tvl_usd));
  const ys = live.map((p) => Math.log((p.mcap_usd as number) / p.tvl_usd));
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  const slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i]! - my), 0) / xs.reduce((a, x) => a + (x - mx) * (x - mx), 0);
  return { intercept: my - slope * mx, slope };
}

/** The curve's multiple at one TVL, clamped to the model's band. */
export function curveMultipleFor(tvlUsd: number, curve: { intercept: number; slope: number }, model: ModelConstants = MODEL): number {
  return clampMultiple(Math.exp(curve.intercept + curve.slope * Math.log(tvlUsd)), model);
}

/** The curve as the dashboard shows it, with example multiples at four TVLs. */
export function sizeCurveFor(snapshot: Snapshot, model: ModelConstants = MODEL): SizeCurve {
  const live = snapshot.protocols.filter(isLive);
  const { intercept, slope } = fitSizeCurve(live);
  const at = (tvl: number): number => round4(curveMultipleFor(tvl, { intercept, slope }, model));
  return {
    intercept: round4(intercept),
    slope: round4(slope),
    n_live: live.length,
    multiple_at_tvl_50m: at(50_000_000),
    multiple_at_tvl_500m: at(500_000_000),
    multiple_at_tvl_5b: at(5_000_000_000),
    multiple_at_tvl_50b: at(50_000_000_000),
  };
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** The growth, maturity and breadth tilts for one protocol (the v2 tilts, unchanged). */
function tilts(protocol: SnapshotProtocol, asOf: string, model: ModelConstants): { growthPct: number; growthMult: number; maturityMult: number; breadthMult: number; age: number | null } {
  const age = ageDays(asOf, protocol.listed_at);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const ageForModel = age ?? model.unknown_age_days;
  const maturityMult = model.maturity_floor + (Math.min(Math.max(ageForModel, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
  const extraChains = Math.min(Math.max(protocol.chains.length - 1, 0), model.breadth_max_extra_chains);
  const breadthMult = 1 + extraChains * model.breadth_step;
  return { growthPct, growthMult, maturityMult, breadthMult, age };
}

/** The multipliers and the implied value one protocol gets under `model`. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  curve: { intercept: number; slope: number },
  model: ModelConstants = MODEL,
): { implied: number; breakdown: ModelBreakdown } {
  const curveMultiple = curveMultipleFor(protocol.tvl_usd, curve, model);
  const t = tilts(protocol, asOf, model);
  const raw = protocol.tvl_usd * curveMultiple * t.growthMult * t.maturityMult * t.breadthMult;
  const implied = Math.min(model.implied_cap, Math.max(1, Math.round(raw)));
  return {
    implied,
    breakdown: {
      curve_multiple: round4(curveMultiple),
      growth_pct: round4(t.growthPct),
      growth_multiplier: round4(t.growthMult),
      maturity_multiplier: round4(t.maturityMult),
      breadth_multiplier: round4(t.breadthMult),
      age_days: t.age,
    },
  };
}

/* ---------- blind test: the v2 model vs the size curve, out of sample ---------- */

/** Spearman rank correlation, ties averaged. */
function spearman(xs: number[], ys: number[]): number {
  const ranks = (v: number[]): number[] => {
    const order = [...v.keys()].sort((a, b) => v[a]! - v[b]!);
    const r = new Array<number>(v.length).fill(0);
    let i = 0;
    while (i < v.length) {
      let j = i;
      while (j + 1 < v.length && v[order[j + 1]!] === v[order[i]!]) j++;
      const avg = (i + j) / 2 + 1;
      for (let k = i; k <= j; k++) r[order[k]!] = avg;
      i = j + 1;
    }
    return r;
  };
  const rx = ranks(xs);
  const ry = ranks(ys);
  const n = xs.length;
  const mx = rx.reduce((a, b) => a + b, 0) / n;
  const my = ry.reduce((a, b) => a + b, 0) / n;
  const cov = rx.reduce((a, x, k) => a + (x - mx) * (ry[k]! - my), 0);
  const vx = rx.reduce((a, x) => a + (x - mx) * (x - mx), 0);
  const vy = ry.reduce((a, y) => a + (y - my) * (y - my), 0);
  return vx > 0 && vy > 0 ? cov / Math.sqrt(vx * vy) : NaN;
}

/** Pearson correlation. */
function pearson(xs: number[], ys: number[]): number {
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  const cov = xs.reduce((a, x, i) => a + (x - mx) * (ys[i]! - my), 0);
  const vx = xs.reduce((a, x) => a + (x - mx) * (x - mx), 0);
  const vy = ys.reduce((a, y) => a + (y - my) * (y - my), 0);
  return vx > 0 && vy > 0 ? cov / Math.sqrt(vx * vy) : NaN;
}

/** A small deterministic PRNG (mulberry32) — Math.random is not reproducible across runs. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The v2 category-median multiple, fitted on a training set only (for the blind comparison). */
function v2MultipleFor(p: SnapshotProtocol, train: SnapshotProtocol[], model: ModelConstants): number {
  const byCategory = new Map<string, number[]>();
  const all: number[] = [];
  for (const q of train) {
    const m = (q.mcap_usd as number) / q.tvl_usd;
    all.push(m);
    const key = q.category ?? 'Other';
    const list = byCategory.get(key) ?? [];
    list.push(m);
    byCategory.set(key, list);
  }
  const global = clampMultiple(median(all), model);
  const list = byCategory.get(p.category ?? 'Other') ?? [];
  if (list.length < model.min_live_per_category) return global;
  return clampMultiple(median(list), model);
}

/** One split's blind scores for both models: median |log error|, Spearman, within-2x share. */
function scoreSplit(train: SnapshotProtocol[], test: SnapshotProtocol[], asOf: string, model: ModelConstants): { current: [number, number, number]; curve: [number, number, number] } {
  const curve = fitSizeCurve(train);
  const curErr: number[] = [];
  const curPred: number[] = [];
  const curvErr: number[] = [];
  const curvPred: number[] = [];
  const act: number[] = [];
  for (const p of test) {
    const t = tilts(p, asOf, model);
    const cur = Math.max(1, Math.round(p.tvl_usd * v2MultipleFor(p, train, model) * t.growthMult * t.maturityMult * t.breadthMult));
    const curv = Math.max(1, Math.round(p.tvl_usd * curveMultipleFor(p.tvl_usd, curve, model) * t.growthMult * t.maturityMult * t.breadthMult));
    curErr.push(Math.abs(Math.log(cur / (p.mcap_usd as number))));
    curvErr.push(Math.abs(Math.log(curv / (p.mcap_usd as number))));
    curPred.push(cur);
    curvPred.push(curv);
    act.push(p.mcap_usd as number);
  }
  const within2 = (errs: number[]): number => errs.filter((e) => e <= Math.log(2)).length / errs.length;
  return {
    current: [median(curErr), spearman(curPred, act), within2(curErr)],
    curve: [median(curvErr), spearman(curvPred, act), within2(curvErr)],
  };
}

/**
 * The blind test, computed from the snapshot at run time: one time split (fit
 * the older-listed live protocols, test the newer) plus five seeded 50/50
 * random splits, each scored for the v2 model and the size curve. Also the
 * four correlations that motivate the curve. Every number is derived here, so
 * the dashboard's table can be checked by re-running main.ts.
 */
export function validateOutOfSample(snapshot: Snapshot, model: ModelConstants = MODEL): OosValidation {
  const live = snapshot.protocols.filter(isLive);
  const splits: OosSplit[] = [];
  const dated = live.filter((p) => p.listed_at !== null).sort((a, b) => (a.listed_at as string) < (b.listed_at as string) ? -1 : 1);
  const half = Math.floor(dated.length / 2);
  const timeTrain = dated.slice(0, half);
  const timeTest = dated.slice(half);
  const time = scoreSplit(timeTrain, timeTest, snapshot.as_of, model);
  splits.push({
    split: 'time: fit older-listed, test newer',
    n_train: timeTrain.length,
    n_test: timeTest.length,
    current_med_log_err: round3(time.current[0]),
    curve_med_log_err: round3(time.curve[0]),
    current_spearman: round3(time.current[1]),
    curve_spearman: round3(time.curve[1]),
    current_within2: round3(time.current[2]),
    curve_within2: round3(time.curve[2]),
  });
  for (let seed = 1; seed <= 5; seed++) {
    const rng = mulberry32(seed);
    const idx = live.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [idx[i], idx[j]] = [idx[j]!, idx[i]!];
    }
    const cut = Math.floor(idx.length / 2);
    const train = idx.slice(0, cut).map((i) => live[i]!);
    const test = idx.slice(cut).map((i) => live[i]!);
    const s = scoreSplit(train, test, snapshot.as_of, model);
    splits.push({
      split: `random 50/50, seed ${seed}`,
      n_train: train.length,
      n_test: test.length,
      current_med_log_err: round3(s.current[0]),
      curve_med_log_err: round3(s.curve[0]),
      current_spearman: round3(s.current[1]),
      curve_spearman: round3(s.curve[1]),
      current_within2: round3(s.current[2]),
      curve_within2: round3(s.curve[2]),
    });
  }
  const logMult = live.map((p) => Math.log((p.mcap_usd as number) / p.tvl_usd));
  return {
    splits,
    corr_log_multiple_vs_log_tvl: round3(pearson(live.map((p) => Math.log(p.tvl_usd)), logMult)),
    corr_log_multiple_vs_change_7d: round3(pearson(live.map((p) => p.change_7d ?? 0), logMult)),
    corr_log_multiple_vs_log_age: round3(pearson(live.map((p) => {
      const a = ageDays(snapshot.as_of, p.listed_at);
      return Math.log((a ?? 365) + 1);
    }), logMult)),
    corr_log_multiple_vs_n_chains: round3(pearson(live.map((p) => p.chains.length), logMult)),
    live_n: live.length,
  };
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Whether a protocol is one the board may rank: pre-token, not an exchange, not a versioned pool. */
export function isRankable(p: SnapshotProtocol): boolean {
  return isPreToken(p) && p.category !== 'CEX' && !VERSIONED.test(p.name);
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const { intercept, slope } = fitSizeCurve(snapshot.protocols.filter(isLive));
  const curve = { intercept, slope };
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug is covered, even one whose record no longer looks
  // pre-token (coverage is the gate's row and is never gambled on a missing or changed record).
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The early radar: rankable pre-token protocols below the watchlist floor, by TVL, capped.
  // Never a replacement for a watchlist row: a chosen protocol stays chosen.
  const early = snapshot.protocols
    .filter((p) => !chosen.has(p.slug) && isRankable(p) && p.tvl_usd < snapshot.floor_usd)
    .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
    .slice(0, EARLY_ROWS);
  for (const p of early) chosen.set(p.slug, p);

  const scored = [...chosen.values()].map((p) => {
    const { implied, breakdown } = impliedValue(p, snapshot.as_of, curve, model);
    return { p, implied, breakdown };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.slug ? 1 : 0));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token',
    age_days: s.breakdown.age_days,
    implied_value_usd: s.implied,
    model: s.breakdown,
    farm_steps: farmSteps(s.p, s.breakdown.age_days).map(stepText),
  }));
}

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** Gas for the opening transaction, from the capital tier: $2 to $8. */
function gasFor(capital: number): number {
  if (capital >= 250) return 8;
  if (capital >= 150) return 6;
  if (capital >= 100) return 4;
  return 2;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/**
 * One category's farm template: the opening position, the weekly qualifying action, the claim
 * check, and the thing the farmer holds. Twelve templates cover the snapshot's categories; the
 * default covers the rest. Every template's weekly action and claim check are written for that
 * category's own mechanics, not a shared sentence with a name swapped in.
 */
interface FarmTemplate {
  asset: string;
  deposit: (name: string, chain: string, capital: number) => string;
  weekly: (name: string, chain: string, capital: number) => string;
  claim: (name: string) => string;
}

const TEMPLATES: Record<string, FarmTemplate> = {
  lending: {
    asset: 'borrow position',
    deposit: (name, chain, capital) => `Supply $${capital} of USDC to ${name} on ${chain} as collateral, then borrow a small amount against it and keep both legs of the position open.`,
    weekly: (name) => `Adjust the position once a week: repay a little of the borrow or top up collateral so the position stays healthy and active on ${name}.`,
    claim: (name) => `Open ${name}'s own points or rewards page and check the supply and borrow points the position has earned; claim only from the link it publishes.`,
  },
  dex: {
    asset: 'LP shares',
    deposit: (name, chain, capital) => `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} in a balanced pair and keep the LP shares.`,
    weekly: (name) => `Swap a small amount through the pool once a week and, if the price range drifted, rebalance the position back into range on ${name}.`,
    claim: (name) => `Open ${name}'s own points or rewards page and check the LP fees and points the position has earned; claim only from the link it publishes.`,
  },
  perps: {
    asset: 'margin balance',
    deposit: (name, chain, capital) => `Deposit $${capital} of USDC as margin on ${name} on ${chain} and open one small hedged position, then leave the margin in place.`,
    weekly: (name) => `Place one small trade a week on ${name} and close it the same day, so trading volume accrues without leaving a large position open overnight.`,
    claim: (name) => `Open ${name}'s own trading-rewards page and check the volume points and fee rebates the account has earned; claim only from the link it publishes.`,
  },
  bridge: {
    asset: 'bridged funds',
    deposit: (name, chain, capital) => `Bridge $${capital} of USDC to ${chain} through ${name} and use the bridged funds in an app on the destination chain.`,
    weekly: (name) => `Bridge a small amount back or onward once a week through ${name}, so the route stays active on both sides.`,
    claim: (name) => `Open ${name}'s own points page and check the bridging volume the wallet has earned; claim only from the link it publishes.`,
  },
  staking: {
    asset: 'staking receipt',
    deposit: (name, chain, capital) => `Stake $${capital} of the chain's staking asset through ${name} on ${chain} and keep the staking receipt token.`,
    weekly: (name) => `Restake the staking rewards once a week, or top up the stake with a small amount, so the stake on ${name} keeps growing.`,
    claim: (name) => `Open ${name}'s own rewards page and check the staking points and restaking rewards the receipt has earned; claim only from the link it publishes.`,
  },
  rwa: {
    asset: 'yield-bearing asset',
    deposit: (name, chain, capital) => `Mint $${capital} of ${name}'s yield-bearing asset on ${chain} and hold it in the farm wallet.`,
    weekly: (name) => `Check the yield accrued once a week on ${name} and, if the protocol offers it, roll the yield back into the position.`,
    claim: (name) => `Open ${name}'s own rewards page and check the yield and points the holding has earned; claim only from the link it publishes.`,
  },
  stable: {
    asset: 'stable balance',
    deposit: (name, chain, capital) => `Mint or deposit $${capital} of the stable asset through ${name} on ${chain} and hold it in the farm wallet.`,
    weekly: (name) => `Mint or redeem a small amount once a week through ${name} and keep a balance in the protocol so the position stays counted.`,
    claim: (name) => `Open ${name}'s own rewards page and check the stability and holding points the balance has earned; claim only from the link it publishes.`,
  },
  prediction: {
    asset: 'market position',
    deposit: (name, chain, capital) => `Fund $${capital} on ${name} on ${chain} and place one position in a market that resolves after at least a week.`,
    weekly: (name) => `Place one new market position a week on ${name}, in a different market each time, and let each resolve on its own.`,
    claim: (name) => `Open ${name}'s own markets page, collect any winnings, then check the trading points the account has earned; claim only from the link it publishes.`,
  },
  curator: {
    asset: 'vault shares',
    deposit: (name, chain, capital) => `Deposit $${capital} into a ${name} vault on ${chain} and keep the vault shares.`,
    weekly: (name) => `Check the vault's allocation once a week on ${name} and, if a new vault opened, move a small part of the deposit to it.`,
    claim: (name) => `Open ${name}'s own vault-rewards page and check the points the vault shares have earned; claim only from the link it publishes.`,
  },
  insurance: {
    asset: 'cover policy',
    deposit: (name, chain, capital) => `Buy $${capital} of cover from ${name} on ${chain} for a protocol you already use, and keep the policy active.`,
    weekly: (name) => `Check the policy once a week on ${name} and, if cover is about to lapse, renew it before it expires.`,
    claim: (name) => `Open ${name}'s own rewards page and check the cover points the policy has earned; claim only from the link it publishes.`,
  },
  yield: {
    asset: 'strategy shares',
    deposit: (name, chain, capital) => `Deposit $${capital} into ${name}'s main yield strategy on ${chain} and keep the strategy shares.`,
    weekly: (name) => `Harvest the yield once a week on ${name} and compound it back into the same strategy.`,
    claim: (name) => `Open ${name}'s own rewards page and check the harvest and strategy points the deposit has earned; claim only from the link it publishes.`,
  },
  default: {
    asset: 'position',
    deposit: (name, chain, capital) => `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`,
    weekly: (name) => `Make one qualifying action each week on ${name}, such as a deposit, a swap or a vote, so the wallet stays active.`,
    claim: (name) => `Open ${name}'s own points or rewards page and check what the position has earned; claim only from the link it publishes.`,
  },
};

/** The farm template for a protocol, from its DefiLlama category alone. */
function templateFor(p: SnapshotProtocol): FarmTemplate {
  const c = (p.category ?? '').toLowerCase();
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return TEMPLATES.lending!;
  if (c.includes('dex') || c.includes('amm') || c.includes('liquidity manager')) return TEMPLATES.dex!;
  if (c.includes('perpetual') || c.includes('derivativ') || c.includes('basis') || c.includes('leveraged')) return TEMPLATES.perps!;
  if (c.includes('bridge')) return TEMPLATES.bridge!;
  if (c.includes('stak') || c.includes('restak')) return TEMPLATES.staking!;
  if (c.includes('rwa')) return TEMPLATES.rwa!;
  if (c.includes('stable')) return TEMPLATES.stable!;
  if (c.includes('prediction')) return TEMPLATES.prediction!;
  if (c.includes('curator') || c.includes('allocator') || c.includes('risk') || c.includes('index')) return TEMPLATES.curator!;
  if (c.includes('insurance')) return TEMPLATES.insurance!;
  if (c.includes('yield') || c.includes('farm')) return TEMPLATES.yield!;
  return TEMPLATES.default!;
}

/**
 * A protocol's farm plan: six steps, each an action with a cost and a time. The plan is derived
 * from the protocol's own record (category, chains, TVL, age), never from a hand-written list
 * of names. The opening position, the weekly action and the claim check all follow the
 * protocol's category template.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const gas = gasFor(capital);
  const hold = holdDaysFor(age);
  const t = templateFor(p);
  return [
    {
      text: `Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline. Keep the ${t.asset} receipt in this wallet, not your main one.`,
      cost: 'under $3 of gas for the first transaction',
      time: '5 minutes',
    },
    {
      text: t.deposit(p.name, chain, capital),
      cost: `$${capital} of capital and about $${gas} of gas`,
      time: '15 minutes to set up',
    },
    {
      text: t.weekly(p.name, chain, capital),
      cost: 'about $2 of gas a week',
      time: '10 minutes a week',
    },
    {
      text: `Hold the ${t.asset} for at least ${hold} days so the activity is counted in more than one snapshot.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: t.claim(p.name),
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text: `Write the wallet, the dates and every transaction for this ${t.asset} in a farm log so you can repeat the position or unwind it.`,
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** The ledger group of one protocol: board first, then the Live view, then the
 * reasons it is in neither. The order is the audit's order — a protocol is
 * classified by the first rule that claims it, so the groups are disjoint
 * and together cover the whole snapshot. */
export function ledgerGroupOf(
  p: SnapshotProtocol,
  boardSlugs: Set<string>,
  liveSlugs: Set<string>,
  floorUsd: number,
): string {
  if (boardSlugs.has(p.slug)) return 'board';
  if (liveSlugs.has(p.slug)) return 'live-view';
  if (p.mcap_usd !== null && p.mcap_usd > 0) return 'live-beyond-24';
  if (!isPreToken(p)) return 'token-no-mcap';
  if (p.category === 'CEX') return 'pre-cex';
  if (VERSIONED.test(p.name)) return 'pre-versioned';
  return p.tvl_usd >= floorUsd ? 'pre-ge-floor' : 'pre-below-floor';
}

/**
 * The coverage audit: every protocol in the snapshot, in exactly one group,
 * with the reason its group is (not) on the board. The counts are computed
 * from the snapshot, the board and the Live view — never typed in — so
 * re-running main.ts reproduces them. Throws when the groups do not sum to
 * the snapshot: an unaccounted protocol is a bug, not a rounding error.
 */
export function buildCoverage(snapshot: Snapshot, board: BoardRow[], live: LiveRow[]): { coverage: Coverage; ledger: LedgerRow[] } {
  const boardSlugs = new Set(board.map((r) => r.slug));
  const liveSlugs = new Set(live.map((r) => r.slug));
  const floorUsd = snapshot.floor_usd;
  const byGroup = new Map<string, SnapshotProtocol[]>();
  for (const p of snapshot.protocols) {
    const g = ledgerGroupOf(p, boardSlugs, liveSlugs, floorUsd);
    const list = byGroup.get(g) ?? [];
    list.push(p);
    byGroup.set(g, list);
  }
  const count = (id: string): number => byGroup.get(id)?.length ?? 0;
  const total = snapshot.protocols.length;
  const summed = [...byGroup.values()].reduce((n, l) => n + l.length, 0);
  if (summed !== total) throw new Error(`coverage: ${summed} protocols grouped, snapshot holds ${total}`);
  if (count('board') !== board.length) throw new Error(`coverage: board group holds ${count('board')}, board has ${board.length} rows`);
  if (count('live-view') !== live.length) throw new Error(`coverage: live-view group holds ${count('live-view')}, Live view has ${live.length} rows`);

  // The token-no-mcap group's own breakdown, for its reason line.
  const noMcap = byGroup.get('token-no-mcap') ?? [];
  const nullMcap = noMcap.filter((p) => p.mcap_usd === null).length;
  const zeroMcap = noMcap.filter((p) => p.mcap_usd === 0).length;
  const badMcap = noMcap.filter((p) => p.mcap_usd !== null && p.mcap_usd < 0);
  const badNote = badMcap.length === 1 ? `, 1 negative (${badMcap[0]!.slug}, −$1)` : badMcap.length > 1 ? `, ${badMcap.length} negative` : '';
  // The live-beyond-24 group's exchanges, for its reason line.
  const beyondCex = (byGroup.get('live-beyond-24') ?? []).filter((p) => p.category === 'CEX').length;
  // The above-floor group's largest three by TVL, for its reason line.
  const geFloor = [...(byGroup.get('pre-ge-floor') ?? [])].sort((a, b) => b.tvl_usd - a.tvl_usd);
  const geTop = geFloor.slice(0, 3).map((p) => p.name).join(', ');
  const liveFit = snapshot.protocols.filter(isLive).length;

  const groups: LedgerGroup[] = [
    {
      id: 'board',
      label: 'On the board',
      count: count('board'),
      why: `Ranked by implied value — the ${snapshot.watchlist.length}-protocol watchlist (every pre-token protocol at or above the $${Math.round(floorUsd / 1e6)}M floor) plus the ${count('board') - snapshot.watchlist.length} early rows below the floor, by TVL, capped at ${EARLY_ROWS}.`,
    },
    {
      id: 'live-view',
      label: 'Live — in the Live view',
      count: count('live-view'),
      why: `Already has a token — shown in the Live view at its market cap, never mixed into the pre-token ranking.`,
    },
    {
      id: 'live-beyond-24',
      label: 'Live — beyond the top 24',
      count: count('live-beyond-24'),
      why: `Already has a token — its market cap fed the size-curve fit (${liveFit} live protocols), but the Live view shows only the top ${LIVE_ROWS} by market cap${beyondCex > 0 ? `; ${beyondCex} of the ${count('live-beyond-24')} are centralised exchanges, which the Live view excludes` : ''}.`,
    },
    {
      id: 'token-no-mcap',
      label: 'Token recorded, no market cap',
      count: count('token-no-mcap'),
      why: `A token is recorded (a CoinGecko id or a symbol) but the snapshot carries no usable market cap — ${nullMcap} null, ${zeroMcap} zero${badNote}. Neither pre-token nor live, so neither the board nor the Live view can rank it.`,
    },
    {
      id: 'pre-cex',
      label: 'Pre-token — exchange',
      count: count('pre-cex'),
      why: `Records no token, but a centralised exchange — the board ranks protocols you can farm, not exchanges.`,
    },
    {
      id: 'pre-versioned',
      label: 'Pre-token — versioned name',
      count: count('pre-versioned'),
      why: `Records no token, but its name ends in a version number — a version or pool of another protocol, not a standalone launch candidate.`,
    },
    {
      id: 'pre-ge-floor',
      label: 'Pre-token — above the floor',
      count: count('pre-ge-floor'),
      why: `Pre-token and rankable, but above the $${Math.round(floorUsd / 1e6)}M floor and not on the watchlist — the early radar only takes protocols below the floor, by TVL, so these are not on the board by construction, not by value. The group mixes genuine protocols with wrapped, bridged and staked-asset entries (the largest three by TVL are ${geTop} — assets, not launches), so any future expansion past the floor would need curation first; the ledger records them, it does not rank them.`,
    },
    {
      id: 'pre-below-floor',
      label: 'Pre-token — below the floor, not on the board',
      count: count('pre-below-floor'),
      why: `Pre-token and rankable below the floor, but not on the board — the early radar's ${EARLY_ROWS}-row cap. None in this snapshot: every rankable protocol below the floor is on the board.`,
    },
  ];
  const coverage: Coverage = {
    total,
    board: count('board'),
    live_view: count('live-view'),
    union: new Set([...boardSlugs, ...liveSlugs]).size,
    groups,
  };
  const order = groups.map((g) => g.id);
  const ledger: LedgerRow[] = [...snapshot.protocols]
    .map((p): LedgerRow => [p.slug, p.name, p.category, p.tvl_usd, p.mcap_usd, ledgerGroupOf(p, boardSlugs, liveSlugs, floorUsd)])
    .sort((a, b) => order.indexOf(a[5]) - order.indexOf(b[5]) || b[3] - a[3] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return { coverage, ledger };
}

/** A board row's full form for data.js, with its model breakdown and farm plan. */
export function radarRow(row: BoardRow): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    model: row.model,
    farm_steps: row.farm_steps,
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const live = liveRows(snapshot);
  const sizeCurve = sizeCurveFor(snapshot, model);
  const oos = validateOutOfSample(snapshot, model);
  const early = board.filter((r) => !snapshot.watchlist.includes(r.slug)).length;
  const { coverage, ledger } = buildCoverage(snapshot, board, live);
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    size_curve: sizeCurve,
    oos,
    rows: board.map(radarRow),
    live,
    coverage,
    ledger,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
    if (r.implied_value_usd > MODEL.implied_cap) return `${r.slug} has implied value above the cap`;
  }
  return null;
}

/** A data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
