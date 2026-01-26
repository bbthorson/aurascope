## 2024-05-24 - Tooltip Provider Localization
**Learning:** `TooltipProvider` is not part of the global layout in this Next.js app. This means when adding tooltips to components that might be used in isolation (or deep in the tree without a provider), they will fail silently or throw errors.
**Action:** Always verify if `TooltipProvider` exists up the tree. For page-specific components like `MiniTarotCard` (used in Grimoire), wrapping the page content or the list in `TooltipProvider` is necessary. For reusable UI components, consider if they should enforce their own provider or document the requirement.

## 2024-05-24 - Verify UI Route
**Learning:** The `/verify-ui` route is an excellent "sandbox" for testing components in isolation without needing authentication or full app state.
**Action:** When working on UI components, adding them to `/verify-ui` (temporarily or permanently) simplifies visual regression testing and interaction verification with Playwright.

## 2025-05-24 - Accessible Metrics
**Learning:** Components visualizing data (like progress bars or charts) using simple `div`s are completely invisible to screen readers, who just hear the labels and maybe a percentage text without context.
**Action:** Always wrap "score" or "meter" visualizations with `role="progressbar"` (or `meter`), and include `aria-valuenow`, `aria-valuemin`, and `aria-valuemax`. Ensure `aria-labelledby` points to the metric's name. Use `useId()` for unique ID generation to avoid collisions in lists.

## 2025-05-24 - Live Regions for Dynamic Status
**Learning:** Visual counters (like "3 cards remaining") are often missed by screen readers when they update dynamically.
**Action:** Wrap such counters in `aria-live="polite"` and `aria-atomic="true"` so updates are announced without interrupting the user's flow.
## 2025-05-24 - Input Adornments
**Learning:** The `Input` component is a direct wrapper around the HTML input and does not support `startIcon` or `endIcon` props, requiring manual composition for common patterns like handle prefixes.
**Action:** To add icons or text prefixes (like `@` for handles), wrap the `Input` in a `relative` container and position the element absolutely. Use `pl-` or `pr-` padding on the input to prevent text overlap.

## 2025-02-23 - Accessibility of Loading States
**Learning:** The default shadcn/ui Button component visually indicates loading with a spinner but often lacks accessible text for screen readers, leaving them unaware of the state change.
**Action:** Always couple visual loading indicators (spinners) with `sr-only` text (e.g., "Loading...") and ensure `aria-busy` or similar attributes are used where appropriate.

## 2025-01-26 - Accessible Hold Interactions
**Learning:** Custom "press and hold" interactions (like sealing intentions) are inaccessible to keyboard users unless explicitly implemented with `onKeyDown` (Space/Enter) and `onKeyUp`. Additionally, relying solely on key events without `onBlur` can lead to stuck states if focus is lost.
**Action:** When implementing hold interactions, map Space/Enter to start the action (checking `!e.repeat`), map key up to end it, and always include an `onBlur` handler to reset the state for robustness.
