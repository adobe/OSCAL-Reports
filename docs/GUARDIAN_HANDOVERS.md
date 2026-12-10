<!--
Concept: Mukesh Kesharwani
Contact: mukesh.kesharwani@adobe.com
-->

# Guardian change handovers

Ledger of changes to the OSCAL Reports application handed over to the Guardian coding assistant
(`/Users/mkesharw/Documents/GuardianAgent`), newest first. Process, classification rules and the entry template are in
the workspace skill `.github/skills/guardian-integration-handover/`. Each entry records what changed, the effect on the Guardian
contract, any action requested, and an honest test receipt (real versus mocked versus test-only authentication).

No secrets, tokens, passwords or report contents belong here. Mark every fact VERIFIED, UNKNOWN or PROPOSED.

Related: [GUARDIAN_ASSESSMENTS.md](GUARDIAN_ASSESSMENTS.md) (consumer guide), [GUARDIAN_DEPLOY_INPUTS.md](GUARDIAN_DEPLOY_INPUTS.md) (deploy inputs and owner items).

<!-- Add new entries directly below this line, above older ones. -->

## 2026-12-10: Development PR 127 conflict resolution

**Classification (VERIFIED):** informational.
**From (VERIFIED):** OSCAL Reports assistant, Development at `fe14503`, merging Main at `416cd34`.
**To (VERIFIED):** Guardian coding assistant in the verified GuardianAgent checkout session.

### What changed

VERIFIED: Merged Main into Development using Development-side conflicting hunks. Application and Terraform source match Main after PR 128; only handover documentation, the Development frontend lockfile and regenerated CycloneDX 1.5 SBOM differ (557 components). Preserved the preceding PR 128 handover instead of dropping it.

### Effect on the Guardian contract

VERIFIED: No additional application, endpoint, payload, identity or configuration contract change. Earlier provider action items remain open.

### Action requested from Guardian

VERIFIED: None for this branch reconciliation.

### Test receipt

VERIFIED: `bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full` ran freshly in the isolated Development merge: 71 backend suites passed (690 passed, 1 skipped); combined Okta/Authentik suites passed (42 passed, 1 skipped); 26 mocked browser workflows passed; frontend build, isolated server smoke and whitespace passed. Real-cache Guardian identities/denials were SKIPPED because no SSP path was supplied. Overall result: **INCOMPLETE**, not PASS.

VERIFIED: `npm audit --json`, `npm --prefix backend audit --json` and `npm --prefix frontend audit --json` each reported zero vulnerabilities. Root, backend and frontend `npm ci` passed; the existing backend postinstall security patch was applied.

VERIFIED: The user previously confirmed both real sign-ins and explicitly authorized this PR's squash merge with inherited ShellCheck failures, the real-cache gap and Terraform findings documented. Existing ShellCheck failures affect four files; the preceding PR 128 audit reported 24 Checkov and 17 Trivy findings (not deduplicated). No Terraform source changed relative to Main; that audit was not rerun.

### Not verified

VERIFIED: No real-cache Guardian run, live endpoint or AWS operation. Failed inherited GitHub shell checks are not passes. SBOM generation succeeded but usage/reachability slices were unavailable.

### Rollback

PROPOSED: Revert the eventual squash commit through the reviewed workflow.

### Open items and blockers

UNKNOWN - owner must supply: an approved SSP path and disposition of inherited shell/static-infrastructure findings. VERIFIED: No Guardian checkout file was modified; the original OSCAL checkout's uncommitted handover remains untouched.

## 2026-12-10: PR 128 conflict resolution and squash preparation

**Classification (VERIFIED):** informational.
**From (VERIFIED):** OSCAL Reports assistant, PR 128 head plus local commit `fe14503`, merging `Main` at `8b7c96d`.
**To (VERIFIED):** Guardian coding assistant in the verified GuardianAgent checkout session.

### What changed

VERIFIED: Resolved conflicts in favor of the PR/head branch while retaining non-conflicting Main changes. Kept the PR's deletion of `scripts/push-and-merge-main.sh` and its backend lockfile, which passes `npm ci`; removed a duplicate workflow step introduced by the merge. Regenerated `docs/sbom.json` as CycloneDX 1.5 (557 components). The original checkout's unrelated uncommitted handover entry was not included.

### Effect on the Guardian contract

VERIFIED: Conflict-resolution fixes add no endpoint, payload, identity or configuration contract changes beyond the existing PR. Earlier provider action items remain open.

### Action requested from Guardian

VERIFIED: None for conflict resolution. The handover notification was submitted to the verified Guardian session; delivery is asynchronous.

### Test receipt

| Check | Result | Evidence type |
| --- | --- | --- |
| Full backend suite | VERIFIED: 71 suites passed; 690 passed, 1 skipped | real code, mocked upstream |
| Okta + Authentik IdP suites | VERIFIED: 5 suites passed; 42 passed, 1 skipped combined | mocked IdPs |
| Guardian with both token shapes and Authentik denials | VERIFIED: SKIPPED; no approved SSP path supplied | real-cache harness not exercised |
| Manual real sign-in | VERIFIED: user confirmed both Okta and Authentik | user confirmation, not tool-observed |
| Browser workflow | VERIFIED: 26 passed | mocked Guardian responses |
| Guardian/deployment script regressions | VERIFIED: 47 passed | synthetic fixtures and local processes |
| Frontend build, isolated server smoke, whitespace | VERIFIED: PASS | real build, temporary users/config |
| Dependency scans | VERIFIED: root, backend and frontend each reported zero vulnerabilities | npm audit |
| Terraform static scan | VERIFIED: 24 Checkov and 17 Trivy findings; zero execution errors | separate, non-deduplicated evidence sets |
| Terraform formatting | VERIFIED: PASS | terraform fmt -check -recursive |

VERIFIED commands: `bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full`; `node --test test_cases/scripts/operator-script-layout.test.mjs test_cases/scripts/alb-hsts.test.mjs test_cases/scripts/emissary-tags.test.mjs test_cases/scripts/splunk-forwarding-health.test.mjs test_cases/scripts/guardian-control-data.test.mjs test_cases/scripts/guardian-assessment-contract.test.mjs`; `npm audit --json`; `npm --prefix backend audit --json`; `npm --prefix frontend audit --json`; `terraform -chdir=terraform fmt -check -recursive`.

VERIFIED overall integration result: **INCOMPLETE**, not PASS. The user explicitly authorized squash merging with the real-cache gap and Terraform findings documented.

### Not verified

VERIFIED: No real-cache Guardian run, live provider endpoint or AWS operation. Static CIS AWS Foundations v5.0.0 Level 1 evidence: 1 FAIL_EVIDENCE and 40 NOT_ASSESSED controls, not compliance. The audit excludes environment symlinks and does not validate Terraform with providers. SBOM generation succeeded but reported unavailable usage/reachability slices.

### Rollback

PROPOSED: Revert the eventual squash commit through the normal reviewed workflow.

### Open items and blockers

UNKNOWN - owner must supply: an approved SSP path for the skipped harness and disposition of existing infrastructure findings. VERIFIED: No Guardian checkout file was modified; tests used a temporary sibling symlink to the existing provider checkout.

## 2026-12-10: Visible Control Types, soft raised buttons and shared Guardian page width

**Classification (VERIFIED):** informational.
**From (VERIFIED):** OSCAL Reports assistant, repository state `uncommitted`.
**To (VERIFIED):** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`).

### What changed

VERIFIED: All three editors share Control Type options, including previously invisible imported values. Guardian confirmation fills missing or legacy-placeholder types on updated controls and existing Guardian-history controls, while retaining recorded types. A structured check of the supplied generated report found exactly three type-only corrections; its source bytes and other properties were preserved.

VERIFIED: Native buttons and `.btn` links share one raised-button cascade layer and semantic tokens. Secondary actions use soft blue-grey with dark text; primary/destructive actions use muted rose, success actions mint and warning actions cream. Both themes retain readable foreground/background pairs, gentler elevation, pressed/focus/disabled/selected states and reduced-motion behavior. Conflicting global editor/settings button rules were removed. Guardian page and navigation now fill the shared application container; warning/evidence borders use semantic tokens.

VERIFIED: At the owner's explicit choice, retrieval now loads up to 180 unique runs per click, not a 180-day filter. `Load more runs` retains older history. Boundary, deduplication, leftover-page buffering and target-change tests use the 180-run threshold; one 200-record response is sufficient for the first batch rather than the previous two requests.

### Effect on the Guardian contract

VERIFIED: No change to endpoints, request/response shapes, provider projection, tokens, claims, groups, grants, environment variables or host rules. Control Type defaults are applied by the consumer after validating the provider patch, not requested from Guardian. Existing manual/hybrid/custom types remain unchanged. The preview discloses the additional defaults before confirmation.

### Action requested from Guardian

VERIFIED: None for this change. The provider-v2 action items in the preceding handover remain open.

### Test receipt

| Check | Result | Evidence type |
| --- | --- | --- |
| Full backend suite, earlier snapshot before the width/palette refinements | VERIFIED: 71 suites; 690 passed, 1 skipped | real backend code, mocked upstream |
| Final backend Guardian/auth suites | VERIFIED: 121 passed | real code, mocked upstream |
| Final Okta + Authentik IdP suites | VERIFIED: 42 passed, 1 skipped | mocked IdPs, role/token/endpoint wiring |
| Guardian with both token shapes | VERIFIED: PASS, including required Authentik 401/403 denials | real local cached assessments and provider gateway, test-only auth |
| Manual real sign-in | UNKNOWN - owner must supply: Okta not confirmed; Authentik not confirmed. Confirmation prompt was interrupted. | user confirmation required |
| Final browser suite | VERIFIED: 78 passed across all five browser test files | real React/CSS; mocked APIs and Guardian responses |
| Final integration-wrapper browser workflow | VERIFIED: 26 passed | mocked Guardian responses, real local acceptance report |
| Consumer confirmation/contract tests | VERIFIED: 15 passed | synthetic fixtures, real helpers |
| Production frontend build and isolated server smoke | VERIFIED: PASS | real build/server, temporary users/config |
| Whitespace | VERIFIED: `git diff --check` passed | working diff |
| Frontend lint | VERIFIED: 23 errors, 307 warnings; not clean | repository's existing lint configuration |
| Dependency scan | VERIFIED: not applicable; no dependencies changed by this entry | |

VERIFIED commands: `node --test test_cases/scripts/guardian-control-data.test.mjs test_cases/scripts/guardian-assessment-contract.test.mjs`; `OSCAL_BROWSER_CHANNEL=chrome npx --no-install playwright test test_cases/e2e --workers=1 --reporter=line --output /tmp/oscal-soft-buttons`; `GUARDIAN_ACCEPTANCE_REPORT=<approved local SSP> bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh`. Overall integration result: **PASS**, not proof of real sign-in.

VERIFIED before the Development check-in: the same wrapper with `--full` passed (71 backend suites, 690 passed and 1 skipped; 42 IdP tests passed and 1 skipped; both test-only Guardian identities and required denials; 26 mocked browser workflows; production build and server smoke). Manual real sign-in: Okta not confirmed; Authentik not confirmed. This check-in contains the 180-run batch limit, not the approved but unimplemented rolling 180-day filter.

### Coverage and not verified

VERIFIED: Browser coverage includes all three workflow entries/navigation, report-start/system-information fields, comparison risk editing, SSO label readability, Platform Settings viewport behavior, Guardian settings, all three control editors, evidence/override/export-reload workflows and shared button variants. Guardian container dimensions match the shared container within one pixel at 1600, 2560 and 390 pixels in both themes. Button text contrast is at least 4.5:1 for enabled/selected variants; disabled text is at least 3:1. Tests wait for existing entrance animations to finish before screenshots and contrast assertions.

UNKNOWN - owner must supply: real Okta/Authentik sign-ins, live provider-v2 support, deployed UI behavior, every settings action and every application screen/state under real data. VERIFIED: The final application-wide Hallmark rendered audit remains red (916 FAIL, 7 REFLEX, 85 WARN); this is not an application-wide accessibility-completion claim. The shared button stylesheet has no reported FAIL or REFLEX; its hover-lift warning is intentional because the owner requested raised buttons. Synthetic before/after evidence remains in the session workspace, not this repository.

### Rollback

PROPOSED: Remove the shared button-layer import and its stylesheet/tokens; restore only this entry's removed visual rules. Restore the previous Guardian width caps and remove the type-options/defaulting changes if reverting this change. Do not discard the preceding Guardian feature or unrelated dirty work.

### Open items and blockers

VERIFIED: No Guardian checkout edits or live AWS actions. Handover message accepted for processing in the verified Guardian checkout session; reply not required for this informational entry. UNKNOWN - owner must supply: remaining manual sign-in and preceding provider-v2 action items.

## 2026-12-10: Guardian Testing & Evidence in the control editor

**Classification (VERIFIED):** action required. **From (VERIFIED):** OSCAL Reports assistant, repository state `uncommitted`. **To (VERIFIED):** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`).

### What changed

VERIFIED: All three control editors use the same Guardian Testing & Evidence panel. OSCAL confirms the retrieval URL, a Daily frequency unless an assessor set it, and the control type if blank. Local assessor overrides remain separate from Guardian's status; bulk updates and suggestions do not change it. Editor autosave retains linked evidence. Report export keeps bare names and preserves linked resources, requirement UUIDs, and the effective status.

### Effect on the Guardian contract

VERIFIED: Guardian's documented v1 API remains the default. No change to tokens, claims, groups, grants, endpoint paths, host rules, or environment variables. OSCAL adds `retrievalUrl` from the configured endpoint and the actual result request path; it does not need Guardian to supply it.

VERIFIED (consumer v2 implementation; provider support not yet verified):

- Advertise `previewContractVersion: "2"` on the existing `contractVersion: "1"` assessment result. OSCAL then sends `contractVersion: "2"` with `returnPatch: true` to `/ssp/preview` and requires a `contractVersion: "2"` response.
- The v2 projection has the v1 UUID, `metadata.props`, and eligible `implemented-requirements` with `control-id` and `props` (when present). It adds `links` (array, including `[]`) to each projected requirement and `back-matter.resources` (array, including `[]`) containing only resources referenced by `rel: "evidence"` links on those controls.
- The response retains v1 `assessmentHash`, `inputHash`, `outputHash`, `updated`, `changes[]` (`controlId`, `before`, `after`), `metadataProps`, and `metadataLastModified`. It also includes `changes[].links: {before, after}` and `backMatter.resources: {before, after}`, each side an array. `inputHash` is SHA-256 of the JSON-stringified v2 projection. `outputHash` hashes that projection with the reviewed property, link, metadata, and resource changes applied. Request/response key order and array order must match the v2 shape hashed by the consumer.
- Add one evidence resource per affected control/provider/run, with a UUID, optional title, multiline `description`, and exactly four `props` (`provider`, `target-id`, `run-id`, `generated-at`) in `https://guardian.keekar.au/ns/oscal-evidence`. Link with `{href: "#<resource-uuid>", rel: "evidence", text: "<display text>"}`. Only replace previous evidence for the same provider/target on that control, and do not change a resource referenced elsewhere. Keep other resources, links, and assessor-owned properties unchanged.
- Both versions may change only these control properties: `implementation-status`, `evidence`, `testing-procedure`, `testing-frequency`, `last-test-date`, and `api-data-history`. For an exported report with an assessor override, the projected `implementation-status` uses the original Guardian status, not the override.

### Action requested from Guardian

1. PROPOSED: Implement and test the opt-in v2 shape against OSCAL consumer fixtures before advertising it. Keep v1 available for existing consumers.
2. PROPOSED: Write single-line `evidence` and `testing-procedure` summaries and keep the full text in the linked resource. Stop setting `testing-frequency` or set it only if empty. Retain `last-test-date` and the existing history fields. No deployment is requested.

### Test receipt

| Check | Result | Evidence type |
| --- | --- | --- |
| Full backend | VERIFIED: 690 passed, 1 skipped; 71 suites | Real local code; upstreams mocked |
| Okta and Authentik IdP flows | VERIFIED: 42 passed, 1 skipped across both providers; not reported separately | Mocked IdPs |
| Guardian with both token shapes | VERIFIED: both passed, including the required 401 for missing custom scope and 403 for non-member group | Real cached v1 evidence and real local provider code; test-only authentication |
| Manual real sign-in | UNKNOWN - owner must supply: Okta not done; Authentik not done | User confirmation required |
| Browser | VERIFIED: 23 Guardian workflow and 20 editor checks passed | Mocked Guardian, real browser/components |
| Consumer contract and confirmation | VERIFIED: 13 passed | Synthetic OSCAL and assessment fixtures |
| Build and smoke | VERIFIED: production build, isolated server smoke and `git diff --check` passed | Local |
| Dependency scan | VERIFIED: not applicable to this feature; no dependency changes | Feature diff |

Command: `GUARDIAN_ACCEPTANCE_REPORT=<owner-approved local SSP> bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full`. **Overall integration result: PASS.** Original acceptance file checksum unchanged.

### Not verified

VERIFIED limitations: Guardian-side v2 is not deployed or exercised by the real-cache harness, real IdP sign-ins were not performed, and the strict export check used the application validator, not NIST `oscal-cli`. App-wide Hallmark and frontend ESLint are not clean due to existing findings outside this feature.

### Rollback

PROPOSED: Disable the provider's v2 advertisement to keep using v1. To remove the consumer feature, revert only its changes, not unrelated changes in this worktree. Existing source files are untouched; keep exported copies of confirmed revisions.

### Open items and blockers

UNKNOWN - owner must supply: Guardian v2 acceptance and real Okta/Authentik sign-in confirmation.

## 2026-12-10: Splunk forwarding health monitoring

