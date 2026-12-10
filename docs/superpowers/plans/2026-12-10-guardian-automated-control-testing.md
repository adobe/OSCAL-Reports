# Guardian Automated Control Testing Implementation Plan

<!-- Concept: Mukesh Kesharwani; Contact: mukesh.kesharwani@adobe.com -->

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show Guardian assessment results in the OSCAL Reports editor, preserve full evidence in schema-valid OSCAL, and let assessors record durable status overrides.

**Architecture:** Keep Guardian's assessment evidence and the assessor's status override as distinct data. Extend the existing OSCAL import/export model to carry evidence back-matter resources and control links, add contract-v2 validation while retaining v1 compatibility, then render the same Guardian view in each editor surface. Guardian-side changes are coordinated through a handover; do not edit the Guardian checkout.

**Tech Stack:** Node.js 24.9+, React 19, Vite 8, the bundled OSCAL 1.1.2 JSON Schema/AJV validator, Node's built-in test runner, and the repository's existing Playwright/browser workflow.

**Spec:** `docs/superpowers/specs/2026-12-10-guardian-automated-control-testing-design.md`

## Global Constraints

- Keep the exported custom-property names bare (no `ns`) until external consumers can be updated.
- Accept Guardian contract version 1 during transition and add version 2 without weakening validation of unrelated report fields.
- Guardian history, not `control-type`, determines whether a control shows the Guardian view.
- Preserve the direct-API **Fetch Data** workflow and its history layout.
- On export, property values are single-line; full multi-line Guardian evidence is stored in back-matter resources linked with `rel="evidence"`.
- Do not add a dependency, expose a token, or modify the Guardian checkout.
- An assessor override is separate from Guardian's `implementation-status`; any user who can edit the control may set it, and its identity comes from the signed-in user.
- Strict OSCAL schema validation, Okta + Authentik (Generic SSO) + Guardian integration checks, and the required Guardian handover are completion gates.

## Review Focus

- Legacy, malformed, or direct-API history must not display `Invalid Date` or be misclassified as Guardian; cover with Task 4's history-rendering tests.
- A v1 or v2 preview that changes an unselected control, narrative, unrelated property, resource, or hash must be rejected; cover with Task 2's contract tests.
- Existing multi-line fields, namespaced and unnamespaced props, links, and requirement UUIDs must round-trip without losing evidence; cover with Task 1's strict schema and round-trip tests.
- A reviewer-selected testing frequency and an assessor status override must survive later Guardian runs; cover with Tasks 3 and 4's confirmation/state tests.
- A Guardian import must visibly warn before replacing manually entered evidence, while direct-API controls remain unchanged; cover with Task 3's confirmation test and Task 4's browser workflow.

---

## File Structure

| File | Responsibility |
|---|---|
| `backend/guardianOSCAL.js` (new) | Pure helpers for flattening/restoring property values and resolving effective status during export. |
| `backend/server.js` | Include Guardian report data in the exported SSP, preserve existing UUIDs and links, and write effective status. |
| `backend/sspComparisonV3.js` | Read custom props with or without `ns`, restore multi-line editor values, and retain Guardian resource/link data and assessor override fields. |
| `frontend/src/App.jsx` | Carry report-level back-matter data and requirement-level UUID/link data through the editor and export request. |
| `frontend/src/services/guardianAssessmentContract.js` | Validate v1 and v2 previews and finalized Guardian revisions against projections and hashes. |
| `frontend/src/components/GuardianAssessment.jsx` | Apply app-owned control fields at confirmation, preserve existing confirmation safety checks, and save the finalized revision. |
| `frontend/src/services/guardianControlData.js` (new) | Derive Guardian history, effective status, and safe control-field updates for the UI. |
| `frontend/src/components/GuardianControlEvidence.jsx` (new) | Shared read-only Guardian result, evidence, history, and assessor-override view. |
| `frontend/src/components/ControlItem.jsx` | Use the shared Guardian view or preserve the existing direct-API view. |
| `frontend/src/components/ControlItemCCM.jsx` | Use the same shared view and frequency behavior as the main control editor. |
| `frontend/src/components/ControlEditModal.jsx` | Keep modal control editing consistent with the shared Guardian view. |
| `test_cases/scripts/guardian-oscal-roundtrip.test.mjs` (new) | Node tests for import/export normalization, back-matter/link preservation, and strict schema validation. |
| `test_cases/scripts/guardian-assessment-contract.test.mjs` (new) | Node tests for v1/v2 contract validation, allowed changes, and hash rejection. |
| `test_cases/scripts/guardian-control-data.test.mjs` (new) | Node tests for Guardian history, frequency, confirmation updates, and effective status. |
| `test_cases/guardian-automated-control-testing.spec.js` (new) | Browser regression workflow for Guardian and direct-API control states. |
| `docs/GUARDIAN_HANDOVERS.md` | Add the classified Guardian contract handover at the top after verification. |

