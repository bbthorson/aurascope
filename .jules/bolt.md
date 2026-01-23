## 2025-05-23 - React State vs Ref for High-Frequency Updates
**Learning:** High-frequency event handlers (like interaction tracking) that update state causes expensive re-renders of the entire component tree, even if the state update is small (accumulation) or doesn't affect the UI immediately.
**Action:** Use `useRef` for accumulation logic that doesn't need to trigger a render. Only transfer to state when a threshold is met or UI update is strictly required. Also, use `React.memo` for child components that receive frequent callbacks to prevent cascading re-renders.

## 2025-05-24 - Avoid Intermediate Array Allocations
**Learning:** Using `.flat()` and spread syntax (`[...]`) to merge arrays for processing creates unnecessary intermediate copies, increasing memory usage and Garbage Collection pressure, especially in hot paths like feed aggregation.
**Action:** Iterate directly over source arrays (using nested loops if necessary) to populate the destination collection (e.g., Map or Set) instead of merging them first.