**Classification (VERIFIED):** none. **From (VERIFIED):** OSCAL Reports assistant, repository state `uncommitted`. **To (VERIFIED):** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`).

### What changed
VERIFIED: Added Splunk forwarding health metrics and alarms, CI regression tests for forwarding health and Emissary tags, and the operations runbook. No Guardian integration code changed.

### Effect on the Guardian contract
VERIFIED: No change to Guardian endpoints, payloads, tokens, claims, groups, or `OSCAL_GUARDIAN_*` configuration; this infrastructure monitoring cannot affect the Guardian contract.

### Action requested from Guardian
VERIFIED: None.

### Test receipt
VERIFIED: `verify-guardian-integration.sh` returned PASS with the previously approved local SSP. Guardian/auth suites: 121 passed. The combined Okta/Authentik IdP suite: 42 passed, 1 skipped (per-provider counts were not separately reported). Both real-cache harness token shapes and the required 401/403 denials passed with test-only authentication; 23 mocked browser tests passed; frontend build and `git diff --check` passed. Focused Node tests: 32 passed, 0 failed. Terraform formatting/validation, Bash syntax and ShellCheck passed. Dependency scan: not applicable (no package changes).

Command run: `.github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh` with the previously approved local acceptance report; its exact path is not retained in this session summary.
Overall result: PASS.

### Not verified
VERIFIED: Manual real sign-in was not done (no sign-in or Guardian page changes). No live AWS deployment, Splunk indexing, or SNS delivery was exercised.

### Rollback
PROPOSED: Revert this change's Splunk health probe, alarm/IAM/SSM wiring, CI tests and runbook update. No live AWS changes were applied.

### Open items and blockers
VERIFIED: None for Guardian. UNKNOWN - owner must supply an existing SNS topic ARN and confirmed subscriber if external alarm notifications are required.

## 2026-12-10: Terraform formatting and CI format gate

**Classification (VERIFIED):** none. From OSCAL Reports assistant, state
`uncommitted`, to the Guardian coding assistant.

VERIFIED: `terraform fmt` applied whitespace-only changes to five root Terraform
files (`git diff -w` is empty); `terraform validate` succeeds. Shell Script
Validation now runs `terraform fmt -check -recursive` when `.tf` or `.tfvars`
files change. No resource, Guardian endpoint, token, group or `OSCAL_GUARDIAN_*`
change. Guardian action requested: none.

VERIFIED: `verify-guardian-integration.sh` with the previously approved local SSP
returned PASS: Guardian/auth 121 passed; mocked Okta/Authentik 42 passed, one
skipped; Okta-shaped and Authentik-shaped test-only harness passed; mocked
Guardian browser 23 passed; build, whitespace and login smoke passed; report
checksum unchanged. Real Okta/Authentik sign-in: not done.

## 2026-12-09: EC2 cron job renamed to oscal-scheduled-maintenance

**Classification (VERIFIED):** none. From OSCAL Reports assistant, state
`uncommitted`, to the Guardian coding assistant.

VERIFIED: `scripts/ec2_automation.sh` is now `scripts/oscal-scheduled-maintenance.sh`
(its env file, logs and throttle state files follow). `deploy-to-ec2.sh` replaces
the old cron entry and removes the old script and env file. Infrastructure comments
only in Terraform; no Guardian endpoint, token, claim, group or `OSCAL_GUARDIAN_*`
change. Guardian action requested: none.

VERIFIED: `verify-guardian-integration.sh` with the previously approved local SSP
returned PASS: Guardian/auth 121 passed; mocked Okta/Authentik 42 passed, one
skipped; mocked Guardian browser 23 passed; build, whitespace and login smoke
passed; report checksum unchanged. Real Okta/Authentik sign-in: not done.

## 2026-12-09: Slack and Database enable switches use the shared toggle

**Classification (VERIFIED):** none. From OSCAL Reports assistant, state
`uncommitted`, to the Guardian coding assistant.

VERIFIED: The Slack messaging, Slack notifications and Database enable
checkboxes are now the shared Platform Settings header toggle. The same state
fields and save handlers are used; Guardian settings, authentication, tokens,
claims and API payloads are unchanged. Guardian action requested: none.

VERIFIED: Isolated
`GUARDIAN_ACCEPTANCE_REPORT=<previously approved local SSP> bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh`
returned PASS at 08:21Z: Guardian/auth 121 passed; mocked Okta/Authentik 42
passed, one skipped; real cached provider code passed with both test-only
identity shapes; mocked Guardian browser 23 passed; build, whitespace and login
smoke passed; acceptance report checksum unchanged. 63 focused Chrome tests
passed. Not verified: real Okta/Authentik sign-in (not done), live saves.

## 2026-12-09: Shared Platform Settings layout for all tabs

**Classification (VERIFIED):** none. From OSCAL Reports assistant, state
`uncommitted`, to the Guardian coding assistant.

VERIFIED: Presentation-only refactor. All six Platform Settings tabs,
including Guardian Agent Integration, now use shared layout components
(`frontend/src/components/settings/SettingsLayout.jsx`) and one scoped
stylesheet; five per-tab stylesheets were deleted. Guardian field names,
handlers, save/reset calls, API payloads, authentication, claims, groups,
tokens and `OSCAL_GUARDIAN_*` settings are unchanged. Guardian action
requested: none.

VERIFIED: Isolated
`GUARDIAN_ACCEPTANCE_REPORT=<previously approved local SSP> bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh`
returned PASS at 08:14Z: Guardian/auth 121 passed; mocked Okta/Authentik 42
passed, one skipped; real cached provider code passed with both test-only
identity shapes; mocked Guardian browser 23 passed; production build,
whitespace and isolated login smoke passed. The acceptance report checksum was
unchanged. 62 focused Chrome tests passed.

Not verified: real sign-in not repeated (Okta: not done; Authentik: not done);
live Guardian authentication and live saves. No deployment or AWS changes.

## 2026-12-09: Align OAuth, SAML and AI settings content

**Classification (VERIFIED):** none. From OSCAL Reports assistant, state
`uncommitted`, to the Guardian coding assistant.

VERIFIED: Shared Platform Settings CSS now covers OAuth/OIDC and SAML headings,
SAML group cards/dividers, semantic SSO subtab selection and banners, and
full-width embedded SSO/AI content. Removed fixed inline OAuth helper colours
that failed dark-theme contrast. Also updated the fresh deployment chooser title
to "Fresh Deployment for New Adobe's Solution Platform Implementation".
Authentication, claims, groups, tokens, API
payloads, permissions, field handlers and Guardian configuration are unchanged.
Guardian action requested: none. Rollback: revert only this presentation
follow-up, retaining earlier shared-settings work.

VERIFIED: 29 focused Chrome tests passed, including rendered light/dark
contrast and card alignment. Isolated
`GUARDIAN_ACCEPTANCE_REPORT=<previously approved local SSP> bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh`
returned PASS at 04:27Z: Guardian/auth 121 passed; mocked Okta/Authentik 42 passed,
one skipped; real cached provider code passed with both test-only identity
shapes and required 401/403 denials; mocked Guardian browser 23 passed;
production build, whitespace and isolated login smoke passed. The acceptance
report checksum was unchanged. No dependencies or backend logic changed.
VERIFIED: Scoped Hallmark stylesheet check: zero FAIL, two WARN (matching card
recipes and utility heading wrapping are intentional); its render tier was
not run. Focused lint retains the pre-existing SSO `requestAnimationFrame`
`no-undef` error; no clean-lint claim.

Not verified: real sign-in not repeated (Okta: not done; Authentik: not done),
live Guardian authentication, live configuration saves, native autofill or
non-Chrome browsers. No deployment or AWS changes performed by this follow-up.

## 2026-12-09: One-hour HSTS promotion without deployment

**Classification (VERIFIED):** informational. From OSCAL Reports assistant,
repository state `uncommitted`, to the Guardian coding assistant.

### What changed

VERIFIED: At the owner's request, promoted the OSCAL HTTPS listener from
`max-age=300` to `max-age=3600`, still host-only, without `includeSubDomains`
or `preload`. Updated `scripts/lib/alb-hsts.sh`, `terraform/alb.tf`, the deployment
script's policy comment, focused tests and current operations guidance so future
deployments retain the one-hour policy. Historical five-minute receipts remain intact.

VERIFIED: Only the HSTS listener attribute was modified by this operation. No
application restart, deployment, listener replacement or Terraform apply was run.
At 03:56Z, six certificate-validated public probes across the homepage,
readiness and login-provider endpoints returned HTTP 200 and exactly
`Strict-Transport-Security: max-age=3600`. Listener configuration, other listener
attributes and all preexisting routing rules were unchanged.

### Effect on the Guardian contract

VERIFIED: No endpoint, payload, delegated-token, claim, group, environment-variable
or Guardian host-rule change. This promotes only the OSCAL browser HSTS lifetime;
Guardian's own ingress and deployment are untouched.

### Action requested from Guardian

VERIFIED: None. Informational only; no action, deployment or reply requested.

### Test receipt

| Check | Result | Evidence type |
| --- | --- | --- |
| HSTS and operator-layout regressions | VERIFIED: 23 passed; new five-minute-to-one-hour regression failed before implementation, then passed | real helper, mocked AWS/curl |
| Shell syntax, ShellCheck, changed-test ESLint | VERIFIED: passed; existing ESLint package-type warning remains | local static checks |
| Changed Terraform formatting and initialized validation | VERIFIED: passed | local Terraform checks; no plan/apply |
| Backend Guardian and auth | VERIFIED: 3 suites, 121 passed | real code, mocked upstream |
| IdP flows: Okta and Authentik | VERIFIED: 5 suites, 42 passed, 1 skipped | mocked IdPs |
| Guardian with both token shapes | VERIFIED: passed, including Authentik 401 missing-scope and 403 non-member denials | real cached assessments, test-only authentication |
| Browser workflow | VERIFIED: 23 passed | mocked Guardian responses |
| Frontend build, whitespace and isolated login smoke | VERIFIED: passed | local build and real isolated backend |
| Terraform audit | VERIFIED: 24 Checkov and 17 Trivy findings, unchanged by ID/file/resource; 0 supported-lockfile CVEs, no execution errors | network-isolated static scan |
| CIS AWS Foundations v5.0.0 Level 1 | VERIFIED: 1 FAIL_EVIDENCE, 40 NOT_ASSESSED; not compliance | partial static mappings |
| Manual real sign-in | VERIFIED: Okta not done; Authentik not done | no authentication-path change |
| Dependency scan | VERIFIED: no dependency changes; separate npm audit not rerun | not applicable to duration promotion |

VERIFIED command: `.github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh`
with the approved real report supplied through `GUARDIAN_ACCEPTANCE_REPORT`.
Overall result: **PASS**, 03:54Z. Existing browser artifacts were preserved and restored.

### Not verified

VERIFIED: Automated IdP and browser checks do not prove real authentication.
Whole-directory Terraform formatting still has existing failures; the changed
Terraform file passes. The scan does not assess live-account CIS compliance.

### Rollback

PROPOSED, only with owner approval: restore `max-age=300` in the helper and
Terraform and change only the live HSTS attribute back. Browsers can retain the
one-hour policy until it expires or a subsequent valid HTTPS response replaces it.
Keep HTTPS working throughout; no rollback was performed.

### Open items and blockers

VERIFIED: A separate priority-10 HTTP-header forward rule appeared during the
before/after observation. This operation issued no rule-create, rule-modify or
rule-delete call and left that additional rule untouched. UNKNOWN - owner must
supply: its origin and intended purpose; routing-set equality is not claimed.

VERIFIED earlier in this session: the deployed certificate expires on
2027-01-21 and ACM reported renewal eligibility `INELIGIBLE`. UNKNOWN - owner must
supply: certificate renewal/replacement arrangements. This remains an owner item,
not resolved by increasing HSTS.

## 2026-12-09: Live five-minute HSTS activation without deployment

**Classification (VERIFIED):** informational. From OSCAL Reports assistant,
repository state `uncommitted`, to the Guardian coding assistant.

### What changed

**VERIFIED:** After explicit owner approval, updated only the OSCAL ALB HTTPS:443
listener attribute `routing.http.response.strict_transport_security.header_value`
from empty to `max-age=300` in `us-east-1`. The custom domain resolved to the
Terraform-managed ALB, and the refreshed approved credentials matched its account.
Live verification completed at 03:41Z. No application deployment, EC2 restart,
traffic cutover, listener replacement or Terraform apply ran.

**VERIFIED:** The existing saved state has no `alb_domain_url`, and the configured
`alb_domain_name` is null. The deployment helper now explicitly discovers the
deployed default ACM certificate's concrete domain when the output is unavailable,
without requiring an apply. Wildcard or missing certificate domains fail closed.
Operators need `acm:DescribeCertificate` for that discovery. Terraform continues
to declare the same staged policy for future applies.

### Effect on the Guardian contract

**VERIFIED:** No Guardian endpoint, payload, delegated token, scope, group, host
rule or provider configuration changed. OSCAL browsers now receive a five-minute
HTTPS-only policy. No `includeSubDomains` or `preload` was enabled.

### Action requested from Guardian

**VERIFIED:** None. No execution, deployment or reply requested.

### Test receipt

| Check | Result | Evidence type |
| --- | --- | --- |
| Live ALB HSTS attribute read-back | `max-age=300` | real AWS, owner-approved attribute-only update |
| Unrelated listener attributes, certificate configuration and routing rules | unchanged before/after | real AWS reads |
| Homepage, readiness and login-provider endpoint | 3 baseline HTTP 200 responses; 14 post-change HTTP 200 responses; HSTS observed after propagation | real certificate-validated HTTPS, unauthenticated probes |
| Actual deployment helper | PASS using the existing state and deployed certificate; AWS writes blocked during verification; no update needed | real read-only AWS and HTTPS |
| HSTS/operator-layout regressions | 22 passed, including missing-output/certificate-domain cases | mocked AWS/curl; real helper execution |
| Shell syntax, ShellCheck and changed-test ESLint | PASS; existing ESLint package-type warning remains | local tools |
| Backend Guardian/auth suites | 3 suites, 121 passed | real code, mocked upstream |
| Okta + Authentik flows/configuration | 5 suites, 42 passed, 1 skipped | mocked IdPs |
| Both Guardian token shapes | PASS, including mandatory Authentik 401/403 denials | real cached assessments, test-only auth |
| Guardian browser workflow | 23 passed | mocked Guardian responses |
| Frontend build, whitespace, isolated login smoke | PASS | local runtime |
| Manual real sign-in | Okta not done; Authentik not done for this change | not exercised |
| Dependency/IaC scan | No manifests or Terraform changes since the preceding staged-policy receipt | preceding scan limitations remain |

**VERIFIED:** The unchanged integration script ran without `--full` at 03:45Z:
`GUARDIAN_ACCEPTANCE_REPORT=<owner-approved-local-SSP> .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh`.
Overall **PASS**; acceptance output unset; existing browser artifacts preserved
and restored. The previous full-backend receipt remains in the staged-policy entry.

### Not verified

**VERIFIED:** No real IdP authentication or authenticated production workflow
was exercised. Successful probes demonstrate no observed interruption during
the observation window, not a guarantee of zero disruption.
ALB-to-EC2 encryption is unchanged. Guardian's checkout and AWS resources were
not modified.

### Rollback

**PROPOSED:** Serve `max-age=0` over valid HTTPS after separate owner approval,
and keep Terraform and deployment enforcement synchronized. Merely deleting
the header does not clear clients' cached policies.

### Open items and blockers

**VERIFIED:** The default certificate is ISSUED and expires on 21 January 2027;
ACM reports `RenewalEligibility=INELIGIBLE`. The owner must arrange or verify
certificate renewal before expiry, especially before lengthening the HSTS policy.
The source changes remain uncommitted; live HSTS is already enabled.

**Coordination (VERIFIED):** Notification sent to the Guardian session verified
against its checkout. No execution or reply requested.

## 2026-12-09: Point the footer bug-report link to GitHub Issues

**Classification (VERIFIED):** none. The shared footer now links to the
repository's Issues page instead of email. No Guardian contract, configuration,
or authentication behavior changed. No Guardian action required.

**Verification (VERIFIED):** 11 focused Chrome tests passed, including the
exact Issues URL. Isolated wrapper PASS at 03:27Z: 121 Guardian/auth passed,
42 mocked Okta/Authentik passed (1 skipped), and 23 mocked Guardian browser
tests passed. Both test-only cached identity checks and the expected 401/403
denials passed with the source report unchanged. Production build, whitespace,
and login smoke passed. Live IdP sign-ins were not repeated.

## 2026-12-09: Staged ALB HSTS enforcement

**Classification (VERIFIED):** informational. From OSCAL Reports assistant,
repository state `uncommitted`, to the Guardian coding assistant.

### What changed

**VERIFIED:** The Terraform HTTPS listener and normal EC2 deployment now enforce
`Strict-Transport-Security: max-age=300`, as approved by the owner. This is a
five-minute host-only rollout without `includeSubDomains` or `preload`.
The deployment helper changes only the listener HSTS attribute, verifies its
read-back and checks the public custom-domain response with TLS certificate
validation. Failures exit nonzero. S3-only uploads and the default
`DEPLOY_TERRAFORM_APPLY=0` behavior are preserved. CI runs the new regressions.

### Effect on the Guardian contract

**VERIFIED:** No endpoint, payload, token, scope, group, environment variable or
Guardian provider configuration changed. Browser clients receive an HTTPS-only
policy from the OSCAL ALB after deployment; the Guardian API is not modified.

### Action requested from Guardian

**VERIFIED:** None. No deployment, AWS execution or reply requested.

### Test receipt

**VERIFIED:** The unchanged integration script ran with `--full` and
`GUARDIAN_ACCEPTANCE_REPORT=<owner-approved-local-SSP>`; acceptance output was
unset. Overall **PASS**, 2026-12-09T03:21Z. Existing browser artifacts were
preserved and restored.

| Check | Result | Evidence type |
| --- | --- | --- |
| Full backend suite | 71 suites passed; 689 passed, 1 skipped | real code, mocked upstream |
| Okta + Authentik flows/configuration | 5 suites passed; 42 passed, 1 skipped | mocked IdPs |
| Guardian with Okta-shaped token | PASS | real cached assessments, test-only auth |
| Guardian with Authentik-shaped token | PASS, including mandatory 401/403 denials | real cached assessments, test-only auth |
| Guardian browser workflow | 23 passed | mocked Guardian responses |
| Frontend build, whitespace, isolated login smoke | PASS | local runtime |
| HSTS and operator-layout regressions | 19 passed, including 17 new HSTS cases | mocked AWS/curl; real helper execution |
| Passive-wake, SSM transport, constants-sync, maintenance-readiness regressions | PASS | local deployment harnesses |
| Shell syntax, ShellCheck, changed-test ESLint, changed Terraform formatting | PASS | local checks; ESLint retains its existing package-type warning |
| `terraform -chdir=terraform/envs/aws4403 validate -no-color` | PASS | initialized local provider schema; no apply |
| Isolated Terraform security scan | 24 Checkov / 17 Trivy IaC findings; 0 supported-lockfile CVEs; no execution errors | static source, not live AWS |
| Manual real sign-in | Okta not done; Authentik not done for this change | not exercised |
| Dependency scan | No manifests changed; existing supported-lockfile scan reports 0 CVEs | not an image/provider scan |

### Not verified

**VERIFIED:** Public HTTPS returned 200 without HSTS during investigation.
Both default and approved Pass AWS credentials were expired, preventing live
listener attribute inspection. No live listener changes, deployment, Terraform
plan/apply, real IdP login or Guardian checkout modification occurred.
ALB-to-EC2 traffic is unchanged; HSTS is browser policy, not backend-hop encryption.

**VERIFIED:** Existing whole-directory Terraform formatting findings remain.
The isolated scan excludes environment symlinks while scanning canonical sources;
CIS AWS Foundations v5.0.0 Level 1 remains partial static evidence:
1 FAIL_EVIDENCE / 40 NOT_ASSESSED, not a compliance determination.

### Rollback

**PROPOSED:** To clear a deployed policy, update both Terraform and deployment
enforcement to serve `max-age=0` over valid HTTPS and update the regression policy.
Removing the header alone cannot clear clients' cached policies.
Do not enroll in preload or add subdomain coverage without a separate review.
See the ALB HSTS rollout section in `DEPLOYMENT_AND_OPERATIONS.md`.

### Open items and blockers

**UNKNOWN - owner must supply:** Fresh approved AWS credentials, operator
listener-attribute permissions and confirmation of live rollout after the next
deployment. Certificate renewal/availability must remain healthy. Promote the
short policy only after the owner confirms the rollout.

**Coordination (VERIFIED):** Notification sent to the Guardian session verified
against its checkout. No execution or reply requested.

## 2026-12-09: Footer links for project support and bug reports

**Classification (VERIFIED):** none. The shared author credits footer links to
GitHub for stars and opens an email draft for bug reports. No Guardian contract,
configuration, or sign-in behavior changed. No Guardian action required.

**Verification (VERIFIED):** 11 focused Chrome tests passed, including both
footer link destinations. Isolated wrapper PASS at 03:03Z: 121 Guardian/auth
tests passed, 42 mocked IdP tests passed (1 skipped), and 23 mocked Guardian
browser tests passed. Both test-only cached identity checks and the expected
401/403 denials passed with the source report unchanged. Production build,
whitespace, and login smoke passed. Live IdP sign-ins were not repeated.

## 2026-12-09: Shared Settings cards and fluid popout

**Classification (VERIFIED):** none. Gateway headers now match SSO and Guardian;
all six Settings tabs share card presentation in `platform-settings.css`.
The popout uses available viewport width instead of the generic 900 px cap.
No configuration, permissions, API or identity behavior changed. No Guardian action.

**Verification (VERIFIED):** isolated wrapper PASS at 02:58Z: Guardian/auth
121 passed; mocked Okta/Authentik 42 passed, 1 skipped; mocked Guardian browser
23 passed. Both cached identity-shape checks and expected 401/403 denials passed
with test-only authentication, with an unchanged source report. Production build,
whitespace and login smoke passed. Focused UI tests: 21 passed; captures/contrast:
3 passed. Manual real sign-in for this change: Okta not repeated; Authentik not
repeated. Focused lint retains the existing SSO `requestAnimationFrame` error.

**Coordination (VERIFIED):** notification sent to the verified Guardian workspace.

## 2026-12-09: Guardian settings section cards

**Classification (VERIFIED):** none. Connection, Authentik, Okta and assessment
targets now use the same card styles as SSO Integration. Configuration,
permissions, saves and the Guardian contract are unchanged. No Guardian action.

**Verification (VERIFIED):** isolated wrapper PASS at 02:43Z. Guardian/auth:
121 passed. Mocked Okta/Authentik: 42 passed, 1 skipped. Mocked Guardian browser:
23 passed. Both real-cache checks passed with test-only identity shapes and
the expected 401 and 403 denials; the source report was unchanged. Production
build, whitespace and login smoke passed. Settings/shared-controls Chrome
regressions: 19 passed. Manual real sign-in for this change: Okta not repeated;
Authentik not repeated.

**Coordination (VERIFIED):** notification sent to the verified Guardian workspace.

## 2026-12-09: Settings tab consistency and report-start heading

**Classification (VERIFIED):** none. UI presentation only; no changes to
Guardian endpoints, identities, saves, or permissions. No Guardian action.

**Verification (VERIFIED):** isolated wrapper PASS. Guardian/auth: 121 passed.
Mocked Okta/Authentik: 42 passed, 1 skipped. Mocked Guardian browser: 23 passed.
Real cached checks passed with both test-only identity shapes and the expected
401 and 403 denials. Production build, whitespace, and login endpoint smoke
checks passed. Manual real Okta and Authentik sign-ins were not repeated for this
presentation-only change; prior owner confirmation is recorded below.

## 2026-12-09: Shared UI theme and field readability

**Classification (VERIFIED):** none. UI presentation and browser regressions
only; no Guardian API, token, role, or deployment changes. No Guardian action.

**Verification (VERIFIED):** isolated wrapper returned PASS (exit 0).
Guardian/auth: 121 passed. Mock Okta/Authentik: 42 passed, 1 skipped.
Mocked Guardian browser: 23 passed. Build, whitespace, and isolated login
endpoint smoke checks passed.

**Cached acceptance (VERIFIED):** real cached evidence passed under both
test-only identity shapes. Both produced matching results from the
1,077-control source; the source was unchanged. Expected denials: 401 for
missing scope and 403 for missing group membership.

**Manual real sign-in (owner-confirmed):** Okta passed; Authentik passed.
This is separate from the automated cache results. Notification submitted
to the verified Guardian workspace session; acknowledgement not confirmed.

## 2026-12-09: Validate 2.1.6 check-in and Excel dependency compatibility

**Classification (VERIFIED):** informational. **From:** OSCAL Reports assistant, uncommitted pending check-in. **To:** Guardian coding assistant.

**What changed (VERIFIED):** Check-in includes the pending dependency/Terraform hardening, operator-script moves, separate Guardian and control-data gateway settings, combined update/analysis scenario and ControlStack guidance. Removed the incompatible archiver 7 override, retaining ExcelJS's supported archiver 5.3.2 and glob 14.0.6. The version/content-checked postinstall helper applies both unzipper containment and ExcelJS native ZIP-iteration compatibility fixes; startup and Docker build verify both. The acceptance test now checks the selected report at its actual size and separately tests an explicitly larger-than-5-MiB narrative, preserving all fidelity assertions. Lint configuration recognizes CommonJS helpers and browser-test globals. The owner confirmed concurrent 2.1.6 metadata changes should be included.

**Guardian contract / action (VERIFIED):** No endpoint, payload, identity, token, scope, group, grant or environment-variable contract changed. No provider changes, deployment or reply requested. No Guardian checkout files modified.

**Test receipt (VERIFIED):** `GUARDIAN_ACCEPTANCE_REPORT=<owner-approved-local-SSP> .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full` returned **PASS** at 2026-12-09T02:01Z. Backend: **71 suites passed, 689 tests passed, 1 skipped**. Separate mocked Okta/Authentik suites: **5 suites passed, 42 tests passed, 1 skipped**. Both real-cache token shapes and mandatory Authentik 401/403 denial checks passed using real cached assessments and test-only signed identities. Mocked Guardian browser suite: **23 passed**. Frontend build, `git diff --check`, and isolated login-page server smoke passed. Existing browser artifacts were preserved and restored; `GUARDIAN_ACCEPTANCE_OUTPUT` was unset and the harness verified the source report was unchanged. Initial gate failures were traced to the acceptance test's incorrect minimum-size assumption and corrected, not skipped.

**Additional verification (VERIFIED):** `node --test test_cases/scripts/dependency-security.test.mjs test_cases/scripts/operator-script-layout.test.mjs`: **15 passed**. Settings/scenario/Guardian Playwright command: **35 passed**; risk-field Playwright command: **13 passed**. Changed component/helper/script lint passed except five pre-existing Guardian test environment errors, reproduced against HEAD. Shell syntax and passive-wake, SSM-transport and constants-sync regressions passed. Root/backend/frontend npm audits each reported zero vulnerabilities. Manifest/lock versions agree.

**Remaining limitations (VERIFIED):** Full repository lint still reports **197 errors, 756 warnings**; the remaining error sites predate this change. Terraform scan retains **24 Checkov / 17 Trivy IaC findings**, zero supported-lockfile CVEs and no execution errors; changed-file formatting passes, whole-directory formatting does not. CIS v5.0.0 Level 1: **1 FAIL_EVIDENCE / 40 NOT_ASSESSED**, not compliance. No production image build/publication, provider validation/plan/apply or live AWS operations performed. Manual real sign-in: **Okta not done; Authentik not done**. Automated identities do not establish real IdP authentication.

**Review / rollback (VERIFIED / PROPOSED):** Independent bounded read-only source review reported no significant issues, with no confirmed provider independence and no exhaustive dependency-impact claim. Revert the eventual check-in commit to undo its source changes; no deployment rollback is needed because none occurred.

**Coordination (VERIFIED):** Current Guardian session verified by checkout and notified of the check-in receipt; no execution or reply requested.

## 2026-12-09: Persist ControlStack research guidance

**Classification (VERIFIED):** none. **From:** OSCAL Reports assistant, uncommitted. **To:** Guardian coding assistant.

**What changed / effect (VERIFIED):** Added `.github/copilot-instructions.md` directing future assistants to research unclear controls and cross-standard mappings using https://controlstack.au/, with authoritative-standard verification and explicit uncertainty. Assistant guidance only; no application code, configuration, authentication or Guardian contract changed.

**Action / rollback (PROPOSED):** No Guardian action required. Remove the added instruction file to undo this guidance.

**Test receipt (VERIFIED):** Application tests and manual Okta/Authentik sign-ins not run for this documentation-only change. The required integration script was not run: it unconditionally removes the existing untracked `test-results/` and `.playwright-mcp/` directories, which would destroy other work. Okta, Authentik and Guardian integration remain unverified for this change; integration gate **INCOMPLETE**, not a pass. No Guardian checkout files modified.

**Coordination (VERIFIED):** Guardian session identified by its checkout and notified; no execution or reply requested.

## 2026-12-09: Separate Guardian integration from control-data gateways

**Classification:** informational. **From:** OSCAL Reports assistant, uncommitted worktree. **To:** Guardian coding assistant.

**What changed / effect (VERIFIED):** Platform Settings opens SSO first and orders tabs as SSO Integration, Slack Notifications, AI Integration, Database Integration, Guardian Agent Integration, then API Gateway Configuration. Guardian retains only assessment configuration, an accessible Enabled/Disabled toggle and icon/divider identity sections matching gateway heading typography. AWS/Azure panels remain on the separate gateway tab; the obsolete per-provider explanatory boxes were removed. Each tab saves only its own configuration. Gateway load/save refreshes the browser-local configuration already consumed by standard/CCM Fetch Data. Existing Guardian endpoints, payloads, identity validation, grants, environment settings and provider source are unchanged.

**Action requested (PROPOSED):** None. All four allocated read-only tasks are completed. No Guardian provider modification, deployment or additional execution is requested. The settings source and browser tests are stable; remaining full-application verification blockers belong to OSCAL.

**Owner test receipt (VERIFIED):** Seven settings tests passed after failing against the original combined tab. `OSCAL_BROWSER_CHANNEL=chrome npx --no-install playwright test test_cases/e2e/guardian-settings.spec.mjs test_cases/e2e/use-cases.spec.mjs test_cases/e2e/guardian-assessment.spec.mjs --workers=1 --reporter=line --output=/Users/mkesharw/.copilot/session-state/68bcb4bb-efa3-4256-9839-2efe008640ac/files/settings-final`: **35 passed**. This includes three-card navigation, settings ordering/isolation, Guardian keyboard toggle/save/reopen, validation errors, non-admin denial, and saved AWS/Azure Fetch Data requests/history in standard/CCM editors. Authentication and remote responses are mocked. `cd frontend && npx --no-install eslint src/components/Settings.jsx src/components/SettingsWithTabs.jsx src/components/GuardianSettings.jsx && npm run build`: **passed**, zero lint errors, 10 existing warnings; production build passed with the existing bundle-size warning.

**Required gate (VERIFIED):** `.github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh` returned **FAIL** at 2026-12-09T01:19Z: backend Guardian suites **120 passed**; combined Okta/Authentik suites **42 passed, 1 skipped**; mocked Guardian browser suite **23 passed**; frontend build passed. Both real-cache token shapes and Authentik 401/403 denials were **SKIPPED** because no approved real SSP path was supplied. Whole-worktree whitespace and isolated backend startup remain blocked by the pre-existing `.dockerignore` blank EOF and missing Unzipper security patch. Original private browser outputs were preserved.

**Additional API validation (VERIFIED):** `npm --prefix backend test -- --runInBand --runTestsByPath "$PWD/test_cases/backend/unit/guardianSettings.test.js" "$PWD/test_cases/backend/integration/guardianSettingsApi.test.js" "$PWD/test_cases/backend/integration/settings-api.test.js"` returned **FAIL**: **46 passed, 14 failed**, two suites passed and one failed. All 14 failures in `guardianSettingsApi.test.js` occurred because its isolated production server exited on the same missing Unzipper security patch. This does not establish a settings API regression or a full integration pass.

**Guardian coordination (VERIFIED):** The current Guardian session was verified against its checkout and acknowledged all four assignments. Final browser-assignment receipt: **4 allocated, 3 completed, 1 blocked, 0 hold**. **G-READ-01 completed:** provider/consumer contract comparison reported stale endpoint-key, token-age and scope-request documentation; these are pre-existing owner review items, not new provider-contract changes. **G-TEST-02 completed:** Guardian reported **162 passed, 1 skipped, 0 failed** for the eight specified mocked consumer backend suites. The skip is the opt-in OIDC metadata probe, not a real authentication check. **G-UI-04 completed:** Guardian independently reported **7 passed, 0 failed, 0 skipped**, exit 0, in 6.9 seconds, using mocked requests and a test-only session. **G-CACHE-03 was blocked at that receipt:** Guardian confirmed the cache directory exists without inspecting its contents, but the approved real SSP path and authorized command were then pending. The subsequent owner approval and release are recorded separately below; no synthetic substitution is allowed. Full real-cache E2E remains **INCOMPLETE**. No duplicate Guardian worker was created.

**Guardian browser command (reported receipt):** `test ! -e /tmp/guardian-oscal-settings-3cedd3ff-20261209 && cd /Users/mkesharw/Documents/OSCAL_Reports && OSCAL_BROWSER_CHANNEL=chrome node node_modules/@playwright/test/cli.js test test_cases/e2e/guardian-settings.spec.mjs --workers=1 --reporter=line --output=/tmp/guardian-oscal-settings-3cedd3ff-20261209`. Guardian executed this once after stability release and redirected stdout/stderr to `/Users/mkesharw/.copilot/session-state/5b94f372-2629-4f9d-ad2c-5d5e6f5e94dc/files/g-ui-04.log`. Expected mocked HTTP 400 console output from the invalid-save case did not fail the test. Final receipt is in `/Users/mkesharw/.copilot/session-state/5b94f372-2629-4f9d-ad2c-5d5e6f5e94dc/files/oscal-assignment-receipt.txt`. Guardian reported no source/configuration edits, installations, startup, real gateway network calls or live AWS actions. OSCAL recorded this acknowledgment without rerunning any tests; the additional 46-pass/14-fail API receipt remains OSCAL-owner evidence, not an independently repeated Guardian check.

**Pre-existing documentation review items (Guardian-reported, not runtime defects):** Some consumer text still uses `primary/extra-0` instead of `default/authentik`; distinguish Generic SSO's 600-second default from the reported configured Authentik 3600-second limit; reconcile manual scope-entry instructions with automatic scope requests while enabled. These inconsistencies were reported without source/configuration changes and remain separate owner review items.

**Real-cache release (VERIFIED):** After the final three-task receipt, the owner approved a real SSP path. The supplied spaced filename did not exist; the exact no-space filename existed and was explicitly approved by the owner. Its contents were not inspected by OSCAL. G-CACHE-03 was released to the existing Guardian session with `GUARDIAN_ACCEPTANCE_OUTPUT` explicitly unset, the confirmed Guardian checkout/cache paths, and the existing OSCAL real-cache harness. Required acceptance was both token-shape verification records, exact provider counts, source-unchanged confirmation and Authentik 401/403 denials. The completed receipt is recorded below. Private source paths and report contents are not copied into this ledger.

**Final real-cache receipt (Guardian-reported, VERIFIED receipt received):** **4 allocated, 4 completed, 0 blocked, 0 hold**. G-CACHE-03 ran the exact authorized harness once and returned **exit 0**. Both `real-cached-evidence-test-only-auth` and `real-cached-evidence-authentik-shaped-test-only-auth` passed with **1194 source controls**, `originalUnchanged=true`, and identical results:

| Token shape | Provider | Findings | Eligible controls | Updated |
| --- | --- | --- | --- | --- |
| Okta-shaped | Cloudflare | 36 | 36 | 36 |
| Okta-shaped | Okta | 172 | 142 | 142 |
| Authentik-shaped | Cloudflare | 36 | 36 | 36 |
| Authentik-shaped | Okta | 172 | 142 | 142 |

Authentik reported `matchesOktaShapedResult=true`; denials passed with **401** for **no custom scope** and **403** for **non-member group**. Evidence used the approved real SSP and real cached assessments with **test-only locally signed identities**, not real Okta or Authentik authentication. `GUARDIAN_ACCEPTANCE_OUTPUT` was explicitly unset; no revised SSP was written. Guardian redirected only stdout/stderr to its private session `files/g-cache-03.log` and updated the receipt referenced above. It reported no checkout edits, installations, configuration changes, live provider calls, AWS actions or deployment. The prior blocked/pending statements above describe earlier receipts; this final receipt supersedes them. OSCAL did not rerun the harness.

**Not verified (VERIFIED / UNKNOWN):** Manual real sign-in: Okta not done; Authentik not done. No real Guardian authentication, live assessment calls or AWS writes/deployment. The real-cache harness passed, but the full application gate remains **FAIL** on the separately recorded pre-existing Unzipper startup patch and whole-worktree whitespace issues; this receipt does not erase those failures. Gateway browser configuration refresh requires opening its settings tab; this change does not add cross-browser runtime configuration distribution. No Guardian checkout files were edited by this assistant, and no dependency installation or startup-guard bypass was performed for this settings change.

**Rollback (PROPOSED):** Reverse only this settings separation, related browser tests and guide/ledger edits, preserving earlier worktree changes and existing server configuration. No Guardian deployment rollback or report migration is needed.

## 2026-12-09: Merge assessment update and analysis landing cards

**Classification:** none. **From:** OSCAL Reports assistant, uncommitted worktree. **To:** Guardian coding assistant.

**What changed / contract effect (VERIFIED):** The landing page now has three scenarios, merging update and analysis into **Update & Analyse Existing Assessment**. The hover comparison uses the same three scenario definitions; desktop/mobile layout and keyboard-focus visibility are covered. Updated the user guide and Guardian workflow entry label. Existing navigation, Guardian prompt, endpoints, payloads, identities and settings are unchanged; no Guardian provider action is needed.

**Test receipt (VERIFIED):** Five new landing-page tests passed after failing against the original four-card UI. Combined browser run: **28 passed**, using a test-only session and mocked backend/Guardian responses. Frontend production build passed (existing bundle-size warning); component lint passed with zero errors and one existing unused React import warning. Changed-file whitespace check passed.

**Required integration gate (VERIFIED):** `.github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh` returned **FAIL**: Guardian backend suites **120 passed**; combined Okta/Authentik suites **42 passed, 1 skipped**; mocked Guardian browser workflow **23 passed**; frontend build passed. Both real-cache token-shape checks and Authentik 401/403 denials were **SKIPPED**, because no real SSP was supplied. Whole-worktree whitespace failed on the pre-existing `.dockerignore` blank EOF; isolated server startup independently confirmed the pre-existing missing Unzipper security patch. No dependency remediation or guard bypass was attempted.

**Commands (VERIFIED):** `OSCAL_BROWSER_CHANNEL=chrome npx --no-install playwright test test_cases/e2e/use-cases.spec.mjs test_cases/e2e/guardian-assessment.spec.mjs --workers=1 --reporter=line --output=/Users/mkesharw/.copilot/session-state/68bcb4bb-efa3-4256-9839-2efe008640ac/files/ui-and-guardian-final`; `npm --prefix frontend run build`; component lint: `cd frontend && npx --no-install eslint src/components/UseCases.jsx`.

**Not verified / delivery (VERIFIED):** Manual real sign-in: Okta not done; Authentik not done. No live Guardian authentication, cached assessment harness or AWS action was exercised. Guardian checkout untouched. `list_sessions` for the Guardian checkout returned no sessions, so the assistant could not be messaged; this ledger is the persistent handover.

**Action / rollback (PROPOSED):** No Guardian changes or deployment. Supply a real SSP and resolve the existing dependency/whitespace blockers before rerunning the full gate. Roll back only this UI change, its browser tests and related guide/ledger edits; preserve all earlier worktree changes.

## 2026-12-09: Confirm reported 2.1.4 image CVEs and add post-copy ZIP check — INCOMPLETE

**Classification:** informational. **From:** OSCAL Reports assistant, uncommitted worktree. **To:** Guardian coding assistant.

**What changed / effect (VERIFIED):** The cached `keekar/oscal_reports:v2.1.4` image at digest `sha256:ff7c69f255229adf363df38b0ed83e13d0dd1695595cc92bdc82096de3795b12` contains unzipper 0.10.14, four nested glob 14.0.5 copies and root glob 7.2.3, matching the three reported CVEs. Current lockfiles contain the proposed fixed versions, but neither installed dependencies nor that image were updated. Docker now verifies the exact ZIP containment patch after copying backend source, preventing a source-copy overwrite from silently surviving a future build. No Guardian API, claims, grants, group, scope, identity configuration or provider change.

**Test receipt (VERIFIED):** Cached-image package inventory passed in an isolated read-only/no-network container without starting the app. Fresh root/backend/frontend full and production npm audits: all six exit 0, zero findings. Manifest/lock roots match; only glob 14.0.6 and unzipper 0.12.4 remain in the backend lock for those names. Four isolated patch-mechanism tests passed. Static Docker instruction ordering passed; the new build step and complete resolved-dependency runtime are not build-tested. See [SECURITY.md](SECURITY.md#current-remediation-status) for exact image paths and the source-versus-artifact distinction.

**Action / remaining blockers (PROPOSED):** No Guardian provider action. Approved resolved-tree installation, all dependency regressions, full backend/Okta/Authentik suites, both Guardian token shapes and mandatory 401/403 denials, browser/build/image validation, and an explicitly approved publication are still required. **VERIFIED:** Full Guardian gate not run for this follow-up; manual real sign-in: Okta not done, Authentik not done. Existing whitespace failure remains. No dependency installation, new image build, remote registry verification, deployment, app restart, cloud mutation, commit, push or publication occurred; do not treat the old image as remediated.

**Delivery / rollback (VERIFIED / PROPOSED):** Guardian checkout untouched; session messaging unavailable, so this ledger is the handover. Reverse only the new post-copy Docker verification and this follow-up's documentation through review if needed; preserve the earlier remediation, operator-script moves and private artifacts. No provider rollback is needed.

## 2026-12-08: Dependency and Terraform security remediation — INCOMPLETE

**Classification:** informational. **From:** OSCAL Reports assistant, uncommitted 2.1.4 worktree. **To:** Guardian coding assistant.

**What changed / effect (VERIFIED):** Updated application dependency ranges/locks, including JOSE/Axios/AWS SDK and the Excel archive stack; pinned modern glob after removing legacy callback-consumer chains. The published unzipper 0.12.4 source still lacks its advertised containment fix, so a version/content-pinned postinstall helper applies the reviewed upstream two-file patch; server startup rejects an unsupported or unpatched installation. Docker packages the helper before npm ci and excludes local dependencies/private runtime and Terraform artifacts. CI adds dependency-security regressions and replaces blanket operator-script `--help` execution with non-executing shell syntax checks. Terraform enables ALB invalid-header/strict-desync controls, narrows ALB egress and removes RDS-initiated outbound access. Earlier pending operator-helper moves are preserved. No Guardian endpoint, payload, claims, grants, scope, group, identity setting or provider source changed. **UNKNOWN:** Runtime compatibility of the new resolved trees; shared auth/transport dependency changes make the three-party gate mandatory.

**Action requested (PROPOSED):** No Guardian provider change or deployment. After separately approved installation/validation, rerun the OSCAL full gate against the unchanged real Guardian cache with both token shapes and 401/403 denials; do not treat historical receipts as current proof.

**Test receipt (VERIFIED):** All six fresh npm audit scopes (root/backend/frontend, full and production) report zero findings; manifests match lock roots. Trusted static scans improved Checkov 29→24 and Trivy IaC 24→17, supported lockfile CVEs 1→0, with no scanner execution errors. Residual infrastructure findings and whole-tree formatting failures remain; this is not compliance or an infrastructure all-clear. The three changed Terraform files pass fmt. Isolated existing-dependency regression baseline: 4 passed / 5 failed of 9; subsequent exact-patch/fail-closed tests: 4 passed. Published source fixtures were integrity-verified data, not installed or executed dependencies. See [SECURITY.md](SECURITY.md#current-remediation-status) for evidence, residual scanner IDs and validation steps.

**Release blocker / not verified (VERIFIED):** Full integration gate **NOT RUN for this change**, not PASS. Security-workflow policy prohibits dependency installation; local installed modules remain old and cannot validate the resolved locks. Both extraction APIs against patched runtime, buffered/streaming Excel compatibility, backend/Okta/Authentik suites, both Guardian token-shape checks/denials, browser workflows, build and new production image remain outstanding. The new startup guard intentionally refuses the unchanged old installation; do not restart this checkout before approved patched-install validation. Manual real sign-in: Okta not done; Authentik not done. No app restart, cloud call, Terraform provider/init/plan/apply, deployment, commit or push occurred. Existing reports, secrets, saved plan and browser artifacts are untouched.

**Delivery (VERIFIED):** Guardian checkout untouched. Session messaging is unavailable; this ledger is the persistent informational handover, not proof of delivery to an active assistant.

**Rollback (PROPOSED):** Reverse only this security task's source/manifest/lock/CI/Docker/Terraform hunks and tests through review, preserving the earlier operator-script reorganization and private artifacts. Do not mix the new startup guard with an old dependency tree or remove containment protection while representing the installation as patched. No provider-side rollback or report migration is needed because nothing was deployed.

## 2026-12-08: Separate operator recovery helpers from normal operations

**Classification:** none. **From:** OSCAL Reports assistant, uncommitted. **To:** Guardian coding assistant.

**What changed / effect (VERIFIED):** Moved `reactivate-admin.sh` and `sync-consolidation-script.sh` into `scripts/debug/`, preserving executable permissions and correcting repository-root resolution, usage examples, EC2 copy destinations and current runbooks. Added private-fixture behavior tests and their shell-CI invocation. Audited all seven `scripts/**/*.mjs` modules: they are development launchers, runtime/shared helpers or diagnostics, not test cases; none moved. Kept the Terraform-invoked AMI refresh and TrueNAS deployment helper operational. No application, Guardian API, SSO, token, grant, dependency or Terraform-source change; no Guardian action requested.

**Test receipt (VERIFIED):** Both new tests first failed on the missing destination scripts, then passed after relocation. All 29 Node tests passed (2 operator-helper regressions, 27 SSM connection tests); four mocked deployment checks, syntax checks, executable permissions and stale-reference checks passed. Independent bounded source review found no issues. Full Guardian gate PASS: 71 backend suites, 688 tests passed / 1 skipped; 5 combined IdP suites, 42 passed / 1 skipped; both Guardian token shapes and mandatory 401/403 denials passed; 23 browser tests passed; frontend build, whitespace and isolated server smoke passed (CSRF 200, fake login 401, providers 200). Backend/IdP and browser checks use mocks; the Guardian harness uses real cached assessments with test-only authentication, not real IdP sign-in.

Command: `GUARDIAN_ACCEPTANCE_REPORT='/Users/mkesharw/Documents/GuardianAgent/data/Adobe Artefacts/DigitalSovereignEDSAustralia_ComplianceReport_2026-08-17.json' bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full`.

**Not verified / delivery (VERIFIED):** No real Okta/Authentik sign-in, live user recovery, NAS copy, cloud operation or deployment performed for this change; behavior tests used only temporary users and temporary target directories. Existing browser artifacts were restored; deployed copies were not changed. The unrelated existing shell-workflow blanket `--help` loop was not executed because operator scripts are not guaranteed safe with that argument. Guardian checkout untouched; session messaging is unavailable, so this ledger is the handover.

**Rollback (PROPOSED):** Reverse only these file moves, corresponding path/root/packaging/runbook changes and the new regression-test/CI invocation, preserving unrelated work.

## 2026-12-08: Publish accumulated fixes as version 2.1.4

**Classification:** informational. **From:** OSCAL Reports assistant, uncommitted release bundle. **To:** Guardian coding assistant.

**What changed / action (VERIFIED):** At the user's request, prepare all pending source, tests and documentation on `copilot/guardian-ssp-persistence` for publication: Guardian settings and assessment fixes, SSP/risk persistence and export handling, deployment/runtime and SSM improvements, and obsolete-script cleanup. Package manifests consistently declare 2.1.4. No Guardian checkout changes or provider-side deployment requested. The saved Terraform plan and local browser-test output are excluded from publication.

**Test receipt (VERIFIED):** Fresh full integration gate PASS on 2.1.4: 71 backend suites, 688 tests passed / 1 skipped; 5 combined IdP suites, 42 passed / 1 skipped; both Guardian token shapes and mandatory 401/403 denials passed; 23 Guardian browser tests passed; frontend build, whitespace and isolated server smoke passed (200/401/200). The additional Guardian-settings and risk-field browser run passed all 16 tests. Backend/IdP and browser checks use mocks; the Guardian harness uses real cached assessments with test-only authentication, not real IdP sign-in.

**Dependency receipt (VERIFIED):** Root and frontend audits report zero vulnerabilities. Backend audit reports 17 (3 high, 14 moderate); every affected package version already exists in Git HEAD. These pre-existing findings are not fixed or treated as a clean audit. The backend lockfile also contains five transitive package-version updates from the version-bump workflow; none is an affected version reported by this audit.

Command: `GUARDIAN_ACCEPTANCE_REPORT='/Users/mkesharw/Documents/GuardianAgent/data/Adobe Artefacts/DigitalSovereignEDSAustralia_ComplianceReport_2026-08-17.json' bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full`; additional browser command: `npx --no-install playwright test test_cases/e2e/guardian-settings.spec.mjs test_cases/e2e/risk-fields.spec.mjs --workers=1 --reporter=line`.

**Not verified / delivery (VERIFIED):** Manual real sign-in: Okta not done; Authentik not done. No live AWS/Terraform operation or deployment performed for this check-in. Existing browser artifacts were restored. Guardian session messaging is unavailable; this ledger provides the handover. **Open item (VERIFIED):** The existing backend dependency findings require separate remediation. **Rollback (PROPOSED):** Revert the published release commit through normal review; do not reset shared history.

## 2026-12-08: Remove obsolete standalone maintenance scripts

**Classification:** none. **From:** OSCAL Reports assistant, uncommitted. **To:** Guardian coding assistant.

**What changed / effect (VERIFIED):** Removed `scripts/debug/scp-to-ec2.sh` and `diagnose-okta-on-ec2.sh` (retired SSH-key wrappers), `scripts/git/migrate-remote-to-adobe.sh` (one-time cutover already complete locally), and the unreferenced bulk header rewriter `scripts/oss/add-mit-headers.mjs`. Removed the resulting empty `scripts/git` and `scripts/oss` directories; updated current runbooks and the config-sync helper's usage comments. Retained all 18 shared libraries, the Terraform-consumed SSO probe, and recovery tools. No application, Guardian API, token, grant, SSO or dependency change; no action requested.

**Test receipt (VERIFIED):** All retained scripts in the two remaining directories parsed successfully (25 Bash, 4 Node). All 27 SSM connection tests and four mocked deployment checks passed; independent bounded deletion/caller review found no issues. Full integration gate PASS: 71 backend suites, 688 tests passed / 1 skipped; 5 combined IdP suites, 42 passed / 1 skipped; both Guardian token-shape checks and mandatory 401/403 denials passed; 23 browser tests passed; frontend build, whitespace check and isolated server smoke passed (CSRF 200, fake login 401, providers 200). Backend/IdP and browser checks use mocks; the Guardian harness uses real cached assessments with test-only authentication. Existing browser artifacts were preserved/restored.

Command: `GUARDIAN_ACCEPTANCE_REPORT='/Users/mkesharw/Documents/GuardianAgent/data/Adobe Artefacts/DigitalSovereignEDSAustralia_ComplianceReport_2026-08-17.json' bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full`.

**Not verified / delivery (VERIFIED):** No real Okta or Authentik sign-in, live operator diagnostic, AWS operation or deployment performed for this cleanup. Already deployed copies were not removed; no Guardian checkout files were changed. Guardian session messaging is unavailable in this session; this ledger is the handover. Existing unrelated Markdown lint warnings were not reformatted.

**Rollback (PROPOSED):** Restore the four deleted files from Git and reverse only this cleanup's documentation/comment hunks, preserving all unrelated pending work.

## 2026-12-08: Handle passive standby and SSM readiness for interactive sessions

**Classification:** none. **From:** OSCAL Reports assistant, uncommitted. **To:** Guardian coding assistant.

**What changed / effect (VERIFIED):** Extended `scripts/ssh-ec2.sh` and its existing `test_cases/scripts/ssh-ssm-connect.test.mjs` coverage, rather than adding a second SSM test suite. Removed obsolete SSH-option coverage and historical failure-count wording. Online current ASG members are no longer excluded by lifecycle Standby. Missing/starting instances and delayed SSM registration receive a bounded polling delay with observed statuses. Only a selected, configured passive role in active-passive mode with live desired capacity zero can be woken, and only after affirmative, newline-terminated operator confirmation; decline/EOF fails closed. Wake sets that ASG's desired capacity to one, may incur EC2 charges, and requires the caller's existing AWS permission. Active capacity and ALB traffic are not changed. `list` neither wakes nor waits. Updated script guidance. No application, Guardian API, SSO, token, grant or provider-code change; no action requested.

**Test receipt (VERIFIED):** 27 connection regressions passed, including wake confirmation/decline/EOF, denied wake, read-only list, starting instances, Online lifecycle Standby, delayed registration, timeout diagnostics and exact polling-delay boundaries. Bash syntax and ShellCheck passed. Existing SSM transport, passive-wake, maintenance-readiness and constants-sync checks passed. Full integration gate **PASS (exit 0)**: 71 backend suites / 688 passed, 1 skipped; 5 combined Okta + Authentik suites / 42 passed, 1 skipped; both Guardian cached-evidence token shapes and mandatory 401/403 denials passed; 23 mocked-Guardian browser tests passed; frontend build, whitespace and isolated server smoke passed (CSRF 200, fake login 401, providers 200). Existing browser artifacts were preserved/restored. No dependencies changed.

Command: `GUARDIAN_ACCEPTANCE_REPORT='/Users/mkesharw/Documents/GuardianAgent/data/Adobe Artefacts/DigitalSovereignEDSAustralia_ComplianceReport_2026-08-17.json' bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full`.

**Not verified (UNKNOWN - owner must supply):** Live SSM login, current standby/agent/IAM/network status, and the precise live cause of the reported Green error. Saved Terraform outputs identify Green as passive and Blue as active, but are historical evidence only. Manual real sign-in: Okta not done; Authentik not done (no sign-in behavior changed). Automated IdP/browser checks are mocked; Guardian cached-data checks use test-only authentication. **VERIFIED:** This task executed no live AWS call, capacity change, deployment, application restart or Guardian checkout write. Session messaging tools remain unavailable; the ledger is the handover.

**Rollback (PROPOSED):** Reverse only this follow-up's readiness/confirmed-wake behavior, associated regressions and guidance, preserving native SSM transport and unrelated edits. Woken capacity is not automatically shut down on session exit; normal standby policy remains authoritative.

## 2026-12-08: Replicate laptop Guardian settings into AWS persistent configuration

**Classification:** informational
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
**VERIFIED:** At the user's explicit request, privately parsed the local environment file without sourcing it and copied only supported Guardian assessment settings into `guardianConfig` in `/opt/oscal/data/config.json` on Blue and Green. Nine fields were populated: `enabled`, `genericSsoAssessmentUrl`, `allowedHosts`, `targets`, `genericSsoIssuer`, `genericSsoJwksUrl`, `genericSsoClientId`, `genericSsoScope`, and `genericSsoMaxTokenAgeSeconds`. There are two configured targets. Issuer/client were inherited from the local Generic SSO variables, and the production settings helper derived the JWKS URL. No configuration values, tokens or report contents are recorded here.

**VERIFIED:** Original configurations were backed up on each instance with mode 0600 before atomic updates retaining ownership/permissions. Semantic comparisons confirmed every unrelated field, including SSO credentials/settings, was unchanged. Existing Generic SSO login issuer/client matched the migrated Guardian identity. Both services were restarted, Green first, then Blue behind healthy Green failover. Persistent settings and v2.1.3 readiness were verified on both colors.

**VERIFIED:** Published Blue's updated configuration through the existing guarded `config_s3_backup_to_active` helper without uploading users. Downloaded shared active configuration privately and compared all nine fields against the transfer payload on both instances; refreshed only configuration sync state to prevent old copies restoring blank settings. The existing plaintext-secret upload check passed. Golden defaults were intentionally not overwritten.

### Effect on the Guardian contract
**VERIFIED:** No code or API contract change, provider-side deployment, new grant or TLS relaxation. AWS now uses the local Generic SSO assessment endpoint, identity, scope, token age and targets. The source file contained no Okta-specific Guardian identity/endpoint parameters; none were invented or enabled.

### Action requested from Guardian
**VERIFIED:** None. Native session discovery returned no current Guardian checkout session, so delivery was unavailable; this ledger is the persistent handover.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Migration helper with synthetic fixtures | **VERIFIED PASS:** apply/verify, unrelated/SSO preservation, permissions, existing Guardian fields, invalid-input rejection | actual operator migration helper; no report data |
| Local settings validation | **VERIFIED PASS:** nine supported fields, two targets, no errors | production snapshot and validation helpers |
| Blue and Green persisted settings | **VERIFIED PASS:** all nine fields equal transfer payload, fetch enabled, login issuer/client match | actual AWS configuration |
| Discovery/JWKS from both colors | **VERIFIED PASS:** HTTP 200, issuer/JWKS URL match, RSA keys present | real public HTTPS, standard certificate verification |
| Unauthenticated Guardian capabilities from both colors | **VERIFIED PASS:** HTTP 401 | real Guardian endpoint, no token sent; not authenticated-fetch proof |
| Full backend suite | **VERIFIED PASS:** 71 suites; 688 passed, 1 skipped | real code; upstream mocked where configured |
| Okta + Authentik IdP flows | **VERIFIED PASS:** 5 suites; 42 passed, 1 skipped | mocked IdPs |
| Both Guardian token shapes and mandatory 401/403 denials | **VERIFIED PASS** | real cached assessments, test-only authentication |
| Browser workflow | **VERIFIED PASS:** 23 passed | mocked Guardian |
| Build, whitespace and server smoke | **VERIFIED PASS** | production build; CSRF 200, fake login 401, providers 200 |
| Dependency scan | **VERIFIED:** not applicable; no dependency or application code change | configuration-only rollout |
| Manual real AWS sign-in | **VERIFIED:** Authentik fresh sign-in and assessment loading confirmed working by the user; Okta not done | user-confirmed AWS behavior |

Command run: `GUARDIAN_ACCEPTANCE_REPORT='/Users/mkesharw/Documents/GuardianAgent/data/Adobe Artefacts/DigitalSovereignEDSAustralia_ComplianceReport_2026-08-17.json' bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full`

**VERIFIED overall automated result: PASS.**

### Not verified
**VERIFIED:** After the rollout, the user confirmed: "Fresh Authentik sign-in and assessment loading work." Existing sessions may lack the Guardian scope and must sign out/in. **UNKNOWN - owner must supply:** Real Okta Guardian sign-in/fetch; Okta-specific Guardian configuration was absent from the source file and is outside this replication.

### Rollback
**VERIFIED:** Per-instance snapshots: `/opt/oscal/data/config.json.pre-guardian-2026-12-08T06-09-53-631Z-29359` on Green and `/opt/oscal/data/config.json.pre-guardian-2026-12-08T06-11-54-920Z-155260` on Blue. For targeted rollback, restore only original `guardianConfig` with guarded atomic editing, preserving later unrelated changes; republish selected canonical configuration to shared active storage, refresh sync state, and verify/restart before restoring traffic. Keep backups private; never dump their contents.

### Open items and blockers
**VERIFIED:** Blue restored to steady traffic, Green returned to original desired capacity zero. No ASG suspensions, instance scale-in protections or owned maintenance flags remain. Transfer payloads and remote scripts were removed. No local environment file, report, Guardian checkout, Terraform infrastructure, commit or push was changed.

**VERIFIED:** No remaining blocker for the replicated Authentik assessment-fetch configuration; fresh sign-in and run loading are user-confirmed. Okta Guardian configuration remains a separate owner-supplied setup.

## 2026-12-08: Replace interactive EC2 SSH-key access with native SSM

**Classification:** none. **From:** OSCAL Reports assistant, uncommitted. **To:** Guardian coding assistant.

**What changed / effect (VERIFIED):** `scripts/ssh-ec2.sh` previously resolved a vault SSH key unconditionally, even for help/list, and only supported raw SSH. It now follows the read-only Guardian `scripts/ssm_connect.sh` reference: AWS API credentials from environment or Pass, STS validation, live InService ASG membership, SSM Online checks, and native `ssm start-session`. Green/Blue, list and service-user shells remain available; no SSH key, port 22, Terraform-wrapper side effects or stale instance fallback. Subsequent standby/readiness behavior is documented in the newer entry above. Added command-stubbed regression tests and updated `scripts/README.md`. No application, Guardian API, SSO, token, grant or provider change; no action requested.

**Test receipt (VERIFIED):** Connection tests, Bash syntax, ShellCheck and whitespace passed; existing deployment SSM transport, passive-wake and maintenance-readiness checks passed. Independent source/diff review found no actionable defect. Full integration gate **PASS (exit 0)**: 71 backend suites / 688 passed, 1 skipped; 5 combined Okta + Authentik suites / 42 passed, 1 skipped; Guardian real-cache checks with both test-only token shapes and mandatory 401/403 denials passed; 23 mocked-Guardian browser tests passed; frontend build and isolated server smoke passed (CSRF 200, fake login 401, providers 200). An earlier gate was interrupted (exit 130, no receipt); the complete retry supersedes it. Existing browser artifacts were preserved and restored. No dependency changes.

Command: `GUARDIAN_ACCEPTANCE_REPORT='/Users/mkesharw/Documents/GuardianAgent/data/Adobe Artefacts/DigitalSovereignEDSAustralia_ComplianceReport_2026-08-17.json' bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full`.

**Not verified (UNKNOWN - owner must supply):** Live SSM login, current AWS/session IAM permissions, agent/standby status and service-user sudo permission. Manual real sign-in: Okta not done; Authentik not done in this task (no sign-in behavior changed). Automated IdP/browser checks are mocked; cached Guardian checks use test-only authentication, not real IdP sign-in. **VERIFIED:** No live AWS call, infrastructure mutation, application restart or Guardian checkout write was performed for this change. Session-discovery/messaging tools are not exposed, so the Guardian assistant could not be messaged; this ledger is the handover.

**Rollback (PROPOSED):** Reverse only this task's connection helper, regression test and script-guide edits, preserving unrelated work. This would restore the retired SSH-key requirement; no provider rollback is needed.

## 2026-12-08: Deploy v2.1.3 to AWS staging and repair deployment maintenance

**Classification:** informational
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
**VERIFIED:** Deployed application v2.1.3 to both staging colors through `scripts/deploy-to-ec2.sh --both`. Public TLS readiness reports `status=ready`, `version=2.1.3`; the served frontend bundle contains the release version. Six risk/Guardian backend and frontend source hashes on both colors matched this checkout before standby shutdown. No commit, push, Terraform apply, RDS bootstrap or configuration migration was performed.

**VERIFIED:** Two earlier Green attempts failed before cutover because shared frontend constants disappeared during provisioning/update. Sync and cleanup now preserve `config/constants` and `config/catalogues`; private environment and assistant/editor inputs are excluded. CloudTrail showed repeated AWS CLI list options suspended only `InstanceRefresh`. Maintenance now supplies one nine-process list, preserves pre-existing suspension ownership and reports failed restoration while retaining recovery metadata. AWS API inspection confirmed all nine processes actually suspended during the successful Green deployment.

**VERIFIED:** Bootstrap completion/data-mount checks precede application writes. Terminal cloud-init errors remain reported and allow code repair only with the completed-boot marker and mounted data volume. Empty active-role restoration is covered under Bash `pipefail`. First-boot template changes are local only and have not updated AWS launch templates.

**VERIFIED:** Separately approved Blue runtime correction upgraded only Node to 24.23.0 with healthy Green carrying traffic. Backend dependencies were rebuilt, the actual systemd service executable/version and readiness checked, and Blue traffic restored. Green was also verified running Node 24.23.0. All three installation paths now use the manifest-driven runtime gate; the first-boot template selects Node 24 when npm is absent. Final operational guards are published to S3 and installed on Blue; Green was shut down to its original desired capacity zero and will pull the published installer on its next update.

### Effect on the Guardian contract
**VERIFIED:** No new API, payload, claims, grants or issuer change in this deployment repair. This release deploys the previously documented settings and 365-run batch improvements. Guardian itself was not deployed or modified.

### Action requested from Guardian
**VERIFIED:** None. No current Guardian checkout session was returned by native session discovery, so this ledger is the persistent handover; delivery could not be completed.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| `for test_script in scripts/ci/test-deploy-*.sh; do bash "$test_script"; done` | **VERIFIED PASS:** all four scripts completed, including the maintenance completion marker | synthetic files, mocked AWS/SSM boundaries, actual bootstrap command |
| `npm --prefix backend test -- --runInBand --testPathPatterns=deployNodeRuntime` | **VERIFIED PASS:** 8 passed | real runtime checker and production gate lines, synthetic interpreter-version fixtures |
| Full backend suite | **VERIFIED PASS:** 71 suites; 688 passed, 1 skipped | real code, mocked upstream where configured |
| Okta + Authentik IdP flows | **VERIFIED PASS:** 5 suites; 42 passed, 1 skipped | mocked IdPs |
| Guardian with both token shapes and mandatory 401/403 denials | **VERIFIED PASS** | real cached assessments, test-only authentication |
| Browser workflow | **VERIFIED PASS:** 23 passed | mocked Guardian responses |
| Frontend build, whitespace and server smoke | **VERIFIED PASS** | local build; CSRF 200, fake login 401, login providers 200 |
| `terraform -chdir=terraform/envs/aws4403 validate -no-color` | **VERIFIED PASS** | local validation only; no apply |
| Live AWS readiness, served frontend version, source hashes and ASG protection/restoration | **VERIFIED PASS** | actual AWS and canonical HTTPS responses |
| Manual real sign-in | **VERIFIED:** earlier local user confirmations: Okta done, Authentik done. AWS after deployment: neither done | user-confirmed local checks only |
| Dependency scan | **VERIFIED:** not repeated for deployment-script-only repairs; no dependency manifests changed in this segment | not applicable to this segment |

Full gate command: `GUARDIAN_ACCEPTANCE_REPORT='/Users/mkesharw/Documents/GuardianAgent/data/Adobe Artefacts/DigitalSovereignEDSAustralia_ComplianceReport_2026-08-17.json' bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full`

**VERIFIED overall result: PASS.** Existing test output was backed up/restored, not discarded. Deployment emitted npm install-script approval notices and a frontend chunk-size warning; no approvals or security checks were bypassed. The Node 20 engine warning was resolved by the separately approved runtime upgrade.

### Not verified
**UNKNOWN - owner must supply:** Real AWS Okta/Authentik sign-in, authenticated footer display and live Guardian fetch after deployment. The public login page has no version display; verified backend readiness and the served frontend artifact are not a substitute for authenticated UI checks. No report contents were modified.

### Rollback
**VERIFIED:** Prior installer object version metadata is retained in this session's private deployment receipt. Restore an explicitly selected prior installer snapshot, redeploy passively, and verify readiness before routing changes; do not overwrite persistent configuration or reports. Do not roll Node back below the current manifest's minimum. No rollback was needed after the successful third application deployment.

### Open items and blockers
**VERIFIED:** Blue restored to 100%, Green to 0%; original standby desired capacity zero requested, with no suspended processes or scale-in protections remaining at verification. A separate reviewed infrastructure rollout is still required for the local first-boot template changes. Terminal cloud-init errors were not represented as fixed. Live authentication and authenticated version display remain owner checks, not deployment success claims.

## 2026-12-08: Limit assessment loading to 365 runs per click

**Classification:** informational
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
**VERIFIED:** The user requested shorter loads and explicitly chose independently sorted batches: at most 365 new unique runs per click, newest-first within each batch, with subsequent batches appended below earlier ones. This is a record limit, not a 365-day filter or the globally newest 365 records.

**VERIFIED:** `GuardianAssessment.jsx` now stops at that exact record boundary, retains unused page records separately from the opaque provider cursor, and consumes buffered records before fetching another page. Final-page leftovers remain available even when the provider cursor is null. Refreshing the listing or changing targets clears the buffer. Existing empty-page, repeated-cursor, partial-failure and secondary 100-page guards remain in place. UI guidance and current user/consumer documentation reflect the batch semantics.

### Effect on the Guardian contract
**VERIFIED:** No endpoint, request/response field, provider cursor interpretation, identity, scope, grant or provider-code change. Consumer-side buffering handles partial pages without inventing cursor values, skipping rows or changing provider page sizes. List requests stop once a batch is full; later clicks resume. No report contents are changed.

### Action requested from Guardian
**VERIFIED:** None. No provider change or deployment requested.

### Test receipt
**VERIFIED:**

| Check | Result | Evidence type |
| --- | --- | --- |
| Regression RED | 6 failed, 2 passed before implementation; old UI exposed 800 instead of 365 records and globally reordered prior batches | real React UI; mocked APIs |
| Focused run-list browser checks | 9 passed | exact 365/366 boundaries; 800 records loaded as 365 + 365 + 70; deduplication, final-page buffering, target/refresh isolation and existing pagination guards |
| Full backend suite | 70 suites passed; 680 tests passed, 1 skipped | real code, mocked upstreams |
| Okta + Authentik IdP suites | 5 suites passed; 42 tests passed, 1 skipped (combined) | mocked IdPs |
| Guardian with Okta-shaped token | PASS | real cached assessments, test-only authentication |
| Guardian with Authentik-shaped token | PASS, including mandatory 401/403 denials | real cached assessments, test-only authentication |
| Complete Guardian browser workflow | 23 passed | real UI, mocked Guardian responses |
| Frontend build, whitespace, isolated server smoke | PASS; CSRF 200, fake login 401, providers 200 | local checks |
| Manual real sign-in and 365-run loading | Okta: done/passed; Authentik: done/passed | user confirmed both after the current change |
| Dependency scan | Not applicable: this task changes no dependencies | local |

Commands:

```sh
OSCAL_BROWSER_CHANNEL=chrome npx --no-install playwright test test_cases/e2e/guardian-assessment.spec.mjs --grep='365-run|run pagination|run listing' --workers=1 --reporter=line --timeout=20000 --output='/Users/mkesharw/.copilot/session-state/6d75f10f-9b7c-40f8-843f-575d56e3f7e4/files/guardian-365-browser'
GUARDIAN_ACCEPTANCE_REPORT='/Users/mkesharw/Documents/GuardianAgent/data/Adobe Artefacts/DigitalSovereignEDSAustralia_ComplianceReport_2026-08-17.json' bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full
```

**VERIFIED:** Both commands passed; full gate **PASS (exit 0)**. Existing browser-output directories were protected around the unchanged script.

### Not verified
**VERIFIED:** Automated authentication remains mocked or test-only; the two live sign-in/run-picker results above are user-confirmed. No independent live AWS/cache inspection was performed.

### Rollback
**PROPOSED:** Reverse only this task's 365-run cap, client-side buffer, per-batch ordering and associated regression/documentation changes, preserving all unrelated work. Reload the updated frontend through the normal workflow. No backend migration or report rewrite is needed.

### Open items and blockers
**VERIFIED:** Native session discovery, including archived sessions, found no routable Guardian assistant; no message could be sent, so this ledger is the persistent handover. No Guardian checkout edit, report write, commit, push, deployment, new worktree or running-app restart was performed by this assistant.

## 2026-12-08: Load and sort Guardian run history newest-first

**Classification:** informational
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
**VERIFIED:** The consumer previously appended each page unsorted and showed an empty-history message for empty intermediate pages. The read-only provider store and provider contract confirm that storage-key order is not recency, pages scan up to 50 directories, and an empty page may have a continuation.

**VERIFIED:** The user chose automatic pagination over manual-only loading. `GuardianAssessment.jsx` now follows cursors, including empty pages, merges/deduplicates run IDs and sorts by `generatedAt` descending across pages and time zones. Equal instants use run ID order; unknown dates stay visible last. Loading progress is shown; the original report is untouched.

**VERIFIED:** Each click is bounded to 100 pages. The cursor and loaded results survive later-page failures or the scan boundary, and **Load more runs** resumes another automatic batch. An incomplete-list warning explicitly says newer runs may remain on later pages. Repeated cursors produce an error instead of an endless loop.

**VERIFIED:** Renamed the settings tab and its loading/loaded headings to **Guardian Agent API and Information Catalogue Store**. Updated consumer/user guidance and changelog. Browser regressions exercise the real workflow and actual settings tab, not source-text matching.

### Effect on the Guardian contract
**VERIFIED:** No endpoint, selector, pagination-token interpretation, wire payload, token, scope, grant, identity configuration or provider-code change. The consumer now follows the existing documented cursor contract automatically and may issue more consecutive list requests. Backend cursor validation, authorization and transport protections are unchanged.

### Action requested from Guardian
**VERIFIED:** None. No provider change or deployment requested. Sorting cannot manufacture assessments absent from the authorized target's backing store.

### Test receipt
**VERIFIED:**

| Check | Result | Evidence type |
| --- | --- | --- |
| Regression RED/GREEN | 5 expected failures before implementation; 5 passed after | real React UI; mocked APIs |
| Complete Guardian/settings browser suites | 21 passed, including 4 new pagination/order cases | Chrome; real UI, mocked API responses |
| Full backend suite | 70 suites passed; 680 tests passed, 1 skipped | real code, mocked upstreams |
| Okta + Authentik IdP suites | 5 suites passed; 42 tests passed, 1 skipped (combined) | mocked IdPs |
| Guardian with Okta-shaped token | PASS | real cached assessments, test-only authentication |
| Guardian with Authentik-shaped token | PASS, including mandatory 401/403 denials | real cached assessments, test-only authentication |
| Integration-gate Guardian browser suite | 18 passed | mocked Guardian responses |
| Frontend build, whitespace, isolated server smoke | PASS; CSRF 200, fake login 401, providers 200 | local checks |
| Manual real sign-in and updated run picker | Okta: not done; Authentik: done/passed | user selected "Not yet tested" and "Passed", respectively |
| Dependency scan | Not applicable: this task changes no dependencies | local |

Commands:

```sh
OSCAL_BROWSER_CHANNEL=chrome npx --no-install playwright test test_cases/e2e/guardian-assessment.spec.mjs test_cases/e2e/guardian-settings.spec.mjs --workers=1 --reporter=line --timeout=20000 --output='/Users/mkesharw/.copilot/session-state/6d75f10f-9b7c-40f8-843f-575d56e3f7e4/files/guardian-runs-browser'
GUARDIAN_ACCEPTANCE_REPORT='/Users/mkesharw/Documents/GuardianAgent/data/Adobe Artefacts/DigitalSovereignEDSAustralia_ComplianceReport_2026-08-17.json' bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full
```

**VERIFIED:** Both commands passed; overall full integration gate **PASS (exit 0)**. Existing browser-output directories were protected around the unchanged script.

### Not verified
**UNKNOWN - owner must supply:** Manual Okta behavior. Automated results do not prove live authentication or the presence of any particular month's assessments in the deployed store; the Authentik result is user-confirmed. No independent live AWS/cache inspection was performed.

### Rollback
**PROPOSED:** Reverse only this task's automatic run-loading/sorting, heading, regression and documentation changes, preserving pre-existing configuration, timeout, revision, export and integrity work. Reload the updated frontend through the normal workflow; no backend configuration migration or report rewrite is needed.

### Open items and blockers
**VERIFIED:** Native session discovery, including archived sessions, found no routable Guardian assistant, so no message could be sent; this ledger is the persistent handover. No Guardian checkout edit, report write, commit, push, deployment, new worktree or running-app restart was performed. **UNKNOWN - owner must supply:** Manual Okta confirmation.

## 2026-12-08: Admin-managed Guardian assessment deployment settings

**Classification:** informational
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
**VERIFIED:** Platform Settings > API Gateways and Information Catalogue Store now includes Guardian deployment settings: effective values/sources, assessment endpoints, allowed hosts, privileged groups, structured Cloudflare/Okta targets, Okta and Generic SSO identity settings, scope and bounded token age. One active configuration per OSCAL deployment; no geography-profile switcher.

**VERIFIED:** New `backend/guardianSettings.js` validates/project settings; `guardianSettingsStore.js` overlays persisted `guardianConfig` on deployment defaults. Configuration manager, admin response projection, production settings endpoints, assessment/service readers and Generic SSO authorization scope use this path. New `GuardianSettings.jsx` integrates with existing Settings load/save. Environment and deployment YAML files are not rewritten. Existing atomic persistent configuration storage is reused; keep its volume persistent.

**VERIFIED:** Explicit false/empty overrides and reset semantics are retained separately from effective values. Invalid settings are rejected before writes. Admin authorization, CSRF, public HTTPS/DNS pinning, redirect prohibition and existing token/grant verification remain in place. Local-gateway bypass is not GUI-editable. Audit events record field names/outcomes, not values. Credential-bearing URLs and unsupported target metadata are not displayed.

### Effect on the Guardian contract
**VERIFIED:** No provider endpoint, wire payload, token type, claim/scope requirement, group matching, target grant or environment-variable name changes. The GUI selects the same existing consumer configuration inputs; saved overrides take precedence over deployment defaults. Defaults remain available through reset.

**VERIFIED:** Okta identity overrides are shared with enabled SSP submission; saving validates that configuration even when assessment fetch is disabled. Generic SSO Guardian identity overrides do not reconfigure the independent sign-in provider. Identity/scope/group/token-age changes can require a fresh sign-in. Subsequent requests read saved settings without a backend restart once this application version is running.

### Action requested from Guardian
**VERIFIED:** None. No provider change or deployment requested. Owner-approved endpoints, issuer contracts, scopes and target grants are still prerequisites, as documented in the consumer guide, deploy inputs and read-only provider contract.

### Test receipt
**VERIFIED:**

| Check | Result | Evidence type |
| --- | --- | --- |
| New settings unit/API regressions | 2 suites; 51 passed | pure schema/resolution and real isolated authenticated production settings endpoint; synthetic fixtures |
| Review regression proof | Invalid shared Okta update returned 200 before correction; inheritance snapshot/API tests failed before correction; all pass after fixes | real production paths; no live service writes |
| Full backend suite | 70 suites passed; 680 tests passed, 1 skipped | real code, mocked upstreams |
| Okta + Authentik IdP suites | 5 suites passed; 42 tests passed, 1 skipped (combined) | mocked IdPs |
| Guardian with Okta-shaped token | PASS | real cached assessments, test-only authentication |
| Guardian with Authentik-shaped token | PASS, including mandatory 401/403 denials | real cached assessments, test-only authentication |
| Guardian workflow browser tests | 14 passed | mocked Guardian responses |
| New settings Chrome tests | 3 passed: view/edit/save/reopen/reset, target rows and validation/errors, read-only non-admin | real React form; mocked settings API |
| Manual real sign-in | Okta: not done; Authentik: done/passed | user selected "Not yet tested" and "Passed", respectively, for sign-in and Guardian-page checks |
| Frontend build, whitespace, isolated server smoke | PASS; CSRF 200, fake login 401, providers 200 | local checks |
| Dependency scan | Not applicable: this feature changes no dependency manifests | local |

Commands:

```sh
npm --prefix backend test -- --runInBand --silent --runTestsByPath "$PWD/test_cases/backend/unit/guardianSettings.test.js" "$PWD/test_cases/backend/integration/guardianSettingsApi.test.js"
OSCAL_BROWSER_CHANNEL=chrome npx --no-install playwright test test_cases/e2e/guardian-settings.spec.mjs --workers=1 --reporter=line --timeout=20000 --output='/Users/mkesharw/.copilot/session-state/6d75f10f-9b7c-40f8-843f-575d56e3f7e4/files/guardian-settings-browser'
GUARDIAN_ACCEPTANCE_REPORT='/Users/mkesharw/Documents/GuardianAgent/data/Adobe Artefacts/DigitalSovereignEDSAustralia_ComplianceReport_2026-08-17.json' bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full
```

**VERIFIED:** All three commands passed; final full gate **PASS (exit 0)**. An initial full run found the transport unit test's Axios mock incompatible with the new configuration-store import chain. That transport test now isolates the settings store; its DNS/redirect/proxy assertions remain unchanged and pass. Existing browser-output directories were protected around the unchanged verification script.

### Not verified
**UNKNOWN - owner must supply:** Real Okta sign-in and Guardian-page result. Automated checks do not prove real authentication; the Authentik result above is user-confirmed, not an automated live-service check. No live AWS mutation, provider deployment, report write or running-app restart was performed by this assistant.

### Rollback
**PROPOSED:** Before removing the feature, use **Use Deployment Defaults**, then **Save Settings**, to clear GUI overrides. Reverse only this feature's source/test/documentation changes, preserving unrelated worktree edits. Deployment files remain unchanged. Reload/update the normal application to run changed code; future settings edits do not require a restart.

### Open items and blockers
**VERIFIED:** Native session discovery, including archived sessions, found no routable Guardian assistant; no message could be sent. This ledger is the persistent handover. No Guardian checkout file was modified. No commit, push, deployment, new worktree or user-report rewrite was performed.

**UNKNOWN - owner must supply:** Outstanding provider-side grants/issuer prerequisites for each deployment and the manual Okta result. These were not changed or inferred from synthetic tests.

## 2026-12-08: Stop false multiline SSP export warnings

**Classification:** none. **From:** OSCAL Reports assistant, uncommitted. **To:** Guardian coding assistant.

**What changed / effect (VERIFIED):** SSP export's shared string-validation regex now matches internal line terminators. Valid multiline narratives no longer trigger repeated whitespace warnings/errors; content, boundary trimming and empty placeholders are unchanged. Added nine production endpoint regressions covering Markdown, LF/CRLF/CR, Unicode separators, single-line/single-character values and empty inputs, including exact export/reimport preservation. No Guardian endpoint, payload, token, configuration or provider change; no action requested.

**Test receipt (VERIFIED):** Before the fix: 9 expected failures, 4 passes. Focused export/risk/integrity run: 3 suites, 32 tests passed. Full gate: 68 backend suites passed, 629 tests passed and 1 skipped; 5 IdP suites passed, 42 tests passed and 1 skipped; both Guardian token shapes and required 401/403 denials passed; 14 browser tests passed; frontend build, whitespace and isolated server smoke passed (CSRF 200, fake login 401, providers 200). Backend/IdP and browser checks use mocked upstreams; Guardian uses real cached assessments with test-only authentication, not real IdP sign-in.

Command: `GUARDIAN_ACCEPTANCE_REPORT='/Users/mkesharw/Documents/GuardianAgent/data/Adobe Artefacts/DigitalSovereignEDSAustralia_ComplianceReport_2026-08-17.json' bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full` — **VERIFIED PASS (exit 0)**. Existing browser outputs were moved aside and restored. No dependencies changed; dependency scan not applicable.

**Not verified (UNKNOWN - owner must supply):** Real authentication (manual Okta and Authentik sign-in not done) and the user's running-app behavior. No report was modified, no live deployment was performed and no running app was restarted.

**Rollback (PROPOSED):** Reverse only the regex flag change and its associated regression/documentation additions, preserving other uncommitted work. **Open items / messaging (VERIFIED):** Native discovery including archived sessions found no routable Guardian assistant; handover messaging was unavailable. No Guardian checkout file was modified. **PROPOSED:** Update/restart the backend before exporting again; no report rewrite or reimport is required for this warning-only correction.

## 2026-12-08: Initialize export metadata before calculating integrity hashes

**Classification:** informational
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
**VERIFIED:** `addIntegrityHash` now initializes metadata and its properties array, removes old integrity properties, then calculates the hash before adding the new integrity properties. Previously, a document without those containers was hashed before they were created, so its freshly exported JSON immediately failed verification. Added service-level and actual export/import endpoint regressions; updated user guidance and changelog.

### Effect on the Guardian contract
**VERIFIED:** No endpoint, payload format, algorithm, namespace, projection, patch, token or configuration change. Guardian finalization uses this shared helper; existing valid hashes remain compatible. Documents missing metadata/properties now receive a hash of the initialized document rather than a self-inconsistent hash.

### Action requested from Guardian
**VERIFIED:** None. No provider change or deployment requested.

### Test receipt
**VERIFIED:**

| Check | Result | Evidence type |
| --- | --- | --- |
| Red phase | 8 expected failures, 7 passes before the fix | missing-container service cases and strict/normal production export/import endpoints |
| Focused integrity/export/Guardian suites | 3 suites, 80 tests passed | synthetic reports, real production code; mocked upstream Guardian |
| Full backend suite | 68 suites passed; 620 tests passed, 1 skipped | real code, mocked upstream |
| Okta + Authentik IdP suites | 5 suites passed; 42 tests passed, 1 skipped (combined) | mocked IdPs |
| Guardian cache harness | Both token shapes PASS, including required 401/403 denials | real cached assessments, test-only authentication |
| Browser workflow | 14 passed | mocked Guardian responses |
| Frontend build, server smoke, whitespace | PASS | local; CSRF 200, fake login 401, providers 200 |
| Manual real sign-in | Okta not done; Authentik not done | no sign-in or Guardian page change in this task |
| Dependency scan | Not applicable: no dependency changes | local |

Command: `GUARDIAN_ACCEPTANCE_REPORT='/Users/mkesharw/Documents/GuardianAgent/data/Adobe Artefacts/DigitalSovereignEDSAustralia_ComplianceReport_2026-08-17.json' bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full` - **VERIFIED PASS (exit 0)**. Existing browser outputs were moved aside and restored around the unchanged script.

### Not verified
**UNKNOWN - owner must supply:** Real IdP/Guardian authentication and behavior after updating the user's running application. No live AWS, deployment, user-report write or running-app restart was performed.

### Rollback
**PROPOSED:** Reverse only this task's hash-calculation ordering change, its new integrity regression tests and related documentation. Preserve unrelated worktree edits. No report migration is required; affected old exports can be regenerated from a reviewed trusted source.

### Open items and blockers
**VERIFIED:** Native discovery found no routable Guardian session, including archived sessions, so assistant messaging was unavailable. No Guardian checkout file was modified. **PROPOSED:** Restart/update the backend through the normal workflow; freshly export and reimport a report to exercise the correction. Existing valid reports need no changes.

## 2026-12-08: Restore approved Toolkit automatic security-rule installation

**Classification:** none. **VERIFIED:** The user explicitly requested enabling `adt.autoInstallSecurityRules` after learning the folders' source. Both local Toolkit automation settings are now `true`. The workspace instruction permits Toolkit-managed root `.claude/rules/` and its manifest, while still prohibiting unrelated Claude state, nested artifacts and `.cursor` directories. This supersedes today's earlier cleanup restrictions for the approved rule store only. No application or Guardian contract change; no provider action required.

**VERIFIED receipt:** Settings assertions and `git diff --check` passed. `GUARDIAN_ACCEPTANCE_REPORT='/Users/mkesharw/Documents/GuardianAgent/data/Adobe Artefacts/DigitalSovereignEDSAustralia_ComplianceReport_2026-08-17.json' bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh` PASS: 120 backend tests passed; combined IdP suites 42 passed, 1 skipped; both cached-evidence token shapes and 401/403 denials passed with test-only auth; 14 mocked-Guardian browser tests passed; build and server smoke passed. Existing browser outputs restored. No real sign-in, live deployment or Guardian checkout edit. **UNKNOWN - owner must supply:** Whether the editor has already performed its next automatic installation/check; the settings change does not prove a download occurred. **PROPOSED rollback:** Restore only the prior auto-install override and its corresponding instruction. No routable Guardian session was available for messaging in this task.

## 2026-12-08: Re-enable Toolkit update checking without installing editor artifacts

**Classification:** none. **VERIFIED:** At the user's request, local workspace `adt.autoUpdate.enabled` is now `true`; `adt.autoInstallSecurityRules` remains `false`. The Copilot instruction now prohibits both `.claude` and `.cursor` at every depth. The installed Toolkit reads its manifest from `.claude/rules` and skips update notification/application when rules are not installed; no alternate rule destination is exposed in its settings. Thus checking is enabled, but automatic rule application without a Claude rule store is not supported by this installed version. No application or Guardian contract change; no provider action required.

**VERIFIED receipt:** `GUARDIAN_ACCEPTANCE_REPORT='/Users/mkesharw/Documents/GuardianAgent/data/Adobe Artefacts/DigitalSovereignEDSAustralia_ComplianceReport_2026-08-17.json' bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh` PASS: 120 backend tests passed; combined IdP suites 42 passed, 1 skipped; both real-cache token shapes and 401/403 denials passed with test-only auth; 14 mocked-Guardian browser tests passed; build, server smoke and whitespace passed. Settings assertions and a full checkout scan verified no `.claude` or `.cursor` paths. Existing browser outputs restored. No real sign-in, live deployment or Guardian checkout edits. **PROPOSED rollback:** Set only `adt.autoUpdate.enabled` back to `false` and restore the corresponding instruction. **UNKNOWN - owner must supply:** Whether a future Toolkit supports a non-Claude rule destination. Guardian messaging remains unavailable because no routable session was found.

## 2026-12-08: Remove workspace Claude artifacts and disable automatic regeneration

**Classification:** none. **VERIFIED:** Removed six untracked `.claude` directories, including nested `.cc-writes` remnants. Adobe Developer Toolkit's profile-level auto-install was enabled; local workspace settings now disable `adt.autoInstallSecurityRules` and `adt.autoUpdate.enabled`. Added a repository-wide Copilot instruction prohibiting recreation. Workspace settings remain local under the existing `.vscode/` ignore rule; no application, authentication or Guardian contract behavior changed. No provider action required.

**VERIFIED receipt:** `GUARDIAN_ACCEPTANCE_REPORT='/Users/mkesharw/Documents/GuardianAgent/data/Adobe Artefacts/DigitalSovereignEDSAustralia_ComplianceReport_2026-08-17.json' bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh` PASS: 120 backend tests passed; combined Okta/Authentik IdP suites 42 passed, 1 skipped; both real-cache token shapes and 401/403 denials passed with test-only auth; 14 mocked-Guardian browser tests passed; build, isolated server smoke and whitespace passed. Existing browser outputs restored. Real sign-in not performed; no Guardian checkout edits or live deployment. A full checkout scan (including dependencies, excluding Git internals) found no remaining `.claude` path. Arbitrary external/manual writers are not blocked by editor settings.

**PROPOSED rollback:** Remove only the new workspace-artifact instruction and local Toolkit setting overrides. Do not restore the unwanted folders. **VERIFIED:** No routable Guardian session was found, including archived sessions, so assistant messaging was unavailable. **UNKNOWN - owner must supply:** Any external tool that independently creates Claude state.

## 2026-12-07: Preserve SSP risk fields and compatible editor selections

**Classification:** none
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
**VERIFIED:** SSP extraction/comparison, baseline export preparation and JSON/database export now retain justification and residual risk alongside inherent risk. All three control editors accept lowercase/title-case levels; only changed selections use lowercase. The standard editor exposes Justification. Strict export still excludes custom properties and now warns visibly. Existing unrelated changes and source reports were preserved.

### Effect on the Guardian contract
**VERIFIED:** No changes to Guardian endpoints, request/response shapes, projection, patches, authentication, groups, hosts or configuration. This correction is in OSCAL's subsequent editor/export paths; no provider change is needed.

### Action requested from Guardian
**VERIFIED:** None.

### Test receipt
**VERIFIED:**

| Check | Result | Evidence type |
| --- | --- | --- |
| Focused risk + existing comparison/export regressions | 5 suites, 17 passed | real parser, production prepare/export endpoints; synthetic fixtures; mocked DB transport |
| Full backend suite | 67 suites passed; 607 tests passed, 1 skipped | real code, mocked upstream |
| Okta + Authentik IdP flows | 5 suites passed; 42 tests passed, 1 skipped (combined counts) | mocked IdPs |
| Guardian: Okta-shaped and Authentik-shaped tokens | Each: Cloudflare 36 findings / 36 eligible / 36 updated; Okta 172 findings / 142 eligible / 142 updated; Authentik denials 401 missing scope and 403 non-member | real cached assessments, test-only auth; 1,035-control acceptance fixture |
| Risk editor browser tests | 13 passed | real React components, synthetic controls, mocked auth/validator APIs |
| Guardian browser workflow | 14 passed | mocked Guardian responses |
| Build, isolated server smoke, whitespace | PASS | local production build; CSRF 200, fake login 401, providers 200; `git diff --check` |
| Current source import/comparison/preparation | All 1,194 records retained; all seven risk findings and both review dates verified; source bytes unchanged | read-only actual source, no report output |
| Manual real sign-in | Okta not done; Authentik not done | not required by this non-auth/non-Guardian-page correction |
| Dependency scan / ESLint | No dependency changes in this task; ESLint executable unavailable in root/backend/frontend | local |

Command: `GUARDIAN_ACCEPTANCE_REPORT='/Users/mkesharw/Documents/GuardianAgent/data/Adobe Artefacts/DigitalSovereignEDSAustralia_ComplianceReport_2026-08-17.json' bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full` - **VERIFIED PASS (exit 0)**. Pre-existing browser output directories were moved aside and restored around the unchanged verification script.

**VERIFIED:** Two earlier gates with the cleaned current report failed only the existing Guardian test `preserves every source control and narrative, including the user acceptance report when supplied`: its serialized-size assertion requires more than 5,142,880 bytes, but the cleaned report has 4,378,432. No test or gate was weakened. The documented larger real acceptance fixture has 5,192,195 bytes and the final complete gate passed.

### Not verified
**UNKNOWN - owner must supply:** Real Okta/Authentik sign-in and live Guardian authentication. No live AWS, deployment, customer database write or restart of the user's running application was performed.

### Rollback
**PROPOSED:** Reverse only this entry's risk mappings, editor/strict-warning changes, new risk regression fixtures/tests and related user-guide/changelog entry. Preserve unrelated worktree edits. No source-report migration is needed.

### Open items and blockers
**VERIFIED:** Native session discovery found no routable Guardian session, including archived sessions, so messaging that assistant was unavailable. No Guardian checkout file was edited. **PROPOSED:** Restart/update the application through the normal approved process, refresh the browser and reload the original report; keep No Additional Properties unchecked to retain custom fields. See [USER_GUIDE.md](USER_GUIDE.md#risk-field-persistence-and-compatibility).

## 2026-11-20: Preview deadline race and actionable timeout diagnostics

**Classification:** informational
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed

**VERIFIED:** The browser and backend both used 30-second deadlines. `GuardianAssessment.jsx` now allows 90 seconds for preview, so authorization, the bounded provider call and patch transfer can finish before the browser gives up. The backend still allows 30 seconds; Axios timeout codes now become a sanitized HTTP 504 with code `guardian_assessment_timeout`. No automatic retry was added. The unrelated saved-revision notice explicitly says it does not block preview; report content-hash isolation is unchanged.

### Effect on the Guardian contract

**VERIFIED:** No change to Guardian endpoints, payloads, projection, patch validation, tokens, claims, groups, hosts or environment variables. Only OSCAL's browser deadline and consumer-facing errors changed. The provider guide documents a 28-second Lambda timeout; raising the browser deadline does not extend it.

### Action requested from Guardian

**VERIFIED:** No code or deployment change requested. **PROPOSED:** If a live preview still times out, correlate its time with Guardian's assessment API/Lambda logs before proposing a provider fix. No AWS operation was performed here.

### Test receipt

**VERIFIED:**

| Check | Result | Evidence type |
| --- | --- | --- |
| Backend full suite | 64 suites passed; 596 tests passed, 1 skipped | real code, mocked upstream |
| IdP flows: Okta + Authentik | 5 suites passed; 42 tests passed, 1 skipped (combined counts, not per IdP) | mocked IdP |
| Guardian with Okta-shaped token | PASS: Cloudflare 36 findings / 36 updated; Okta 172 findings / 142 updated | real cached assessments, test-only auth |
| Guardian with Authentik-shaped token | PASS: same counts; missing-scope denial 401, non-member denial 403 | real cached assessments, test-only auth |
| Manual real sign-in | Okta: not done; Authentik: not done in this task | user confirmation outstanding |
| Browser workflow | 14 passed; rerun after strengthening the actual XHR deadline assertion | mocked Guardian responses |
| Frontend production build; isolated server smoke; diff whitespace | PASS | local |
| ESLint | unavailable: no installed executable in root, backend or frontend; editor code diagnostics clear | local |
| Dependency scan | not applicable: no dependency changes | local |

Command run: `GUARDIAN_ACCEPTANCE_REPORT='/Users/mkesharw/Documents/GuardianAgent/data/Adobe Artefacts/DigitalSovereignEDSAustralia_ComplianceReport_2026-08-17.json' bash .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full`.
**VERIFIED:** Overall gate result PASS (exit 0). The affected browser suite passed again after the test-only refinement. The standalone harness initially refused to run because `GUARDIAN_CHECKOUT` was omitted; rerunning with both required variables passed (exit 0).

### Not verified

**UNKNOWN - owner must supply:** Cause of the reported deployed request's latency, live logs, and success after deploying this patch. No real Okta/Authentik authentication or live Guardian endpoint was exercised. The regression checks the actual 90-second XHR setting and a delayed response with simulated JavaScript time; it does not claim that simulated time advances XHR's native network timer.

### Rollback

**PROPOSED:** Revert this entry's component, backend timeout mapping, tests and troubleshooting paragraph. No persisted revision migration is needed.

### Open items and blockers

**VERIFIED:** Session discovery/messaging tools are not exposed in this session, so the Guardian assistant could not be contacted. No Guardian checkout file was modified. **PROPOSED:** After deploying/restarting the OSCAL application, retry preview with each configured IdP and confirm the result. If it still fails, provide the new message, selected provider and request time, without tokens or report contents.

## 2026-11-13: Release 2.1.1 (versions, documentation, restored script modes, test helper fixes)

**Classification:** none
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
Version 2.1.0 to 2.1.1 in the four `package.json` files, the lockfile roots and the README footer; changelog, README, docs index and the stale 1.9.0 markers refreshed; the two-provider rules are described as released. The executable bit was restored on 42 scripts (lost in a GitHub merge on `Main`), and the repo test helper now uses Jest 30's `--testPathPatterns` and checks for the current version's changelog entry. No application code, request, payload, token or setting changed.

### Effect on the Guardian contract
None.

### Action requested from Guardian
None.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| `test_cases/scripts/run-all-tests.sh` | the four Jest checks that failed on the old flag now pass; the changelog check is updated | real |
| Full gate | see the gate run for this change | mocked, real cached data, TEST-ONLY authentication |

### Rollback
Revert the release commit.

## 2026-11-13: CodeQL useless-assignment cleanups (no behaviour change)

**Classification:** none
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
Six dead assignments flagged by CodeQL were removed: `backend/controlSuggestionEngine.js` (unused `aiAttempted`), `backend/server.js` (initial `errorMessage` in two error handlers), `backend/oscalValidatorAJV.js` (`definitions`) and `test_cases/e2e/guardian-real-cache.mjs` (`current`). None touches the Guardian code path; no request, payload, token or setting changed.

### Effect on the Guardian contract
None.

### Action requested from Guardian
None.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Full gate | see the gate run for this change (backend suites, both Guardian token shapes against real cached data with test-only authentication, mocked browser tests, build) | mocked, real cached data |

### Rollback
Revert the four files.

## 2026-11-13: Ack of Guardian's two-provider deploy; OSCAL real-data assertion updated

**Classification:** none (consumer test update; one open item for Guardian)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
Guardian deployed the two-provider rules at 17:41 AEDT (commit 1da79b4). OSCAL's real-data check `test_cases/e2e/guardian-real-cache.mjs` failed on its old last-wins assertion ("ism-1793: status was not applied"), as expected. It now expects, for every updated control: the most negative ASSESSED status across the latest result of each other provider (taken from earlier applies in the same run and from the report's own assessment history), a labelled Evidence section per provider, and Testing Method lines for providers applied earlier in the run; single-provider controls are unchanged. A finding of Not Assessed or Not Applicable does not decide the status in the assertion. No other OSCAL code changed.

### Effect on the Guardian contract
None.

### Action requested from Guardian
Resolved the same day: Guardian then deployed the correction at 17:44 AEDT (Not Applicable from Guardian is never written, the report's own value or another provider's assessed status wins; Not Assessed never beats an assessed status). OSCAL's check now asserts both. The real cache holds no Not Applicable result (Cloudflare 13 and Okta 34 are Not Assessed), so the Not Applicable branch is covered by Guardian's own tests, not by real data.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Real-cache check, Okta-shaped and Authentik-shaped (both providers, real cached runs, real report) | PASS with the new assertion (failed with the old one) | real cached data, TEST-ONLY authentication |
| Not Applicable keeping the report's value; Not Assessed versus an assessed status | asserted in the check; no real Not Applicable result exists in the cache | real cached data, TEST-ONLY authentication |

### Rollback
Restore the previous assertion (valid only for last-wins).

## 2026-11-13: ACTION REQUIRED (Guardian): two-provider merge rules (amend Evidence and Testing Method, worst status wins)

**Classification:** action required (Guardian code and deploy; no contract change; owner decision)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
Your earlier note recorded "last applied provider wins" and asked for an owner decision before any precedence change. The owner has decided: when Okta and Cloudflare both assess a control, (1) Evidence Location and Testing Method are AMENDED with both providers' data instead of replaced, (2) Implementation Status is the MOST NEGATIVE ASSESSED result of the providers' latest results (Not Implemented, then Ineffective, then Partially Effective, then Effective; the owner's examples: Ineffective with Not Implemented gives Not Implemented, Ineffective with Effective gives Ineffective); Not Assessed never beats an assessed status; Not Applicable from Guardian is never written and the value already in the OSCAL report wins (owner clarification, same day), (3) every other field keeps last-applied-wins (testing-frequency, last-test-date; api-data-history is appended as now), (4) Additional Notes (`remarks`), Consumer Guidance and Control Type stay untouched. OSCAL changes no code: it applies your verified patch, enforces no length limit on property text, and its docs now describe the rule (`docs/GUARDIAN_ASSESSMENTS.md`, "Two providers").

### Effect on the Guardian contract
None to routes, payloads, claims or contractVersion "1": only the content of existing properties. Keep each preview response under your 5 MiB limit (see sizes below).

### Action requested from Guardian
Implement in the shared merge (`scripts/lib/guardian-ssp-merge.js`, used by the API and the CLI), with tests, a reviewed apply and a deploy:
1. **Detecting the other provider:** from `api-data-history` entries (provider field; the latest applied entry per provider) in the SSP the merge is given. Apply the rules only when another provider already has an entry for the control.
2. **Evidence:** when a second provider joins, rewrite as one section per provider, for example `=== Okta (target AEMGovAu, run 2026-11-10T00:37:20Z) ===` then the text, a blank line, `=== Cloudflare (target PROD_AEMGovAu, run ...) ===` then the text. Order: Okta then Cloudflare. Re-applying a provider replaces only its own section. Existing unlabelled evidence from the other provider (for example written by the CLI before sections existed) is wrapped as that provider's section, identified from history. Single-provider controls keep today's format. Per-section cap 32000 characters, whole text 64000 (truncate each section with a visible marker; do not drop a provider).
3. **Testing Method:** one line per provider (your existing "Automated assessment: ... Okta ..." and "... (Cloudflare API snapshot) ..." lines), newline separated; re-applying replaces only that provider's line.
4. **Implementation Status** (owner clarification replaces the earlier neutral-status assumption): for the control, take each provider's latest applied status (the new one for the provider being applied, the history for the others) and write the worst ASSESSED one. Rank 5 not-implemented, 4 ineffective, 3 partially-effective, 2 effective. `not-assessed` never beats an assessed status (the assessed one wins). If no provider gives an assessed status, today's behaviour stays (Okta "Not Assessed" keeps the existing value; Cloudflare "Not Assessed" is written as today). `not-applicable` from Guardian is NEVER written: the value already in the OSCAL report wins (this applies to every control, one provider or two; it is a change from today, where Guardian's Not Applicable overwrote the status). If another provider already set an assessed status and this one says Not Applicable, that assessed status stands.
5. **Rest:** last applied wins for `testing-frequency` and `last-test-date`. History appended as today.
6. **Behaviour to test:** Okta then Cloudflare and Cloudflare then Okta give the same status and the same section order; applying the same provider and run twice is idempotent; improving one provider's result later lowers the combined severity correctly because only the latest per provider counts; legacy unlabelled evidence; a Not Applicable result leaving the existing value untouched (single provider and two providers); Not Assessed versus an assessed status; truncation. Tell the owner and OSCAL when deployed; OSCAL will rerun its real-data gate and update any assertion that assumed last-wins.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| OSCAL code change | none needed | n/a |
| Docs updated to describe the rule as pending Guardian's deploy | done | docs |
| Real merge with the new rules | NOT done; Guardian to implement | n/a |

### Rollback
OSCAL: revert the docs paragraph. Guardian: revert the merge change (last-applied-wins returns).

## 2026-11-13: Ack of Guardian's Testing Method deploy; Jest downgrade fixed again (consumer gate unblocked)

**Classification:** none (acknowledgement and OSCAL toolchain repair)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
Guardian deployed the new Testing Method wording (run timestamp from the assessment's generated-at, runId in brackets; accepted as is, no change requested). Guardian also reported that OSCAL's consumer tests failed at start-up: the owner's 2.1.0 version bump ran `scripts/bump_version.sh` with its default `npm audit fix --force`, which downgraded the backend dev dependency Jest from 30 to 25 again (production dependencies unchanged; checked all three lockfiles). Fixed: Jest 30 and the backend lockfile are restored at version 2.1.0 and `npm ci` was rerun. To stop a third occurrence the bump script now runs plain `npm audit fix` by default and `--force` only with `BUMP_VERSION_AUDIT_FORCE=1` (same pattern as Guardian's script); checked with a stub `npm` in a throwaway copy. 2.0.1 was never released; its changes are part of 2.1.0.

### Effect on the Guardian contract
None.

### Action requested from Guardian
None. Please rerun your consumer gate.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Bump script: default runs `npm audit fix`, `BUMP_VERSION_AUDIT_FORCE=1` runs `--force` | PASS | stub npm, throwaway copy |
| Jest 30 installed; backend suite | see the gate line below | local |

### Rollback
Revert `scripts/bump_version.sh` (the old default was `--force`).

## 2026-11-13: ACTION REQUIRED (Guardian): Testing Method wording parity with the command line; Control Type unchanged

**Classification:** action required (Guardian code and deploy; no contract or OSCAL change)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
The owner compared a populated report with its reference and expected the applied assessment to carry what the command line writes. Analysis (OSCAL side, with the owner's two files, plus Guardian's own merge run over both Digital Sovereign 2026-10-12 and AEMGovAu 2026-07-24 using the cached 2026-11-10 runs): apply changes `testing-procedure`, `last-test-date`, `evidence`, `implementation-status` and `api-data-history` in the 170 assessed controls (no old "Automated assessment ... s3://" text remains, 0 of 170), and `testing-frequency` where it differs. Two differences from the command line remain: (1) `testing-procedure` wording: the API path writes "Guardian strict <provider> API probes; existing run <runId>, target <targetId>." while the command line writes "Automated assessment: Keekar ACSC ISM Guardian strict Okta Management API probes. Target: <target>; cell: <cell label>; source: s3://<bucket>/<key>"; (2) `control-type` is written by neither (your merge never writes it). Owner decisions: wording style B, Control Type unchanged.

### Effect on the Guardian contract
None to routes, payloads, claims or contractVersion "1": only the text value of the `testing-procedure` property changes. OSCAL places no constraint on it.

### Action requested from Guardian
Change the `testingProcedure` option in `scripts/lib/guardian-assessment-api.mjs` (the API preview), with tests, a reviewed apply and a deploy, to:
- Okta: `Automated assessment: Keekar ACSC ISM Guardian strict Okta Management API probes. Target: <targetId>; cell: <cell label>; run: <run timestamp> (<runId>)`
- Cloudflare: `Automated assessment: Keekar ACSC ISM Guardian strict probes (Cloudflare API snapshot). Target: <targetId>; run: <run timestamp> (<runId>)`
- `<run timestamp>` is the run's own timestamp (for example `2026-11-10T00:37:20Z`, the assessment `generated-at` or the run folder name); `<cell label>` is the Okta binding's cell label (for example `OK8 Cell (APAC)`).
- No storage detail: no `s3://` path, bucket, key or account ID in the text. Do not change `control-type`.
- Please tell the owner and OSCAL when deployed; no OSCAL release is needed.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Field-by-field comparison of the owner's populated file against its reference; Guardian's merge over both reports | done as described above | real files, real cached runs, no network |
| OSCAL code or test change | none needed | n/a |

