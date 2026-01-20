## 2025-05-23 - React State vs Ref for High-Frequency Updates
**Learning:** High-frequency event handlers (like interaction tracking) that update state causes expensive re-renders of the entire component tree, even if the state update is small (accumulation) or doesn't affect the UI immediately.
**Action:** Use `useRef` for accumulation logic that doesn't need to trigger a render. Only transfer to state when a threshold is met or UI update is strictly required. Also, use `React.memo` for child components that receive frequent callbacks to prevent cascading re-renders.

## 2025-05-24 - Backdrop Blur Performance
**Learning:** `backdrop-blur` on a full-screen overlay forces the browser to re-read the composition buffer every frame if the background is animating (e.g. rotating/scaling gradient), leading to high GPU usage.
**Action:** If the background is a single element (or simple group), apply `filter: blur()` directly to the background element(s) instead of using a `backdrop-blur` overlay. This allows the browser to blur the texture once (or efficiently) and then transform it, rather than re-compositing every frame.
