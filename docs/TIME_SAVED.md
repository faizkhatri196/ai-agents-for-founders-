# Time-Saved Measurement Methodology

FounderMind measures time saved transparently by separating **ESTIMATED** user baselines from **MEASURED** application timers.

## Formula

$$\text{Time Saved} = \text{Manual Baseline (ESTIMATED)} - (\text{AI Processing (MEASURED)} + \text{Human Review (MEASURED)})$$

## What Is Measured vs. Estimated

| Metric | Source | Label |
| :--- | :--- | :--- |
| Manual Baseline | User-entered estimate of manual interview synthesis (default: 480 mins / 8h) | `ESTIMATED` |
| AI Processing Time | Wall-clock milliseconds from `/api/analyze` and `/api/experiment` | `MEASURED` |
| Human Review Time | Active seconds spent on `/gate` reviewing and deciding findings | `MEASURED` |
| Time Saved & % Reduction | Computed deterministically in `lib/pipeline/timeSaved.ts` | `DERIVED` |

FounderMind never fabricates performance claims or hides review time.