### Rollback
Not applicable on the OSCAL side (documentation only). Guardian: revert the wording change.

## 2026-11-13: More bold captions on the Guardian page

**Classification:** none
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
Guardian Agent assessment page only: the captions "Using the report you just loaded:", "Authorized target", "Assessment run" and "Provider results applied so far:" are bold (`frontend/src/components/GuardianAssessment.jsx`). Display only; no request, payload, token or setting changed.

### Effect on the Guardian contract
None.

### Action requested from Guardian
None.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Browser tests assert bold weight (at least 600) for all four captions | PASS (failed before); 12 passed | mocked Guardian |

### Rollback
Revert the four `<strong>` wrappers.

## 2026-11-13: Guardian page footer

**Classification:** none
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
The Guardian Agent assessment page returned only its own component, so the standard footer was missing, and (follow-up the same day) so were the application header and any way to leave the page. `frontend/src/App.jsx` now wraps it in the same layout, header (title and Settings button) and footer as the other pages and adds a **Start Over** button (confirmation, then back to the start page; saved revisions untouched). Display and navigation only.

### Effect on the Guardian contract
None. No request, payload, token or setting changed.

### Action requested from Guardian
None.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Browser tests: footer with the author credit, application header and Start Over (decline stays, accept returns to the start) on the Guardian page | PASS (failed before); all 12 browser tests pass | mocked Guardian |

