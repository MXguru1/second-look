/** @typedef {"none" | "low" | "medium" | "high"} Floor */

export const RANK = {
  none: 0,
  low: 1,
  medium: 2,
  high: 3,
};

/**
 * The floor is the highest level present. Adding a signal cannot lower it.
 * @param {{ level: Floor }[]} signals
 * @returns {Floor}
 */
export function maxFloor(signals) {
  let best = 0;
  /** @type {Floor} */
  let name = "none";
  for (const signal of signals) {
    const rank = RANK[signal.level];
    if (rank === undefined) {
      throw new Error(`unknown signal level: ${String(signal.level)}`);
    }
    if (rank > best) {
      best = rank;
      name = signal.level;
    }
  }
  return name;
}
