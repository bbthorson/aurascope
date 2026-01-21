## 2025-05-23 - React State vs Ref for High-Frequency Updates
**Learning:** High-frequency event handlers (like interaction tracking) that update state causes expensive re-renders of the entire component tree, even if the state update is small (accumulation) or doesn't affect the UI immediately.
**Action:** Use `useRef` for accumulation logic that doesn't need to trigger a render. Only transfer to state when a threshold is met or UI update is strictly required. Also, use `React.memo` for child components that receive frequent callbacks to prevent cascading re-renders.

## 2025-05-24 - Gradient Blur Performance
**Learning:** `backdrop-filter: blur()` forces a read-back of the composition buffer, which is expensive for full-screen animations like `AuraBackground`.
**Action:** For background gradients, apply `filter: blur()` directly to the element behind the overlay instead of using `backdrop-filter` on the overlay itself.