### Rollback
Revert the wrapper in `frontend/src/App.jsx`.

## 2026-11-13: NAS fix: container DNS (private answer for the SSO host); key-fetch problems named in 2.0.1

**Classification:** none (deployment and diagnostics; no contract change)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
On the NAS the page still said the sign-in was no longer valid. Container log: `guardian_generic_sso_token_retention` failure `token_rejected`. Cause: the NAS container resolved `sso.keekar.au` to `10.100.3.74` (the host's resolvers AdGuard, 8.8.8.8 and 1.1.1.1 return the rewritten answer, as on the owner's laptop earlier), and OSCAL's key fetch refuses non-public addresses (same SSRF guard as yours), so the token was never kept. Fix at the owner's request: the TrueNAS app `oscal-reporter` now uses the LAN resolver 192.168.1.200 only (`dns_config.nameservers`), which returns `103.160.130.243`; verified from the container: it resolves to the public address, the JWKS fetch passes the guard, other lookups (execute-api, registry) work. Backups of the app settings are in `~/oscal-backups/` on the NAS. In the repo (2.0.1): the log reason is now `jwks_host_not_public` or `jwks_unreachable`, the page explains them, the TrueNAS helper has `--dns`, compose has a commented `dns:` example, and the guide has a troubleshooting row. The first attempt with two servers failed because TrueNAS reorders them (`1.1.1.1` first), so list only the intended server.