## Task 1: Preserve Guardian Evidence in Strictly Valid OSCAL

**Files:**
- Create: `backend/guardianOSCAL.js`
- Modify: `backend/server.js`
- Modify: `backend/sspComparisonV3.js`
- Modify: `frontend/src/App.jsx`
- Test: `test_cases/scripts/guardian-oscal-roundtrip.test.mjs`

**Interfaces:**
- Produces `flattenOSCALPropValue(value)`, `restoreOSCALPropValue(value)`, and `resolveEffectiveControlStatus(control)` from `backend/guardianOSCAL.js`.
- The editor report model carries `oscalBackMatterResources` at report level and `oscalUuid` plus `oscalLinks` on each control. Export maps these back to OSCAL `back-matter.resources`, requirement `uuid`, and `links`.
- `sspComparisonV3.js` maps `assessor-status-override`, `assessor-override-reason`, `assessor-override-by`, `assessor-override-date`, and `testing-frequency-source` to/from their editor fields. The effective status becomes the existing `control.status`, so current consumers use the override without separate per-report logic.

- [ ] **Step 1: Write failing round-trip tests.** Add tests named `exportsGuardianEvidenceAsSingleLineProps`, `preservesFullEvidenceInLinkedBackMatter`, `preservesRequirementUuidAndLinks`, `preservesAssessorOverrideProps`, `importsNamespacedAndLegacyProps`, `restoresMultilineEditorValues`, and `restoresLiteralPipeAsAcceptedLineBreak`. Assert that newlines export as ` | `, back-matter descriptions retain line breaks, evidence links resolve to resource UUIDs, override/source props round-trip, and both bare and namespaced property names are accepted.
- [ ] **Step 2: Run the tests and verify failure.** Run `node --test test_cases/scripts/guardian-oscal-roundtrip.test.mjs`. Expected: FAIL because the helpers and preservation behavior do not exist yet.
- [ ] **Step 3: Implement the OSCAL helpers and import/export mapping.** In `backend/guardianOSCAL.js`, implement the three named functions. In `backend/server.js`, preserve the incoming requirement UUID when present, emit `oscalLinks` as OSCAL `links`, include `oscalBackMatterResources`, flatten property values at export, and write `resolveEffectiveControlStatus(control)` as exported `implementation-status`. In `backend/sspComparisonV3.js`, accept property names with or without `ns`, map the assessor override and frequency-source props, restore editor line breaks, set loaded `control.status` to the effective status, and retain incoming resource/link data in the model. In `frontend/src/App.jsx`, carry these model fields unchanged through save/export requests.
- [ ] **Step 4: Add the strict-schema assertion.** Extend the round-trip test with `guardianExportPassesStrictOSCALSchema`; assert the exported SSP passes `backend/oscal-schema.json` with permissive validation disabled. Include legacy multi-line Guardian values and a v2-style resource/link example.
- [ ] **Step 5: Run the focused tests.** Run `node --test test_cases/scripts/guardian-oscal-roundtrip.test.mjs`. Expected: all tests pass, including the strict OSCAL 1.1.2 schema check.

## Task 2: Validate Guardian Contract v2 Without Dropping v1

**Files:**
- Modify: `frontend/src/services/guardianAssessmentContract.js`
- Modify: `frontend/src/components/GuardianAssessment.jsx`
- Test: `test_cases/scripts/guardian-assessment-contract.test.mjs`

**Interfaces:**
- Contract version 1 remains accepted with its current control-props and metadata-props restrictions.
- Contract version 2 adds `backMatter.resources: { before, after }` and, for each changed control, `links: { before, after }` alongside its existing `props: { before, after }` change.
- The v2 input and output hashes cover the projected selected controls, changed links, and back-matter resource arrays. Only evidence resources linked by the selected controls may be added, replaced, or removed.

