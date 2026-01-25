## 2025-05-23 - React State vs Ref for High-Frequency Updates
**Learning:** High-frequency event handlers (like interaction tracking) that update state causes expensive re-renders of the entire component tree, even if the state update is small (accumulation) or doesn't affect the UI immediately.
**Action:** Use `useRef` for accumulation logic that doesn't need to trigger a render. Only transfer to state when a threshold is met or UI update is strictly required. Also, use `React.memo` for child components that receive frequent callbacks to prevent cascading re-renders.

## 2025-05-23 - Backdrop Filter Performance
**Learning:** `backdrop-filter` is computationally expensive because it forces the browser to read the backbuffer, apply effects, and composite. This often triggers a new stacking context and can cause frame drops during full-screen animations.
**Action:** When possible, apply `filter: blur()` directly to the underlying element (e.g., a gradient blob) instead of using a semi-transparent overlay with `backdrop-filter`. If the element is animating (scale/rotate), this avoids the cost of re-sampling the backdrop on every frame.