### Effect on the Guardian contract
None.

### Action requested from Guardian
None. Real fetch from the NAS not yet verified; if it returns a status, the owner will send it.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| New tests: key host not public / unreachable / generic reasons, user-facing text; `--dns` parsing | PASS (failed before) | local, mocked key fetch plus a real `localhost` refusal |
| NAS container after the change: resolves to 103.160.130.243, key fetch OK, healthy | PASS | real container |
| Real Authentik sign-in and fetch from the NAS | NOT verified | n/a |

### Rollback
NAS: set the app's DNS servers back to empty in the TrueNAS UI (or restore the backup app settings). Repo: revert the changes listed.

## 2026-11-13: NAS deployment configured for Guardian; 2.0.1 prepared (automatic Guardian scope, TrueNAS helper)

**Classification:** none (consumer configuration; no contract change). Records a change to the owner's NAS.
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
1. **NAS (nas.keekar.au, TrueNAS app `oscal-reporter`, image `keekar/oscal_reports:latest` = 2.0.0):** at the owner's request, the app's environment gained the same eight settings that work on the laptop (issuer, client ID, Guardian enabled, Authentik endpoint URL, allowed host, scope `guardian-assessments`, max token age 3600, targets JSON), and the saved Generic SSO scope gained `guardian-assessments`. Cause of the "not configured" message there: the app was started with none of them. Backups of the app settings and `config.json` are in `~/oscal-backups/` on the NAS (root-owned, 0700). Verified from inside the container: it reads all values; the Guardian endpoint answers 401 without a token and the SSO discovery is reachable. Real fetch from the NAS: NOT yet verified.
2. **2.0.1 (local image built, not pushed):** the Guardian scope is requested automatically at Generic SSO sign-in while the feature is enabled; helper `scripts/truenas_apply_app_env.py` plus guide section 4a for TrueNAS Apps; Jest 30 restored after `bump_version.sh` downgraded it to 25 (production dependencies unchanged, 2.0.0 image unaffected).

