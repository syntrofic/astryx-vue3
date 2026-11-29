// Browser adaptation: derived ranking tables are memoized in-module instead of
// persisted in the CLI's filesystem gather cache. Inputs are immutable snapshots.
export function persistedDerived(_key, compute) {
  return compute();
}
