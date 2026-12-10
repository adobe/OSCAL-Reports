<!--
Concept: Mukesh Kesharwani
Contact: mukesh.kesharwani@adobe.com
-->

# UI design system

The app uses the existing operating-system light/dark preference. There is no
separate theme picker. [`tokens.css`](../frontend/src/styles/tokens.css) owns
paired surfaces and foregrounds, focus, boundaries, actions, selection, and
feedback. Use `--surface-panel` with `--text-primary` or `--text-secondary`;
use `--action-bg` with `--action-fg`. Use the corresponding foreground whenever
using a feedback or selection background. `--border-divider` is decorative;
use `--border-control` when the border identifies a control.

[`controls.css`](../frontend/src/styles/controls.css) styles native fields,
options, placeholders, disabled and read-only states, autofill and focus.
Keep the native select affordance. `.form-control` gives a field full width;
feature styles own width variants and layout, not a second field palette.
Pair `aria-invalid="true"` with a visible explanation associated with the field.
Use text as well as colour for status. Do not suppress keyboard outlines or
reduce the opacity of an entire disabled field to signal its state.

Reuse the shell and `.btn` variants in [`App.css`](../frontend/src/App.css) and
the wide/readable layout in [`PageSection.jsx`](../frontend/src/components/PageSection.jsx).
The retained compatibility aliases in [`layout.css`](../frontend/src/styles/layout.css)
and [`index.css`](../frontend/src/index.css) are not new roles. Use semantic
tokens for new components. Keep panel density suited to a report workbench.

### Platform Settings tab contract

Every Platform Settings tab, current and future, inherits one layout and one
stylesheet. A new tab needs no CSS of its own:

1. Use `settings-view` as the tab's root class. All rules in
   [`platform-settings.css`](../frontend/src/styles/platform-settings.css) are
   scoped under it, so they cannot leak into other screens.
2. Build the tab from the shared components in
   [`SettingsLayout.jsx`](../frontend/src/components/settings/SettingsLayout.jsx):
   `SettingsIntro` (h3 title, description, read-only notice), `SettingsCard`
   (icon, title, header actions such as a toggle), `SettingsNotice`
   (info or warning), `SettingsMessage` (save or test result, announced with
   `role="status"` or `role="alert"`) and `SettingsToggle` (accessible switch).
3. Use `settings-stack` for a column of cards, `settings-subtabs` for inner
   tabs, `settings-subsection` for a divided group inside a card,
   `form-row-2` for two-column fields, `form-actions` for in-card buttons and
   `settings-actions` for the tab's Save row.
   Enable or disable switches are always a `SettingsToggle` in the card's
   header actions, never a plain checkbox.
4. Do not add per-tab stylesheets, inline colours or `!important` overrides.
   Change the shared stylesheet instead, so every tab moves together.

The Playwright guard in
[`guardian-settings.spec.mjs`](../test_cases/e2e/guardian-settings.spec.mjs)
discovers every tab and inner tab automatically. It fails if any tab uses a
retired per-tab class or inline colour, renders cards, headers, titles, intros
or toggles differently from the others, misaligns cards, overflows, or has
text, placeholder or field-border contrast below 4.5:1, 4.5:1 or 3:1. It runs
in light at 1440 px and dark at 390 px.

Generic field and button layout (a label stacked above its control, and icon
plus text buttons) lives in [`controls.css`](../frontend/src/styles/controls.css)
with zero specificity, so every screen shares it and can still adjust spacing.

The Settings popout fills the available viewport width inside the overlay's
20 px edge gutters; it does not inherit the generic modal's 900 px maximum.

Check rendered values, placeholders, labels, helpers and states against their
actual surfaces in both schemes. Target 4.5:1 for normal text, 3:1 for large
text, and applicable 3:1 non-text contrast for boundaries and indicators.
The [coverage report](UI_COVERAGE.md) distinguishes automated measurements
from manual, native-browser, and live integration checks.