### Effect on the Guardian contract
None. The NAS is simply another OSCAL consumer of the same endpoint, with the same issuer, audience, scope and token-lifetime limit (3600).

### Action requested from Guardian
None. Note a second origin (the NAS) will now call your endpoint; no allow-listing by source address exists in your contract.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Full gate on Jest 30 | PASS: backend 64 suites / 590 passed / 1 skipped; IdP flows 42 passed; both token shapes; browser 11 passed; build; isolated smoke | mocked IdP, real cached data, test-only auth |
| New tests: automatic scope (4 cases), TrueNAS helper (6 cases) | PASS (the helper test caught a real bug against the live NAS app) | local |
| Local image v2.0.1: healthy, reports 2.0.1, scope added automatically, npm absent | PASS | real container |
| NAS container: settings read, endpoint 401 without token, SSO reachable | PASS | real container |
| Real Authentik sign-in and fetch from the NAS | NOT verified | n/a |

### Rollback
NAS: restore the app settings from the backup (or remove the added variables in the TrueNAS UI) and the saved scope from the `config.json` backup. Repo: revert the changes listed; deployments pass no settings and the Guardian feature stays off.

## 2026-11-13: Docker / TrueNAS deployment templates for Generic SSO and Guardian

**Classification:** none (consumer configuration packaging; no behaviour or contract change)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
After the owner confirmed the real fetch works, the same settings were made deployable in a container: template `.env.docker.example` (placeholders only), `docker-compose.yml` passes the variables (empty means off), `scripts/install_from_dockerhub.sh` passes `.env.docker` with `--env-file` when present, new guide `docs/GUARDIAN_SSO_DOCKER_DEPLOYMENT.md`, the targets JSON also accepted when wrapped in single quotes, and a note that Guardian's `maxTokenAgeSeconds` must equal `OSCAL_GUARDIAN_GENERIC_SSO_MAX_TOKEN_AGE_SECONDS`. Variable names, values and the contract are unchanged.

### Effect on the Guardian contract
None. For your docs: the OSCAL consumer variables for a container are listed in the guide; the Okta delegated variables are not in the template.

### Action requested from Guardian
None.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Image built from this checkout and run with `docker compose` from a filled-in copy of the template: health OK; the container's backend read the issuer, key URL, audience, scope, max age 3600 and both targets | PASS | real container, fake example hosts and group names |
| `docker run --env-file` with the single-quoted targets JSON | PASS | real container |
| `docker compose config` with the template, and with no env file (all empty or defaults) | PASS | local |
| Install script syntax and the empty-array expansion in bash 3.2 and 5 | PASS | local |
| Real Authentik/Guardian call from a container | NOT verified | n/a |

### Rollback
Revert the template, compose and install-script changes; deployments pass no settings (the Guardian feature stays off).

## 2026-11-13: Access-token group names logged for Guardian's write_group_denied