- [ ] **Step 1: Write failing contract tests.** Add `acceptsExistingV1Preview`, `acceptsV2EvidenceResourceAndSelectedControlLink`, `rejectsV2LinkForUnselectedControl`, `rejectsV2UnlinkedResource`, and `rejectsV2HashMismatch`. Assert v1 behavior is unchanged, and v2 rejects duplicate controls, unexpected report changes, unrelated resources, and invalid hashes.
- [ ] **Step 2: Run the tests and verify failure.** Run `node --test test_cases/scripts/guardian-assessment-contract.test.mjs`. Expected: v1 may pass; each v2 acceptance/rejection case fails until v2 support is implemented.
- [ ] **Step 3: Extend the report projection and validators.** In `guardianAssessmentContract.js`, include each selected control's current links and the source back-matter resources in the v2 projection; validate before/after arrays, resource identity and links, and input/output hashes. Keep existing v1 validation behavior. In `GuardianAssessment.jsx`, pass the extended projection through the existing preview flow and continue requiring explicit confirmation before finalization.
- [ ] **Step 4: Verify contract compatibility and rejection cases.** Run `node --test test_cases/scripts/guardian-assessment-contract.test.mjs`. Expected: v1 compatibility and all v2 valid/invalid cases pass.

## Task 3: Apply Guardian Confirmation Rules and Preserve Assessor Choices

**Files:**
- Create: `frontend/src/services/guardianControlData.js`
- Modify: `frontend/src/components/GuardianAssessment.jsx`
- Modify: `frontend/src/App.jsx`
- Test: `test_cases/scripts/guardian-control-data.test.mjs`

**Interfaces:**
- `getGuardianHistory(control)` returns parsed Guardian entries only when they have a provider and `generatedAt`; malformed legacy entries are retained for display as unavailable-date entries, not treated as Guardian data.
- `getEffectiveControlStatus(control)` returns `assessorStatusOverride` when present, otherwise `status`.
- `buildGuardianConfirmUpdates(control, run, retrievalUrl)` returns updates for `apiUrl`, `lastTestDate`, `testingFrequency`, `testingFrequencySource`, and `controlType`, using only the latest confirmed provider's retrieval URL.
- `buildAssessorOverride(control, status, reason, signedInUser, date)` returns the four `assessor-*` fields; `hasGuardianEvidenceAfterOverride(control)` reports whether a newer Guardian run exists.

- [ ] **Step 1: Write failing data-rule tests.** Add `recognizesGuardianHistoryByProviderAndGeneratedAt`, `doesNotClassifyDirectApiHistoryAsGuardian`, `usesGuardianDailyFrequencyUnlessAssessorChangedIt`, `setsGuardianControlTypeOnlyWhenEmpty`, `usesLastConfirmedProviderRetrievalUrl`, `keepsAssessorOverrideAcrossGuardianRuns`, `usesOverrideAsEffectiveStatus`, and `flagsNewEvidenceAfterOverride`. Assert the exact `daily`, `guardian`, and `assessor` values from the design.
- [ ] **Step 2: Run the tests and verify failure.** Run `node --test test_cases/scripts/guardian-control-data.test.mjs`. Expected: FAIL because the shared data rules do not yet exist.
- [ ] **Step 3: Implement the shared data rules.** Create the named service functions. On confirmation, set `apiUrl` to the configured endpoint's `/assessments/{provider}/{runId}/{targetId}` URL, set `lastTestDate` from `generatedAt`, set frequency to `daily` only when empty, legacy Guardian text, or previously Guardian-managed, and set type only if empty. Keep the assessor override props untouched.
- [ ] **Step 4: Integrate confirmation and identity.** In `GuardianAssessment.jsx` and `App.jsx`, apply these updates to the confirmed revision before finalization. When an override is set, use `buildAssessorOverride` with the signed-in identity, reason, and date; do not accept a user-entered identity or add a new group restriction. Mark subsequent overrides as stale when `hasGuardianEvidenceAfterOverride` is true. Warn before replacing non-empty manual evidence, and mark reviewer-edited frequency as assessor-managed.
- [ ] **Step 5: Run the focused tests.** Run `node --test test_cases/scripts/guardian-control-data.test.mjs`. Expected: all confirmation and override-preservation cases pass.

## Task 4: Use One Guardian View Across Control Editors

**Files:**
- Create: `frontend/src/components/GuardianControlEvidence.jsx`
- Modify: `frontend/src/components/ControlItem.jsx`
- Modify: `frontend/src/components/ControlItemCCM.jsx`
- Modify: `frontend/src/components/ControlEditModal.jsx`
- Test: `test_cases/guardian-automated-control-testing.spec.js`

