## 2025-05-23 - React State vs Ref for High-Frequency Updates
**Learning:** High-frequency event handlers (like interaction tracking) that update state causes expensive re-renders of the entire component tree, even if the state update is small (accumulation) or doesn't affect the UI immediately.
**Action:** Use `useRef` for accumulation logic that doesn't need to trigger a render. Only transfer to state when a threshold is met or UI update is strictly required. Also, use `React.memo` for child components that receive frequent callbacks to prevent cascading re-renders.

## 2025-05-23 - Map Population vs Array Merging
**Learning:** Merging arrays (`[...a, ...b]`) and using `.flat()` to process data for deduplication creates unnecessary intermediate allocations that increase memory usage and GC pressure, especially in hot paths like feed aggregation.
**Action:** Iterate directly over source arrays (even nested ones) to populate a `Map` or `Set` for deduplication. This avoids creating temporary arrays entirely and can yield significant performance gains (~36% faster in this case).