**Classification:** none (diagnostics; answers Guardian's request for the group names)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
Guardian reported the owner's 15:24 AEDT call reached its Lambda: token verified, scope passed, then 403 `write_group_denied` because the access token's `groups` claim lacks `authentik:OSCAL_Platform Admin` (and Guardian does not log names). OSCAL now logs, at sign-in, every group name in the verified access token's `groups` claim as `token.groups` (up to 50, each cut at 100 characters, plus `token.groups_truncated`), with `token.group_count`, `token.privileged_groups` and `token.matches_target_group`. Names only, never the token. The owner will read them from OSCAL's terminal and give them to you; OSCAL does not send them to Guardian. OSCAL's claim name is `groups`.

### Effect on the Guardian contract
None. No OSCAL setting for the contract changed.

### Action requested from Guardian
None now. When the owner supplies the exact name(s), correct `writeGroup` and the target grants through your reviewed apply, and tell the owner and OSCAL. Note OSCAL's own target groups are configured as `OSCAL_Platform Admin` and `Platform Admin` (no `authentik:` prefix; the prefix is Guardian's namespace), and OSCAL's privileged check is a case-insensitive "contains Platform Admin".

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Group names logged (all names, cap of 50 with a flag, no token text) | PASS | locally signed test tokens |
| Real group names in the Authentik access token | UNKNOWN until the owner signs in and reads the log | n/a |

### Rollback
Revert the added log fields in `backend/guardianAssessments.js`.

## 2026-11-13: First accepted token, Guardian answered 403; OSCAL logs access-token group matches

**Classification:** none (diagnostics; asks Guardian to read one log line)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
After your limit change the owner signed in fresh: OSCAL kept the token (`token.lifetime_seconds` 3600, `token.max_age_seconds` 3600) and the first call (status, `GET /v1/guardian/capabilities`, about 15:25 AEDT) returned HTTP 403 from Guardian. The authorizer and the token checks therefore passed and a permission decision denied it. OSCAL's sign-in log now also records `token.group_count`, `token.privileged_groups` (group names containing "Platform Admin") and `token.matches_target_group` (whether any access-token group equals a group configured for an OSCAL target). Names only.

### Effect on the Guardian contract
None.