**Interfaces:**
- `GuardianControlEvidence` receives the control, effective status, update callback, and signed-in user identity. It renders Guardian data read-only except the existing assessor-editable frequency/objective and the new status-override action.
- All three editor surfaces use Guardian history as the source selector. Controls without Guardian history keep their current direct-API/manual experience.

- [ ] **Step 1: Write failing browser coverage.** Add tests named `guardianControlShowsSourceUrlFrequencyAndEvidence`, `guardianHistoryNeverShowsInvalidDate`, `guardianOverrideShowsReasonIdentityAndNewerEvidence`, `manualEvidenceReplacementRequiresConfirmation`, `directApiControlRetainsFetchWorkflow`, and `guardianControlRemainsReadableInLightAndDarkThemes`. Assert visible labels and values, no `Invalid Date`, keyboard-operable controls, visible focus, readable light/dark states, and unchanged direct-API behavior.
- [ ] **Step 2: Run the tests and verify failure.** Run `npx playwright test test_cases/guardian-automated-control-testing.spec.js`. Expected: Guardian-result and override assertions fail; direct-API baseline remains the regression reference.
- [ ] **Step 3: Implement the shared Guardian panel.** Show Guardian source, effective status and Guardian result, read-only retrieval URL with copy action, last-test date, procedure, evidence summary, expandable full evidence per provider, and history rows with provider/target/run/result/applied status. Show `Date unavailable` for malformed legacy timestamps.
- [ ] **Step 4: Wire all editor surfaces and frequency option.** Use the shared panel in `ControlItem.jsx`, `ControlItemCCM.jsx`, and `ControlEditModal.jsx`; add `daily` to the testing-frequency choices. Retain the current direct-API Fetch Data control, gateway notice, and history layout for controls without Guardian history.
- [ ] **Step 5: Run the browser tests.** Run `npx playwright test test_cases/guardian-automated-control-testing.spec.js`. Expected: all five browser tests pass in the existing application theme and test harness.

## Task 5: Verify the Complete Workflow and Hand Off the Guardian Contract

**Files:**
- Modify: `docs/GUARDIAN_HANDOVERS.md`
- Verify: `.github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh`
- Verify: `frontend` production build and lint; focused Node and Playwright tests from Tasks 1–4.

**Interfaces:**
- Guardian contract v2 and the back-matter/resource-link shape are documented as an **action required** handover. The Guardian checkout remains read-only from this task.
- The handover records exact PASS, FAIL, or INCOMPLETE outcomes; it never describes mocked or test-only authentication as real sign-in.

- [ ] **Step 1: Run focused Node tests.** Run `node --test test_cases/scripts/guardian-oscal-roundtrip.test.mjs test_cases/scripts/guardian-assessment-contract.test.mjs test_cases/scripts/guardian-control-data.test.mjs`. Expected: all focused tests pass.
- [ ] **Step 2: Run browser workflow and frontend checks.** Run `npx playwright test test_cases/guardian-automated-control-testing.spec.js`, `npm --prefix frontend run lint`, and `npm --prefix frontend run build`. Expected: all browser tests, lint, and production build pass.
- [ ] **Step 3: Run the required three-party integration script.** With an approved real SSP available, run `GUARDIAN_ACCEPTANCE_REPORT=/path/to/real/SSP.json .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full`. Expected: record the script's exact PASS/FAIL/INCOMPLETE result and printed test counts for Guardian, Okta, Authentik, browser workflow, frontend build, and diff check. Do not treat INCOMPLETE as a pass.
- [ ] **Step 4: Complete manual sign-in verification.** Because this change touches the Guardian page, ask the owner to sign in with Okta and Authentik (Generic SSO) and verify the Guardian page. Record each as done or not done; do not claim a real login based on mocked tests.
- [ ] **Step 5: Write and send the handover.** Add the action-required entry at the top of `docs/GUARDIAN_HANDOVERS.md` using the repository template, including contract-v2 details and the exact test receipt. Find and verify the current Guardian coding-assistant session, then send a concise handover message. Do not edit the Guardian repository.
- [ ] **Step 6: Run final diff validation.** Run `git diff --check`. Expected: no whitespace errors; review the final diff to ensure it contains only this feature's changes and does not include unrelated pre-existing work.

## Completion Notes

- Contract v1 remains usable during rollout. Strict app exports must pass the bundled schema before v2 is available.
- The Guardian full-evidence resource format and any Guardian-side patch/finalization changes require the other repository's owner; implementation here must not claim end-to-end v2 support until that handover is completed and verified.
- Do not commit unrelated pre-existing work with this feature. Use the repository's Development branch workflow when an implementation commit is explicitly requested.
