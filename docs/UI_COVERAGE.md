<!--
Concept: Mukesh Kesharwani
Contact: mukesh.kesharwani@adobe.com
-->

# UI redesign verification coverage

The comparison uses Chrome with the real React/CSS app and synthetic session
and API fixtures. There are 23 matching before/after captures, delivered
separately from the repository. The after run measured 178 enabled fields
across captures (repeated across themes and viewports). None failed the
sampled entered-text, placeholder or field-background boundary thresholds.
No sampled label failed after the comparison upload labels were fixed. No
captured page had document-level horizontal overflow. These are computed
style measurements, not a full screenshot-pixel, assistive-technology, or
native-widget conformance audit.

| Destination | Evidence | Not yet verified |
| --- | --- | --- |
| `/` login | Light desktop capture, mock sign-in error handling, owner-confirmed real Okta and Authentik sign-ins | Dark capture, saved credential autofill, local password sign-in |
| `/auth/okta/callback`, `/auth/callback` | Mocked identity flows; owner confirmed both real sign-ins | Callback loading and denied/error presentation in both themes |
| Workflow chooser and account menu | Light desktop/dark mobile captures, scenario navigation | All menu actions by keyboard and role |
| Start/load report, catalogue and CCM | Fresh and existing-report navigation; shared report-start heading passed contrast and size checks in desktop light and mobile dark | All catalogue sources, CCM import outcomes, upload and failure states in both themes |
| System Information | Light/dark component captures and contrast/Tab tests | Validation, read-only and mobile variants across roles |
| Controls workbench | Existing report flows enter the editor; risk field behavior tested | Every filter, bulk action, evidence and ownership editor, no-results and read-only states |
| Control edit dialog | Risk tab light/dark desktop and dark mobile; persisted risk selections tested | Remaining tabs, modal focus restoration and all states |
| Control suggestions and external fetches | Mocked gateway routing checks | Loading, errors and successful external apply in both themes |
| Guardian prompt, assessment and revision | Mocked yes/no, pagination, preview, persist/adopt and download; real cached provider checks passed with both test-only identity shapes; owner confirmed real IdP sign-ins and Guardian page | Rendered contrast for all states |
| Export, validation and Guardian Apply | Strict-export warning and Guardian revision download tests | All format options, validation actions, Guardian Apply and error/confirmation states |
| Autosave, resume, integrity and unavailable-database dialogs | Not independently rendered for sign-off | All states, breakpoint and keyboard checks |
| Comparison | Light/dark component captures; chooser navigation tested | Complete populated comparison workflow and mobile keyboard pass |
| Settings: SSO, Slack, AI, Database, Guardian, API Gateway | Shared card styles compared across all six tabs in desktop light and mobile dark; all six captured at 390 px dark and 1440/2560 px light; real popout resize/close checked at 390/1024/1440/2560 px in both themes; Guardian mocked save/reset, target add/remove, role restrictions and validation; Gateway routing checks | All nested configurations, vendor states, live tests and integration writes |
| User management | Table and form styles migrated | Creation, edit, role, deletion, modal and error states |
| `/guardian-local-demo`, global error fallback and retained auxiliary UI | Not independently rendered for sign-off | Full visual and interaction pass |

Configured production build passed. Final Chrome browser suite: 52 passed.
A follow-up Guardian card check passed 19 focused Chrome tests. The renders
had no horizontal overflow at 1440 px (light) or 390 px (dark): the 56 card
text elements per theme had at least 6.07:1 contrast, and the 18 enabled fields
per theme had at least 13.94:1 text and 4.12:1 border-to-field contrast.

The shared Settings/Gateway follow-up passed 21 focused Chrome tests and three
capture/contrast checks. Gateway and Guardian renders measured at least 4.90:1
for sampled labels/helper text/headings, 13.94:1 for enabled field text, and
4.12:1 for field borders. No horizontal overflow was measured. The popout is
the viewport width minus 40 px, not a fixed 900 px. The isolated Guardian
wrapper and production build passed. Real IdP sign-ins were not repeated.
Focused component lint retains the pre-existing SSO `requestAnimationFrame`
`no-undef` error; this follow-up does not claim a clean lint run.

The OAuth/OIDC, SAML, AI and workflow-title follow-up passed 29 focused Chrome tests, including
rendered heading/card parity and foreground/background contrast for displayed
headings, labels, helper text, explanatory banners, enabled fields, placeholders and control borders
at 1440 px light and 390 px dark. Four OAuth helper texts failed dark contrast
before their inline fixed colour was removed. SSO banner titles also failed
contrast in both themes before switching to their semantic foreground. The
scoped shared-stylesheet Hallmark pass reports zero FAIL and two WARN
(intentionally matching settings cards and unbalanced utility headings);
Hallmark rendering is not established by that stylesheet-only command.
The isolated Guardian wrapper
passed: 121 Guardian/auth tests, 42 IdP tests (one skipped), both cached-evidence
identity shapes, 23 mocked browser tests, production build and login smoke.
Real Okta/Authentik sign-ins and live configuration writes were not repeated.
The fresh-report navigation checks also verify the requested workflow title,
"Fresh Deployment for New Adobe's Solution Platform Implementation", in both
tested theme/viewport combinations.

The Platform Settings refactor replaced five per-tab stylesheets
(`Settings.css`, `SSOIntegration.css`, `AIIntegration.css`,
`DatabaseIntegration.css`, `MessagingConfiguration.css`) with shared components
and one scoped stylesheet. Its generic guard covers all eight views (six tabs,
with SSO's OAuth/OIDC and SAML inner tabs) in light at 1440 px and dark at
390 px: card, header, title, intro and toggle styles were identical, cards were
aligned, nothing overflowed, and rendered text, placeholder and field-border
contrast met 4.5:1, 4.5:1 and 3:1 (disabled controls and checkboxes are not
measured). All 62 Chrome tests in the five browser suites passed. The deleted
stylesheets had leaked unscoped rules into other screens. A comparison of 16
screens with and without them found layout-only changes and no colour changes.
The stacked field and icon-button layouts those screens relied on are now
shared in `controls.css`; the remaining changes remove leaks (block `strong`
inside info boxes, button styles on icon spans, Messaging's button padding).
The previously unstyled Multi-Report Verify button now uses the shared
secondary button. Not verified: live saves and tests against real IdPs, Slack,
databases or AI engines; native autofill; non-Chrome browsers.

Hallmark's static pass reported 1,209 FAIL, 15 REFLEX, 92 WARN; its Puppeteer
render tier was unavailable.
Configured ESLint did not pass (24 errors, 274 warnings); no standalone type
check is configured. This report is not an application-wide WCAG sign-off.