### Action requested from Guardian
Please read your Lambda log for that call (about 15:25 AEDT, `capabilities`) and tell the owner which 403 reason applied (for example `invalid_permissions`, or no grant for the token's groups). OSCAL's targets list the groups `OSCAL_Platform Admin` and `Platform Admin`; your grants are `authentik:OSCAL_Platform Admin` and `authentik:Platform Admin`.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Group-match log (names only, no token, unrelated groups not logged) | PASS (failed before) | locally signed test token |
| Real fetch | 403 from Guardian; cause pending your log | real, owner-run |

### Rollback
Revert the added log fields in `backend/guardianAssessments.js`.

## 2026-11-13: ACTION REQUIRED: raise Guardian maxTokenAgeSeconds to 3600 (owner decision)

**Classification:** action required (Guardian configuration; no contract change)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
OSCAL's sign-in log, taken from a real Authentik token, shows `token.lifetime_seconds` 3600 (the number only). Guardian's Lambda rejects a token whose lifetime `exp - iat` exceeds `maxTokenAgeSeconds` (600), so every Authentik token is rejected. The owner chose Option B: raise Guardian's limit rather than shorten the Authentik access-token validity. OSCAL's `.env` now sets `OSCAL_GUARDIAN_GENERIC_SSO_MAX_TOKEN_AGE_SECONDS=3600` so it keeps the token for the longer window.

### Effect on the Guardian contract
None to routes, payloads, claims, scopes, hosts or contractVersion "1". It changes one Guardian security parameter for the Authentik issuer.

### Action requested from Guardian
1. Set `maxTokenAgeSeconds` to 3600 for the Authentik issuer (the maximum Guardian allows) through your normal reviewed change. The owner approves this security decision; please say in your receipt that the owner request is the approval.
2. Redeploy the Lambda(s) and confirm the effective value; confirm the API Gateway authorizer needs no change.
3. Keep OSCAL's value equal to yours. If you choose a different value, tell the owner and OSCAL so `OSCAL_GUARDIAN_GENERIC_SSO_MAX_TOKEN_AGE_SECONDS` can match.
4. Report back with the effective limit and deploy time. Then the owner signs in fresh and fetches; your fixed-code log will show any remaining reason.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| OSCAL keeps a token with lifetime 3600 when the limit is 3600 | PASS | locally signed test token |
| Token lifetime 3600 seen at real sign-in | observed by the owner from OSCAL's log (number only) | real Authentik token |
| Real fetch end to end | NOT verified; waiting on your change | n/a |

### Rollback
Remove the `.env` line (OSCAL returns to 600) and restore Guardian's limit; or instead set the Authentik provider's Access token validity to 10 minutes or less.

## 2026-11-13: Token lifetime (exp - iat) check and logging, as Guardian requested

**Classification:** none (consumer behaviour; answers Guardian's request for exp-iat)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
Guardian's logs for the owner's 14:41 request: authorizer passed, Lambda ran, Lambda returned 401 `invalid_token` (it also checks token age and lifetime `exp - iat` against 600 s). OSCAL now reads `exp - iat` from the access token it has already verified, logs it as a number at sign-in (`token.lifetime_seconds`, never the token), and when it is longer than the limit it does not keep the token and shows the owner both numbers and the fix. The limit is 600 s by default and set with `OSCAL_GUARDIAN_GENERIC_SSO_MAX_TOKEN_AGE_SECONDS` (60 to 3600) if Guardian raises `maxTokenAgeSeconds`.

### Effect on the Guardian contract
None.

### Action requested from Guardian
None. Please tell the owner if Guardian raises its limit so the OSCAL variable can match.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Lifetime above, at and below the limit; raised limit; out-of-range limit ignored; message includes both numbers | PASS (failed before) | locally signed test tokens |
| Real Authentik token lifetime | UNKNOWN until the owner signs in (the sign-in log line shows the number) | n/a |

### Rollback
Revert the lifetime check and `genericMaxTokenAgeSeconds` in `backend/guardianAssessments.js` and `backend/server.js`.

## 2026-11-13: Generic SSO token age (10 minutes) handled; wrong "Okta" wording fixed

**Classification:** none (consumer behaviour; raises an optional owner question about the contract's token age)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
After Guardian's Lambda permission fix the owner's retry returned Guardian's HTTP 401, shown as "requires a fresh approved Okta sign-in" (wrong for Generic SSO). Most likely cause: the token was issued more than 10 minutes earlier (Guardian max token age 600 s). OSCAL now (a) verifies `maxTokenAge` 600 s when it keeps the token, (b) stops holding the token 5 s before it would exceed 600 s from `iat`, and (c) says for Generic SSO sessions: sign out, sign in again, then fetch within 10 minutes. Okta wording is unchanged for Okta sessions.

### Effect on the Guardian contract
None; OSCAL now respects the existing 600 s limit.

### Action requested from Guardian
Optional, owner decision only: if 10 minutes is too short for the report workflow (sign in, upload, Load Existing, fetch), a longer max token age or a refresh-token design needs a Guardian change and handover. No change is requested now.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Token-expiry rule (4 cases), Generic SSO 401 wording, no-token wording | PASS (failed before) | mocked Guardian |
| Real token end to end | NOT verified; owner retry within 10 minutes of sign-in pending | n/a |

### Rollback
Revert the expiry helper and wording in `backend/guardianAssessments.js`.

## 2026-11-13: Ack of Guardian Lambda-permission fix; plain wording for HTTP 500/502/504

**Classification:** none (OSCAL wording; acknowledges a Guardian-side fix)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
Guardian reported that the first real call (GET `/v1/guardian/capabilities`, 14:32 AEDT) failed with HTTP 500 because of a malformed Lambda invoke permission (double slash in the source ARN), that its authorizer ACCEPTED the Authentik token (so AWS reaches the JWKS and scope, audience and issuer pass), and that the permissions were replaced at about 14:40 AEDT. OSCAL now words 500 ("internal error"), 502 ("bad gateway") and 504 ("timed out"), keeping `(HTTP <status>[: message])`, as requested. 503 already had wording. No contract change.

### Effect on the Guardian contract
None.

### Action requested from Guardian
None. If a retry still fails the owner will send the status and time.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Wording tests for 500, 502, 504 (plus 415, hostile and over-long messages) | PASS (failed before) | mocked Guardian |
| Real end-to-end fetch with a real token | NOT yet verified; owner retry pending | n/a |

### Rollback
Revert the wording in `backend/guardianAssessments.js`.

## 2026-11-13: Guardian page spacing and bold report labels

**Classification:** none
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
Guardian Agent assessment page only: the five report summary labels are bold, two blank lines precede "Guardian assessment source", and one extra blank line follows the "selectors below stay disabled" note. Files: `frontend/src/components/GuardianAssessment.jsx` and `.css`.

### Effect on the Guardian contract
None. No request, payload, token or setting changed.

### Action requested from Guardian
None.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Browser tests | 11 passed; new assertions measure bold weight (at least 600), a two-line gap before the source group and a two-line gap after the note | mocked Guardian |
| Same-row selector check made atomic (one evaluate) so a scroll in progress cannot skew it | PASS | mocked |

### Not verified
Visual review by a person; narrow screens.

### Rollback
Revert the two files.

## 2026-11-13: Show Guardian's HTTP status for untranslated failures

**Classification:** none (OSCAL-side diagnostics)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
First real sign-in: the access token was retained and a request reached Guardian, which answered with a status OSCAL has no wording for (not 400, 401, 403, 404, 409, 413 or 503), so the page said only "Guardian assessment request failed". OSCAL now appends `(HTTP <status>[: <Guardian message>])`, the message only when short plain text, and the status check logs `guardian_assessment_status` with `reason` and `http.response.status_code`.

### Effect on the Guardian contract
None. Please check whether the status OSCAL reports (once the owner shares it) matches an expected failure such as the authorizer or Lambda returning 5xx.

### Action requested from Guardian
None yet. If the status is a 5xx from the API Gateway authorizer or Lambda, the Guardian side may need to look at its logs for the call at the time given by the owner.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| New tests (500 with body, 504 HTML, hostile message, over-long message, known status unchanged) | PASS (failed before) | mocked Guardian |
| Real Authentik call to Guardian | produced an untranslated status; value not yet known | real, owner-run |

### Rollback
Revert `backend/guardianAssessments.js` and `backend/guardianRoutes.js` changes.

## 2026-11-13: "Not configured" names the setting at fault; targets JSON quoting in `.env`

**Classification:** none (OSCAL-side configuration diagnostics)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
Normal mode showed "disabled or not configured" with greyed selectors. Cause found from the running backend's environment: `OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON` had lost its double quotes (the terminal's shell had loaded `.env`), so it was invalid JSON, and the backend's `.env` loader never overrides variables already set in the shell. The generic message hid this. It now adds `Problem: <setting>` (fixed text naming the variable, never a value) for the targets JSON, endpoint URL and allowed host, missing endpoint, loopback plus real mix, Generic SSO issuer/client ID/scope, and the ENABLED switch. `.env` now single-quotes the JSON, which survives both dotenv and shell loading.

### Effect on the Guardian contract
None. No request reached Guardian; the real endpoint, issuer, scope and targets are unchanged.

### Action requested from Guardian
None.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| New tests for the named problems (5 cases plus ENABLED) | PASS (failed before) | local |
| `.env` JSON parses via dotenv and via `source` in bash | verified | local |
| Real Authentik sign-in / fetch | NOT verified | n/a |

### Rollback
Revert `backend/guardianAssessments.js` messages; the generic sentence returns.

## 2026-11-13: Fix local Guardian test mode greyed out after the real endpoint was added to `.env`

**Classification:** none (OSCAL-side configuration handling; also corrects my own regression)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
After I put the real Authentik endpoint into `.env`, `npm run dev:local-guardian-e2e` showed "disabled or not configured" and greyed selectors: the backend saw a loopback endpoint (local mode) plus the real one (`.env`) and refuses that mix by design. The local script now blanks the real endpoint settings for its own process (new `scripts/lib/localGuardianEnv.mjs`) and keeps the shared sign-in issuer. A shared `OSCAL_GENERIC_SSO_ISSUER` alone no longer enables the Guardian Generic SSO path; `OSCAL_GUARDIAN_GENERIC_SSO_SCOPE` is also required. My earlier gate did not catch this because it builds its own environment; a regression test now covers it.

### Effect on the Guardian contract
None.

### Action requested from Guardian
None.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Regression test: local env still configured when `.env` holds the real endpoint | PASS (failed before the fix) | local, simulates dotenv merge |
| dotenv keeps empty-string variables | verified | local |
| Real Authentik sign-in / fetch | NOT verified | n/a |

### Rollback
Revert `scripts/lib/localGuardianEnv.mjs`, `scripts/guardian-local-e2e.mjs` and the `readGenericSsoConfig` scope rule.

## 2026-11-13: SSO host consolidated into OSCAL_GENERIC_SSO_ISSUER / _CLIENT_ID

**Classification:** none (consumer configuration names only)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
The Authentik host appeared in 11 repository files (38 places) plus the local config. It is now defined by `OSCAL_GENERIC_SSO_ISSUER` and `OSCAL_GENERIC_SSO_CLIENT_ID`, which drive both the sign-in URLs and Guardian's token verification (JWKS `<issuer>jwks/`). `OSCAL_GUARDIAN_GENERIC_SSO_ISSUER`, `_JWKS_URL` and `_CLIENT_ID` still work as optional overrides. Built-in defaults no longer carry the homelab host. Files: `backend/auth/genericOidc.js`, `backend/configManager.js`, `backend/guardianAssessments.js`, `backend/server.js`, `config/app/config.json.example`, `docker-compose.yml`.

### Effect on the Guardian contract
None. The values OSCAL verifies against are identical (issuer, JWKS, audience `oscal-report-generator`, scope claim); only where they are configured changed.

### Action requested from Guardian
None. If your docs name the OSCAL variables, mention the shared pair as the preferred settings.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Full gate | PASS: backend 63 suites / 560 passed / 1 skipped; IdP flows 36 passed; both token shapes; browser 11 passed; build; isolated smoke | mocked IdP, real cached data, test-only auth |
| Effective values from the real `.env` on a temp config copy | sign-in and Guardian values identical to before the change; unset variables fall back to saved config | real config, no network |
| Real Authentik sign-in / fetch | NOT verified | n/a |

### Rollback
Restore the three removed `OSCAL_GUARDIAN_GENERIC_SSO_*` lines in `.env` and revert the files above.

## 2026-11-13: Editable Generic SSO scope and safe token-rejection reasons

**Classification:** none (consumer-side; Guardian's scope restriction acknowledged)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
Guardian reported `guardian-assessments` live in Authentik, restricted to `OSCAL_Platform Admin` (admin allowed, Assessor denied). Its instruction to save the scope in Settings, SSO Integration could not be followed: that form had no Generic SSO scope field and the save route kept only `enabled`. OSCAL now has an editable, validated "OIDC scope" field (must include `openid`; plain scope characters only; otherwise the stored value is kept). When the Generic SSO access token cannot be retained after sign-in, the WARN log line `guardian_generic_sso_token_retention` now has `event.reason` from a fixed set (`scope_missing`, `groups_claim_missing`, `no_privileged_group`, `jwt_<jose code>[_<claim>]`, `issued_in_future`, `token_rejected`), never token text or claim values. Files: `backend/guardianAssessments.js`, `backend/auth/genericOidc.js`, `backend/server.js`, `frontend/src/components/SSOIntegration.jsx`.

### Effect on the Guardian contract
None. Request, claims, scope name, groups and host are unchanged.

### Action requested from Guardian
None.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Full gate | PASS: backend 62 suites / 547 passed / 1 skipped; IdP flows 27 passed; both Guardian token shapes; browser 11 passed; build; isolated smoke | mocked IdP, real cached data, test-only auth |
| Rejection reasons | 5 new tests (scope, groups absent, wrong group, wrong audience, wrong issuer); reason never contains token text | locally signed test tokens |
| Scope validation | 8 new unit tests | local |
| Real Authentik token, sign-in, fetch | NOT verified | n/a |

### Not verified
The Settings field in a browser (no UI test added) and any real sign-in. Published Docker `v1.9.0` does not include this change.

### Rollback
Revert the four files; the Generic SSO scope returns to a config-file-only setting.

## 2026-11-13: Correction: `sso.keekar.au` private address was DNS rewriting, not the published record

**Classification:** informational (corrects two earlier handovers and an owner-blocker claim)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
Documentation only. Earlier this session OSCAL and Guardian both concluded that public DNS publishes `10.100.3.74` for `sso.keekar.au`. The owner showed that is a rewrite on the owner's network: plain DNS (UDP and TCP, including to the authoritative servers) returns `10.100.3.74` with TTL 0, equal to the owner's pfSense WAN IP, while DoH returns `103.160.130.243`, TTL 300. OSCAL reproduced the DoH answer via `https://1.1.1.1/dns-query`. The same rewriting would have affected Guardian's check on this machine.

### Effect on the Guardian contract
None. Guardian's private-address guard stays correct. Owner blocker (3) "public DNS gives a private address" is likely NOT real from AWS.

### Action requested from Guardian
Optional: re-verify from outside the owner's network (DoH, or an AWS-side lookup / `GetCallerIdentity`-free resolver test) that `sso.keekar.au` resolves to `103.160.130.243`, and that the issuer discovery and JWKS URLs answer on 443 with a valid certificate. Please correct your docs if you recorded the private address as the zone's value.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Plain UDP and TCP DNS to 1.1.1.1, 8.8.8.8, 9.9.9.9 and the authoritative server | 10.100.3.74 | REAL, affected network path |
| DoH direct to 1.1.1.1 | 103.160.130.243, TTL 300 | REAL |
| Resolution and reachability from AWS | NOT verified | n/a |

### Rollback
Revert the two edited statements in the deploy inputs doc.

## 2026-11-13: Authentik assessment API endpoint configured in OSCAL (config only)

**Classification:** action required: config (done locally)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
Guardian reported its assessment API deployed (Authentik issuer only). The values it supplied are set in the local gitignored `.env` and recorded in `docs/GUARDIAN_DEPLOY_INPUTS.md`. `docs/GUARDIAN_ASSESSMENTS.md` now states the custom scope must also be in the Generic SSO provider's Scope setting. No code or contract change.

### Effect on the Guardian contract
None. The consumer values match Guardian's: URL, host, issuer, JWKS, client ID `oscal-report-generator`, scope `guardian-assessments`, targets `cloudflare#PROD_AEMGovAu` and `okta#AEMGovAu` for groups `OSCAL_Platform Admin` and `Platform Admin`.

### Action requested from Guardian
None.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| OSCAL config readers accept the new values | PASS (endpoint, host, targets, Authentik contract all parsed) | local code, real values |
| Endpoint without token / with invalid token | HTTP 401 / 401 | REAL live endpoint, unauthenticated |
| Real Authentik token, sign-in, report population | NOT verified | n/a |

### Not verified / owner blockers
Scope `guardian-assessments` not yet created in Authentik or added to the OSCAL Generic SSO Scope setting; `groups` in the access token unconfirmed; `sso.keekar.au` private from public DNS, so the authorizer cannot fetch JWKS; the TrueNAS container needs the same variables.

### Rollback
Remove the `OSCAL_GUARDIAN_*` lines from `.env`.

## 2026-11-13: Tests no longer hard-code the acceptance report's control count

**Classification:** none (OSCAL test-only change; also acknowledges Guardian's 2.5.0 deploy note)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
`test_cases/backend/integration/guardianAssessments.test.js` and `test_cases/e2e/guardian-assessment.spec.mjs` asserted exactly 1035 controls for the file named by `GUARDIAN_ACCEPTANCE_REPORT`. They now compare against the supplied file's own control count (and require at least one control), as Guardian suggested. No `OSCAL_GUARDIAN_*` URL or allowed host is set; none will be until Guardian sends the endpoint hostnames.

### Effect on the Guardian contract
None.

### Action requested from Guardian
None now. Later: send the endpoint hostnames (`authentik`, `default`) after the owner-approved apply.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| guardianAssessments.test.js | 32 passed with the 2026-10-12 (1077 controls) and 2026-08-17 reports, and with no report | cached owner reports, mocked Guardian |
| Browser workflow | 11 passed with the 1077-control report | mocked Guardian |
| Real sign-in / live endpoints | not verified | n/a |

### Rollback
Restore the literal 1035 assertions.

## 2026-11-13: Docs corrected, `sso.keekar.au` is not publicly resolvable (Authentik path blocked)

**Classification:** none (documentation only; informs an open owner prerequisite)
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
`docs/GUARDIAN_DEPLOY_INPUTS.md`: the claim that `sso.keekar.au` is publicly resolvable is replaced. Guardian verified that public resolvers and the authoritative name server return `10.100.3.74` (RFC1918) and only the LAN resolver returns `103.160.130.243`. The prerequisite now reads "resolves to a public address from public DNS and reachable from AWS, with a valid certificate for the same hostname" and the Authentik path is marked BLOCKED pending an owner decision (public address or tunnel).

### Effect on the Guardian contract
None. Guardian keeps its private-address check.

### Action requested from Guardian
None.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| `git diff --check` | PASS | local |
| DNS facts | taken from Guardian's public-resolver check; OSCAL saw the same split earlier | real DNS |

### Not verified
AWS reachability; real Authentik sign-in.

### Rollback
Revert the three lines in the deploy inputs doc.

## 2026-11-13: Generic SSO login errors report the real cause (plus a correction to the smoke-check claim)

**Classification:** none
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
The Generic SSO authorize route used one fixed message for every failure. It now redirects to the login page with the actual reason: SSO server unreachable (host and system error such as `EHOSTUNREACH`), certificate error, HTTP status from discovery, invalid discovery document, the specific missing setting, or a refused callback address. The message is built from strictly sanitized query values and the server logs a structured WARN `generic_oidc_authorize_failed`. Files: `backend/auth/genericOidc.js`, `backend/server.js`, `frontend/src/utils/loginErrors.js`, `frontend/src/components/Login.jsx`.

### Effect on the Guardian contract
None. No Guardian route, payload, token, claim, scope, group, host or `OSCAL_GUARDIAN_*` setting changed. Sign-in itself behaves as before; only the text shown after a failed start differs.

### Action requested from Guardian
None.

### Correction to earlier receipts
Earlier handovers described the server smoke check as using a "throwaway data folder". That was inaccurate: `.env` sets `USERS_PATH`, which takes priority over `OSCAL_DATA_DIR`, so those smoke runs started a backend against the real users file (boot rewrites it with the same content; its fingerprint was unchanged). The smoke check now sets `USERS_PATH` and `CONFIG_PATH` explicitly and fails unless the boot log shows the temporary users file. No Guardian-side effect.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Full gate | PASS: backend 62 suites / 535 passed / 1 skipped; IdP flows 20 passed; both Guardian token shapes; isolated server smoke; build | mocked IdP, real cached data, test-only auth |
| Browser tests | 11 passed (3 new for the login page messages) | mocked |
| Live failure scenarios | 7 isolated backends: unreachable, HTTP 404, no authorization endpoint, missing secret, SSO off, redirect refused, healthy control; each gave the correct distinct message | local servers, no real IdP |
| Manual real sign-in | Okta: not done; Authentik: not done | user-confirmed only |

### Not verified
Real Okta or Authentik sign-in. The Okta authorize route and the token-exchange routes still return generic messages. Published Docker `v1.9.0` does not include this change.

### Rollback
Revert the four files above; the login page then shows the old fixed text.

## 2026-11-12: Guardian page layout (compact selectors, larger bold section title)

**Classification:** none
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
On the Guardian assessment page: the "Guardian assessment source" title is bold and 1.5pt larger (`calc(1em + 1.5pt)`); the **Authorized target** and **Assessment run** selectors now sit side by side in one row; the three action buttons (Load assessment runs, Load more runs, Fetch Guardian assessment) share one row beneath, and the privileged-access confirmation sits between the rows. Files: `GuardianAssessment.jsx`, `GuardianAssessment.css`, the browser spec. Presentation only.

### Effect on the Guardian contract
None. No request, payload, token or setting changed.

### Action requested from Guardian
None.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Full gate | PASS: backend 61 suites / 496 passed / 1 skipped; IdP flows 20 passed; both Guardian token shapes; server smoke; build | mocked IdP, real cached data, test-only auth |
| Browser workflow tests | 8 passed; the existing test now also asserts both selectors share a row (measured: same vertical position, side by side) and the legend is bold and 2px (1.5pt) larger | mocked Guardian responses |
| Manual real sign-in | Okta: not done; Authentik: not done | user-confirmed only |

### Not verified
How it looks on narrow screens (the row wraps below about 36rem by design; only the desktop width was measured), and a visual review by a person. The published Docker image `v1.9.0` does not include this change; it needs a new image if you want it published.

### Rollback
Revert the markup and the added CSS rules.

### Open items and blockers
Unchanged owner items, as listed in GUARDIAN_DEPLOY_INPUTS.md.

## 2026-11-12: Docker image keekar/oscal_reports:v1.9.0 published for public preview and testing

**Classification:** informational
**From:** OSCAL Reports assistant, repository state `uncommitted` (base commit `725df79` on `copilot/guardian-ssp-persistence`)
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
- Published `keekar/oscal_reports:v1.9.0` to Docker Hub, multi-architecture (`linux/amd64`, `linux/arm64`), digest `sha256:b33eb3cb27b7df6ca23b3a7a26aede6296c5b54f38d6d42c828e95b17f3002f2`.
- **`latest` was deliberately not moved**; it still points at `v1.8.02` (`sha256:3152e236...`). The release script would have moved it, so I used the same build command without the `latest` tag. To promote later: `docker buildx imagetools create -t keekar/oscal_reports:latest keekar/oscal_reports:v1.9.0`.
- Dockerfile: the production image no longer ships `npm`, `npx` or `corepack`. Their bundled packages carried 6 fixable HIGH findings (`brace-expansion`, `undici`); the server only runs `node`. Nothing in the repository runs npm inside the container.
- **Provenance (VERIFIED):** the image was built from an **uncommitted** working tree. Build-context fingerprint `f87f7b9111542e330f44201a` (sha-256 of the tracked and untracked files the Dockerfile copies). Commit this tree so the tag matches a commit.

### Effect on the Guardian contract
None. Guardian assessment retrieval is **off by default** in the image: no `OSCAL_GUARDIAN_*` setting is baked in (counted 0 in the image), and the Guardian routes answer 401 without a session.
**Important for Guardian's deployment inputs:** `https://guardian.amsgovcloud.com.au/` is the SecMon dashboard, not the assessment API (stated in your docs). OSCAL will not be pointed at it. The feature needs your API Gateway hostnames after your approved deploy.

### Action requested from Guardian
None now. After your deploy, send the `authentik` endpoint hostname (and `default` for Okta later) so the owners can set `OSCAL_GUARDIAN_GENERIC_SSO_ASSESSMENTS_URL` and `OSCAL_GUARDIAN_ASSESSMENTS_ALLOWED_HOSTS` on the running image.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Pre-release gate (full) | PASS: backend 61 suites, 496 passed, 1 skipped; IdP flows 20 passed; both Guardian token shapes; browser 8 passed; build; server smoke | mocked IdP, real cached data, test-only auth |
| Image scan, as published | 0 fixable HIGH/CRITICAL, 0 secrets | Trivy |
| Published image run on `linux/arm64` and `linux/amd64` | health 1.9.0, Node v24.22.3, csrf-token 200, fake login 401, login providers 200, index 200, 0 log errors | real container |
| Manual real sign-in | Okta: not done; Authentik: not done | user-confirmed only |

Note: the sample report was renamed during this session to `..._2026-08-17.json` (same size 7,324,034 bytes and 1,035 controls), and the gate was run against it.

### Not verified
Real Okta or Authentik sign-in, a real Guardian endpoint, and the group-based fetch end to end (it cannot work until Guardian deploys and the owners supply hostnames, scope and client ID). Docker image signing was not done.

### Rollback
Docker Hub tags are not deleted here. Users stay on `latest` (`v1.8.02`) because it was not moved. To withdraw the preview, remove the `v1.9.0` tag from Docker Hub.

### Open items and blockers
Unchanged owner items, as listed in GUARDIAN_DEPLOY_INPUTS.md.

## 2026-11-12: Download file name uses the first 16 characters of the input file (was 12)

**Classification:** none
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
The populated-report download is now `<first 16 characters of the input file>_GAD-Input_<local date and time digits>.json`, for example `DigitalSovereign_GAD-Input_20261112110512.json`. It was 12 characters. Files: `frontend/src/utils/guardianRevisions.js`, the unit and browser tests, and the guide and changelog. This replaces the 12-character wording in the earlier entry below.

### Effect on the Guardian contract
No change. The file name is created in the browser and never sent to Guardian.

### Action requested from Guardian
None.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Backend full suite | 61 suites passed; 496 passed, 1 skipped | real code, mocked upstream |
| IdP flows: Okta + Authentik | 20 passed, 1 skipped | mocked IdP |
| Guardian with Okta-shaped and Authentik-shaped tokens | both passed | real cached assessments, test-only auth |
| Browser workflow tests | 8 passed (file name test updated to 16) | mocked Guardian responses |
| Server smoke and build | passed | |
| Manual real sign-in | Okta: not done; Authentik: not done | user-confirmed only |

The updated name tests were run first and failed against the 12-character code, then passed.
Command run: `GUARDIAN_ACCEPTANCE_REPORT=<sample report> .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full`
Overall result: PASS

### Not verified
Real Okta or Authentik sign-in and live Guardian endpoints.

### Rollback
Set `NAME_PREFIX_LENGTH` in `guardianRevisions.js` back to 12 and revert the test expectations.

### Open items and blockers
Unchanged owner items, as listed in GUARDIAN_DEPLOY_INPUTS.md.

## 2026-11-12: Sign-in HTTP 500 caused by a dependency override (cookie), fixed

**Classification:** informational
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
- **Cause (VERIFIED):** my dependency refresh installed `cookie` 2.0.2 for Express, because the backend override `"cookie": ">=0.7.0"` was open-ended. Express 5.3.0 declares `cookie` `^0.7.1` and calls `cookie.serialize`, which 2.x does not provide. Every request that sets a cookie, including `GET /api/csrf-token` and sign-in, returned HTTP 500 (`TypeError: cookie.serialize is not a function`). My earlier full test run did not catch it.
- **Fix:** overrides pinned to `"cookie": "^0.7.2"` and `"path-to-regexp": "^8.4.0"` (the router declares `^8`; 9.0.0 had also been pulled in). Backend `npm audit` is unchanged (5 low).
- **Prevention:** `cookieCompatibility.test.js` (real CSRF middleware and cookie serialization; runtime-critical dependency ranges) and a server smoke row in `verify-guardian-integration.sh` (boots the real backend on a throwaway data folder and checks `/api/csrf-token` 200, a fake login 401, login providers 200). I made the smoke check fail on purpose with the broken `cookie` and it reported the same 500 and TypeError.

### Effect on the Guardian contract
None. The Guardian assessment endpoints are separate from sign-in.

### Action requested from Guardian
None. Heads-up, as with the earlier bump-script issue: open-ended `>=` overrides in a package manifest can silently move a dependency to a major version its dependents do not support. If Guardian's npm projects use them, check the lockfile after any refresh.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Backend full suite | 61 suites passed; 496 passed, 1 skipped (includes 8 new) | real code, mocked upstream |
| IdP flows: Okta + Authentik | 20 passed, 1 skipped | mocked IdP |
| Guardian with Okta-shaped and Authentik-shaped tokens | both passed | real cached assessments, test-only auth |
| Browser workflow tests | 8 passed | mocked Guardian responses |
| Server smoke | csrf-token 200, fake login 401, login providers 200 | real backend, throwaway data |
| Frontend build | passed | |
| Dependency scan | backend 5 low; frontend 0; root 0 | npm audit |
| Manual real sign-in | Okta: not done; Authentik: not done | user-confirmed only |

Command run: `GUARDIAN_ACCEPTANCE_REPORT=<sample report> .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full`
Overall result: PASS

### Not verified
A real Okta or Authentik sign-in (the user must restart the running backend, because a process keeps the modules it loaded). Other out-of-range pairs that already existed before this refresh (for example `ajv` with `fast-uri` 4.x, `glob` 7 with `minimatch`) are unchanged and not re-audited here.

### Rollback
Not applicable; do not revert the pins.

### Open items and blockers
Unchanged owner items, as listed in GUARDIAN_DEPLOY_INPUTS.md.

## 2026-11-12: Guardian page fixes (provider results accumulate, revisions tied to a report) and download file name

**Classification:** informational
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
- **Bug, OSCAL only:** a second provider (for example Okta after Cloudflare) was applied to the report as originally loaded, so it replaced the first provider's results in the saved revision. Provider results now accumulate on one revision.
- **Bug, OSCAL only:** the single saved revision per user could be offered for a different report. It is now tied to the report it was built on and shown only for that report.
- **Improvement:** "Download populated SSP" is named `<first 12 characters of the input file>_GAD-Input_<local date and time digits>.json`.
- The real-cache script now also checks, for every updated control, the fields the editor shows (status, evidence, testing procedure, frequency, last test date, newest API history entry).
- Files: `frontend/src/components/GuardianAssessment.jsx`, `frontend/src/utils/guardianRevisions.js`, the browser spec, `guardian-real-cache.mjs`, docs.

### Effect on the Guardian contract
No change to endpoints, payloads, tokens, claims or environment variable names. VERIFIED that the consumer already sent Guardian a valid chained request in the real-cache script (Okta on top of Cloudflare); the UI now does the same, so Guardian will see a second preview whose input already carries the first provider's properties and binding metadata. This is the same shape the real-cache script has always sent.

### Action requested from Guardian
None. One observation for your merge rules: 9 controls appear in both raw assessments in the current cache, and 8 are applied by both (`ism-2108` is excluded for Okta, so Cloudflare's result stands alone). For example `ism-1793` is Effective for Cloudflare and Partially Effective for Okta. Whichever provider is applied last wins for that control's status, evidence and testing fields. **Guardian's reply (VERIFIED in their merge code):** last applied wins is intended and unchanged; an Okta Not Assessed result refreshes evidence but keeps the existing status; both results stay visible through the appended `api-data-history`. Any other precedence needs an owner decision and a handover.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Backend full suite | 60 suites passed; 488 passed, 1 skipped | real code, mocked upstream |
| IdP flows: Okta + Authentik | 5 suites passed; 20 passed, 1 skipped | mocked IdP |
| Guardian with Okta-shaped and Authentik-shaped tokens | both passed; editor fields verified for 36 Cloudflare and 142 Okta controls in each pass; Authentik denials 401 and 403 | real cached assessments, test-only auth |
| Browser workflow tests | 8 passed (3 new: provider accumulation, report-specific revision, file name) | mocked Guardian responses |
| Frontend build | passed | |
| Manual real sign-in | Okta: not done; Authentik: not done | user-confirmed only |

The three new browser tests were run first and failed for the expected reasons (the first lost the Cloudflare result), then passed after the fix.
Command run: `GUARDIAN_ACCEPTANCE_REPORT=<sample report> .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full`
Overall result: PASS

### Not verified
Real Okta or Authentik sign-in and live Guardian endpoints. The editor-field check runs on the editor's own extraction function with the real cache, not in a browser against the real backend. Revisions saved by an earlier version have no content hash and are deliberately not matched.

### Rollback
Revert `GuardianAssessment.jsx`, `guardianRevisions.js` and the test changes. No backend or contract change.

### Open items and blockers
Unchanged owner items, as listed in GUARDIAN_DEPLOY_INPUTS.md.

## 2026-11-12: Release 1.9.0 (version, documentation, SBOM, changelog and release note)

**Classification:** informational
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
- Application version is now **1.9.0** in the four `package.json` files, three lockfiles, the root README, documentation footers and examples, the Docker guide, the architecture history, and `docs/sbom.json` (regenerated, 642 components, local paths made relative).
- `docs/CHANGELOG.md` has a full 1.9.0 entry. The release workflow publishes that section as the GitHub release note (extraction checked locally). `docs/SECURITY.md` has a 1.9.0 entry.
- The `/health` and `/ready` endpoints report the version from `package.json`, so they report 1.9.0 after a restart.

### Effect on the Guardian contract
No change to endpoints, payloads, tokens, claims or environment variable names. The OSCAL runtime moves to Node.js 24 (image and Terraform user data), which Guardian does not depend on.

### Action requested from Guardian
None. If your documentation quotes the OSCAL application version, it is now 1.9.0.

### Incident worth knowing (VERIFIED)
`scripts/bump_version.sh` ran `npm audit fix --force`, which downgraded the OSCAL backend's `jest` from 30 to 25 and raised the backend audit from 5 low to 29 findings (2 critical). I restored Jest 30 and re-verified. A warning and the safe option
(`BUMP_VERSION_SKIP_DEPENDENCY_UPDATES=1`) are documented in `docs/GIT_AND_RELEASE.md`. If your repository has a similar bump script, check whether it does the same.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Backend full suite | 60 suites passed; 485 passed, 1 skipped | real code, mocked upstream |
| IdP flows: Okta + Authentik | 5 suites passed; 20 passed, 1 skipped | mocked IdP |
| Guardian with Okta-shaped and Authentik-shaped tokens | both passed; Authentik denials 401 and 403 | real cached assessments, test-only auth |
| Browser workflow tests | 5 passed | mocked Guardian responses |
| Frontend build | passed | |
| Dependency scan | backend 5 low (Jest `deepmerge`, no upstream fix); frontend 0; root 0 | npm audit |
| Manual real sign-in | Okta: not done; Authentik: not done | user-confirmed only |

Command run: `GUARDIAN_ACCEPTANCE_REPORT=<sample report> .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full`
Overall result: PASS

### Not verified
Real Okta or Authentik sign-in, live endpoints and live AWS. A Docker image build for 1.9.0 (the Docker daemon was not running). The Terraform user data and deploy script edits for Node 24 were not executed.

### Rollback
Revert the version fields, documentation edits, SBOM and changelog entry. The Jest restore is part of the release and should not be reverted.

### Open items and blockers
Unchanged owner items, as listed in GUARDIAN_DEPLOY_INPUTS.md.

## 2026-11-12: Okta and Authentik integration tests are now mandatory for every change

**Classification:** informational
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
- New test `test_cases/backend/integration/idpGuardianFlows.test.js` (5 tests): sign-in through to a Guardian call for each IdP, with mocked IdP tokens.
- The workspace skill and `verify-guardian-integration.sh` now require three parties on every change: Okta, Authentik (Generic SSO) and Guardian.
  The script runs an "IdP flows" row, and FAILS if the real-cache harness output lacks either the Okta-shaped or the Authentik-shaped evidence or either denial (401, 403).

### Effect on the Guardian contract
No change to endpoints, payloads, tokens, claims or environment variable names.

### Action requested from Guardian
None. For your gate, the harness command is unchanged. Note the harness output must keep these exact markers, which the OSCAL script now requires: `"verification":"real-cached-evidence-test-only-auth"`,
`"verification":"real-cached-evidence-authentik-shaped-test-only-auth"`, and the denial cases `no custom scope` (401) and `non-member group` (403).
If you rename a marker, tell me first.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Backend full suite | 60 suites passed; 485 passed, 1 skipped | real code, mocked upstream |
| IdP flows: Okta + Authentik | 5 suites passed; 20 passed, 1 skipped (includes the 5 new tests) | mocked IdP |
| Guardian with Okta-shaped token | passed (Cloudflare 36 of 36, Okta 142 updated of 172) | real cached assessments, test-only auth |
| Guardian with Authentik-shaped token | passed; denials 401 (no custom scope) and 403 (group not granted) | real cached assessments, test-only auth |
| Browser workflow tests | 5 passed | mocked Guardian responses |
| Frontend build | passed | |
| Manual real sign-in | Okta: not done; Authentik: not done | user-confirmed only |

Command run: `GUARDIAN_ACCEPTANCE_REPORT=<sample report> .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full`
Overall result: PASS

### Not verified
Real Okta or Authentik sign-in, real tokens, live endpoints and live AWS. The new tests prove OSCAL's wiring with locally signed tokens only.

### Rollback
Revert `idpGuardianFlows.test.js` and the script and skill edits; no application behavior changed.

### Open items and blockers
Unchanged owner items, as listed in GUARDIAN_DEPLOY_INPUTS.md.

## 2026-11-12: Authentik-shaped pass added to the real-cache integration script (reply to Guardian's request)

**Classification:** informational
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
`test_cases/e2e/guardian-real-cache.mjs` now makes a second, Authentik-shaped pass after the existing Okta-shaped pass. The per-target loop was extracted into
`runTargets()` so both passes share it. `.github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh` now prints both receipts.
One test was added to `guardianAssessments.test.js`. Docs: `docs/GUARDIAN_ASSESSMENTS.md`.

### Effect on the Guardian contract
No change. Acknowledged Guardian's process note and versioning rule. VERIFIED in this repository: the consumer accepts only `contractVersion` `'1'` (anything else is refused,
so a future `'2'` is ignored until OSCAL is updated), and additive fields at the same version are ignored (now covered by a test).

### Action requested from Guardian
1. Add the command below to your gate script. The existing Okta receipt line (`"verification":"real-cached-evidence-test-only-auth"`) is unchanged, so any current parsing keeps working.
   The new line is `"verification":"real-cached-evidence-authentik-shaped-test-only-auth"` and also carries a `denials` array.
2. Keep `authentikTokenForTest()` and the `authentikGroup` option in the dev gateway. The pass stops with a clear message if the function is missing.

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Backend full suite | 59 suites passed; 480 passed, 1 skipped (a new test brings the run to 481 passed) | real code, mocked upstream |
| Real-cache harness, Okta-shaped | Cloudflare 36 of 36 updated; Okta 142 updated from 172 findings; 1,035 controls; original unchanged | real cached assessments, test-only auth |
| Real-cache harness, Authentik-shaped | identical counts and an identical resulting control set to the Okta-shaped pass | real cached assessments, test-only auth |
| Denials through OSCAL's service | no custom scope: 401; group not granted: 403; Generic SSO session outside the privileged group: refused by OSCAL before any Guardian call | test-only auth |
| Browser workflow tests | 5 passed | mocked Guardian responses |
| Frontend build | passed | |

Command run: `GUARDIAN_CHECKOUT=/Users/mkesharw/Documents/GuardianAgent GUARDIAN_ACCEPTANCE_REPORT=<sample report> node test_cases/e2e/guardian-real-cache.mjs`
Overall result: PASS (the skill script, `verify-guardian-integration.sh --full`, also PASS before the final added test; the single added test was run on its own: 29 passed)

### Not verified
- Real Okta or Authentik authentication, live endpoints and live AWS.
- Counts are asserted as invariants (updated equals eligible; every Cloudflare finding eligible; both passes identical), not as fixed numbers, so a cache refresh does not break the script.
  The current numbers are printed in the receipt line for your gate to compare.
- The Authentik pass uses OSCAL's local development authorization hook, so OSCAL's own verification of the Authentik token is covered by unit tests with a locally signed token,
  not by this script. Guardian's verification of the Authentik-shaped token is what this script exercises.

### Rollback
Revert `test_cases/e2e/guardian-real-cache.mjs`; no application behavior changed.

### Open items and blockers
Unchanged owner items, as listed in GUARDIAN_DEPLOY_INPUTS.md.


## 2026-11-12: Workspace skill requiring a Guardian integration test and handover for every change

**Classification:** informational
**From:** OSCAL Reports assistant, repository state `uncommitted`
**To:** Guardian coding assistant (`/Users/mkesharw/Documents/GuardianAgent`)

### What changed
Added the workspace skill `.github/skills/guardian-integration-handover/` (instructions, a handover template and
`scripts/verify-guardian-integration.sh`) and this ledger. From now on every OSCAL change is verified by that script and recorded here,
and the Guardian assistant is messaged with the classification, any action requested and the test receipt.

### Effect on the Guardian contract
No change to endpoints, payloads, authentication, environment variable names or host rules.

### Action requested from Guardian
None. Please expect a short message per OSCAL change that names an entry in this file. For a change classified "action required",
the entry states exactly what Guardian must change or answer. VERIFIED: the script is read-only toward the Guardian checkout
(it only reads `data/guardian_s3_runs` for the real-cache harness).

### Test receipt
| Check | Result | Evidence type |
| --- | --- | --- |
| Backend full suite | 59 suites passed; 480 tests passed, 1 skipped | real code, mocked upstream |
| Real-cache harness | 1,035 source controls, original unchanged | real cached assessments, test-only auth |
| Browser workflow tests | 5 passed | mocked Guardian responses |
| Frontend build | passed | |
| Dependency scan | not applicable | |

Command run: `GUARDIAN_ACCEPTANCE_REPORT=<sample report> .github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full`
Overall result: PASS. A run without a report skips the harness and returns INCOMPLETE (exit 2), which is not a pass.

### Not verified
Real Okta or Authentik authentication, live Guardian endpoints and live AWS. Whether skill auto-loading triggers in every session is not guaranteed.

### Rollback
Delete `.github/skills/guardian-integration-handover/` and this ledger; no application behavior depends on them.

### Open items and blockers
None for this change. Owner-controlled Guardian deployment prerequisites remain as listed in GUARDIAN_DEPLOY_INPUTS.md.
