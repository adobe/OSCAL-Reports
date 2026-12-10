<!-- Concept: Mukesh Kesharwani; Contact: mukesh.kesharwani@adobe.com -->

# Security – Implementation, Verification and Vulnerability History

**Security implementation notes, verification limits, and vulnerability history. This document is not a compliance attestation.**

---

## Table of Contents

- [Current Remediation Status](#current-remediation-status)
- [OWASP Compliance Summary](#owasp-compliance-summary)
- [Security Features](#security-features)
- [Vulnerability History](#vulnerability-history)
- [References](#references)

---

## Current Remediation Status

### 2026-12-09: Check-in validation for 2.1.6

The owner approved restoring the lockfile installations and checking the pending
changes into `Development`. Backend postinstall now verifies both the exact
unzipper containment fix and a hash-checked ExcelJS 4.4.0 streaming-reader
compatibility patch. The reader uses native ZIP-entry iteration so an early
writable `finish` event cannot truncate shared-string processing. The incompatible
archiver 7 override was removed; ExcelJS retains its supported archiver 5.3.2,
with glob 14.0.6 throughout the backend lock. Both startup and Docker build
verification check the installed patches.

Fresh application verification:

- The full Guardian verification script with `--full` returned **PASS**:
  backend **689 passed, 1 skipped** across 71 suites; separate mocked
  Okta/Authentik suites **42 passed, 1 skipped**; both real-cache token shapes
  and required Authentik 401/403 denials passed; mocked browser workflow
  **23 passed**; frontend build, whitespace and isolated server smoke passed.
- Additional settings/scenario/Guardian browser tests: **35 passed**.
  Risk-field browser tests: **13 passed**. Archive/operator regressions:
  **15 passed**.
- The acceptance-report test no longer assumes every supplied report exceeds
  5 MiB. A separate generated large-narrative case explicitly exceeds that
  threshold while retaining all control-count, immutability and narrative checks.
- Root, backend and frontend npm audits returned **zero vulnerabilities**.
  Changed-file lint passed except for the adjusted Guardian test's five existing
  `structuredClone` lint-environment errors, reproduced on its HEAD source.
  Repository-wide lint remains red with **197 errors, 756 warnings** in the
  broader existing codebase; this is not a clean global lint result.

The latest network-isolated Terraform scan still reports **24 Checkov** and
**17 Trivy IaC findings**, zero supported-lockfile CVEs, and no execution errors.
Changed Terraform files pass formatting; whole-directory formatting remains
blocked by existing files. CIS AWS Foundations v5.0.0 Level 1 remains partial
static evidence: **1 FAIL_EVIDENCE, 40 NOT_ASSESSED**, not compliance.
The residual infrastructure findings below remain open, not accepted exceptions.

Real Okta/Authentik sign-in, a production Docker image build/scan/publication,
Terraform provider validation/plan/apply and live deployment were **not**
performed. The real-cache harness uses test-only authentication and does not
prove real IdP authentication. Existing browser artifacts were temporarily
preserved outside the checkout during the unchanged verification script and
restored afterwards. The approved source report was not overwritten.

Earlier entries below are historical receipts. Their old-installation and
whitespace blockers are superseded by this check-in verification, but the
affected cached 2.1.4 image has not been replaced by these source changes.

### 2026-12-09: Reported 2.1.4 image CVEs reproduced (artifact remains affected)

A read-only, network-disabled, resource-limited inventory of the locally cached `keekar/oscal_reports:v2.1.4` reproduced the user's affected versions. Cached repository digest: `keekar/oscal_reports@sha256:ff7c69f255229adf363df38b0ed83e13d0dd1695595cc92bdc82096de3795b12` (`linux/amd64`, application version 2.1.4). This is evidence about that cached immutable image, not a fresh remote-registry lookup or a deployed-container check.

| Reported CVE | Confirmed cached-image packages | Pending source remediation |
| --- | --- | --- |
| CVE-2026-59972 | `/app/node_modules/unzipper`: 0.10.14 | Lock 0.12.4 plus the exact upstream containment patch and fail-closed verification described below; the version bump alone is insufficient. |
| CVE-2026-137196 | Four copies of glob 14.0.5 under `@jest/reporters`, `jest-config`, `jest-runtime`, and `test-exclude` | Single locked glob 14.0.6; no stale nested glob entries in the current backend lock. |
| CVE-2026-144291 | Those four glob 14.0.5 copies plus `/app/node_modules/glob`: 7.2.3 | Remove legacy consumers and resolve glob 14.0.6 throughout the reviewed tree. |

The installed laptop backend also still contains unzipper 0.10.14 and root glob 7.2.3. Updating lock metadata does not update installed packages, rebuild an image, or replace a published tag. The security changes remain uncommitted; application manifests still declare 2.1.4. No replacement artifact was created or published, and no existing tag was overwritten.

**Additional build protection:** After `COPY backend/ ./`, the Dockerfile now runs `verifyInstalledUnzipper()` to reject a source copy that overwrites the patched installation. This complements the nested `node_modules` exclusions and startup verification. Static instruction ordering was checked; the complete Docker build was not run. This ZIP check is not an exhaustive image CVE scan and does not replace checking every glob copy in the rebuilt artifact.

**Follow-up diagnostics:** Whitespace checks for this follow-up's Dockerfile and two documentation files pass; the pre-existing global `.dockerignore` failure remains. The editor reports a duplicate-CMD Dockerfile warning even though source inspection finds one top-level startup `CMD` and a separate `HEALTHCHECK ... CMD`. A behavior-preserving health-check formatting attempt did not clear it and was reverted. No warning suppression was added; authoritative Docker build validation remains outstanding.

**Fresh verification:** All six npm audit scopes (root/backend/frontend, full and production) returned exit 0 with zero findings on December 9. Manifest/lock roots match; the backend lock contains only glob 14.0.6 and unzipper 0.12.4 for these package names. All four isolated exact-patch/fail-closed tests passed again, with `/data` explicitly read-only as well as a read-only container filesystem; published source text is fixture data, not installed executable dependencies. These checks do **not** make the cached 2.1.4 image safe.

**Still required before claiming remediation:** In a separately approved installation/build workflow, install the reviewed locks with lifecycle scripts enabled, pass the complete dependency-security and Okta/Authentik/Guardian gates, build production images, and inspect/scan each resulting architecture by immutable digest. Verify no affected glob/unzipper copy remains and that the actual ZIP source contains the containment fix. Then obtain publication approval for a new version such as 2.1.5; changing or rescanning the old 2.1.4 image cannot change its immutable contents. The user was unavailable when publication/installation choices were requested, so no elevated scope was inferred. The security-workflow dependency-installation restriction, unrun full gate and existing whitespace failure remain blockers. No app entrypoint, real sign-in, live deployment, cloud operation, dependency installation, commit, push or release publication was performed in this follow-up.

### 2026-12-08: Dependency and Terraform remediation (unreleased; release blocked)

Changes are uncommitted on the existing 2.1.4 worktree. No bot PR was merged, no deployment or application restart occurred, and no AWS or Terraform provider/init/plan/apply operation ran. Earlier integration receipts do **not** validate these changes.

**GitHub evidence:** Three open Dependabot alerts covered unzipper (`GHSA-2756-j7rr-9464`) and glob (`GHSA-c6wh-w8c3-cv3g`, `GHSA-qxr8-q827-836c`). PR #126's minimatch 11.0.11 is already present locally. Recent Actions failures also included install/audit failures, historical lock mismatches and unrelated ShellCheck failures; this work has not rerun or repaired every historical job. The code-scanning API returned 404, so code-scanning status is unknown. Existing `Main` workflow triggers were not renamed to the documented `Development` promotion flow.

| Check | Fresh baseline | After lockfile/source changes |
| --- | --- | --- |
| Root npm audit, full / production | 0 / 0 | 0 / 0 |
| Backend npm audit, full | 16 affected package entries (3 high, 13 moderate) | 0 |
| Backend npm audit, production | 8 affected package entries (3 high, 5 moderate) | 0 |
| Frontend npm audit, full / production | 0 / 0 | 0 / 0 |
| Checkov 3.3.30 | 29 findings | 24 findings |
| Trivy 0.76.1 IaC | 24 findings | 17 findings |
| Trivy supported lockfile CVEs | 1 | 0 |

Counts are timestamped evidence, not unique vulnerabilities or proof of a secure runtime. The dependency-free `test_cases/backend/package.json` has no lockfile and is not an audited-zero scope. All three application manifest/lock roots match. Lock metadata was regenerated with lifecycle scripts disabled; **installed dependencies were not updated**.

**Dependency changes:** Compatible direct updates include AWS SDK clients, Axios, JOSE, rate limiting, Playwright, concurrently, Vite/plugin-react, React types and lucide-react. ExcelJS stays at 4.4.0, with explicit CommonJS-compatible archiver 7.0.1 and unzipper 0.12.4 overrides. Glob is pinned to 14.0.6 after removing the legacy fstream/rimraf chains; the locked archiver-utils 5.0.2 uses `glob.sync`, whose API is still exported. Jest remains on major 30. These cross-range archive overrides require resolved-tree runtime testing; a clean audit is not that test.

**Important ZIP source discrepancy:** The integrity-verified published unzipper 0.12.4 archive still contains vulnerable prefix checks in both extraction APIs despite its advisory's fixed-version metadata. `backend/scripts/patch-unzipper.cjs` applies the two-file upstream containment fix from commit `dd164d828787396d3b657ec08291dac885c11c87`, including backslash normalization for the directory API. It pins the version and original/patched SHA-256 digests, preflights both files, rejects unsafe filesystem targets and unknown contents, and is idempotent. Backend postinstall applies it; the server's static CCM importer verifies it before startup. Docker copies the helper before production `npm ci`; context exclusions prevent host dependencies, nested environment files, runtime reports and Terraform plans/state from entering the build.

**Do not restart this checkout against its unchanged old dependency installation.** The new startup guard intentionally rejects an unsupported or unpatched unzipper. In separately approved validation, install from the reviewed locks with lifecycle scripts enabled. Never bypass the guard or remove the patch merely because the package version passes an advisory check. A future corrected unzipper release requires independent source verification, updated pins/patch maintenance, and both extraction regressions before removing the helper.

**Actual test evidence:** An isolated existing-dependency baseline ran 9 tests: 4 passed, 5 failed (the four traversal cases and the initially absent helper). Subsequently all 4 helper tests passed in a read-only, network-disabled, resource-limited container using integrity-verified published source as non-executable fixture data. They cover unsupported versions, missing-patch rejection, exact patched digests, idempotence, preflight/tamper rejection and symlink rejection. This does **not** prove containment or Excel compatibility against the newly resolved dependency tree. Full regressions are wired into the backend quality workflow after installation. Operator scripts are no longer blanket-executed with `--help` in shell CI; that unsafe assumption was replaced by `bash -n` syntax checks.

**Terraform changes:** Enable ALB invalid-header rejection and strict desync mitigation; restrict its outbound requests/health checks to the configured app port inside the VPC; remove RDS-initiated outbound access. Stateful responses to allowed database connections remain permitted by AWS security-group semantics. The VPC CIDR destination avoids an ALB/instance security-group reference cycle. Any database feature needing initiated outbound connectivity requires explicit follow-up before rollout. These three changed Terraform files pass `terraform fmt -check`; whole-directory formatting still fails on pre-existing files. No Terraform validation or deployment plan was run.

**Final static-check limitation:** Changed application/configuration files have no reported editor code diagnostics. Historical Markdown lint warnings remain in the handover ledger. The final `git diff --check` still fails on newly added trailing blank lines in `.dockerignore`; three unsuccessful text-edit correction attempts reached the retry limit. This whitespace defect remains for follow-up and is not reported as passing. Changed-file Terraform formatting and all four isolated patch checks passed again.

### Residual infrastructure findings and verification limits

The post-change scan completed without execution errors at `2026-12-08T08:52:55.642Z`, but its gate remains **FINDINGS**, not PASS. Private evidence is in `~/Library/Application Support/terraform-security-audit/projects/7cb56e7240cdfebad51a/run-EgH7gu/` (`report.md`, `findings.json`, `format.json`, `cis-controls.json`). Do not publish raw scanner output without reviewing it for private data.

| Remaining source locations | Representative scanner IDs | Required follow-up, not a dismissal |
| --- | --- | --- |
| `terraform/oscal_standby_automation.tf:50` (`aws_iam_role_policy.oscal_standby_lambda`) | CKV_AWS_290, CKV_AWS_355 | Prioritize action/resource-level IAM review; constrain restrictable writes without breaking standby automation. No IAM exception approved here. |
| `terraform/alb.tf:33,109`; `terraform/security_groups.tf:153,181`; `terraform/vpc.tf:9,28,33` | CKV_AWS_150, CKV_AWS_91, CKV_AWS_2, CKV_AWS_130; AWS-0053, AWS-0054, AWS-0104, AWS-0164, AWS-0178 | Review public topology, optional plain-HTTP forwarding, EC2 HTTP/HTTPS egress, access/flow logging and deletion protection. Some findings are HIGH/CRITICAL scanner ratings; intended topology is not risk acceptance. Enforce HTTPS for production and review named environment inputs before rollout. |
| `terraform/rds.tf:65,95` (`aws_db_instance.oscal`) | CKV_AWS_293, CKV_AWS_353, CKV_AWS_157, CKV_AWS_129, CKV_AWS_118; AWS-0133, AWS-0177 | Review deletion protection, Multi-AZ, database logs, monitoring and Performance Insights with cost/lifecycle requirements. |
| `terraform/oscal_asg_ebs.tf:28,43`; `terraform/oscal_pass_sync_secret.tf:11`; `terraform/s3.tf:11` | CKV_AWS_189, CKV_AWS_149; AWS-0027, AWS-0098, AWS-0089, AWS-0132 | Review customer-managed key migrations and S3 logging without replacing persistent volumes or changing key access blindly. |
| `terraform/oscal_standby_automation.tf:100,128` | CKV_AWS_50, CKV_AWS_117, CKV_AWS_116, CKV_AWS_173, CKV_AWS_272, CKV_AWS_115, CKV_AWS_338, CKV_AWS_158; AWS-0017, AWS-0066 | Review Lambda VPC/networking, DLQ, signing, concurrency, tracing, CMK and log retention. |
| `terraform/main.tf:61`; `terraform/outputs.tf:238` | CKV_AWS_394; AWS-0344 | Resolve AZ-identity and AMI-owner expressions against the intended environment; do not infer an AMI vulnerability from these checks. |

No paid service, KMS migration, topology replacement, IAM rewrite or scanner suppression was introduced to make counts look clean. Terraform environment symlinks are excluded by the scanner (canonical root sources were inspected); named tfvars and unresolved expressions require separate review. Provider/module advisory, deployed-image, AMI-package and live-account CVE coverage is not established by this scan. CIS AWS Foundations v5.0.0 Level 1 remains **PARTIAL_STATIC_EVIDENCE**: 1 `FAIL_EVIDENCE`, 40 `NOT_ASSESSED`, no inferred passes or certification.

**Release blocker:** Security-workflow rules prohibit dependency installation during this run. Available local modules do not match the reviewed locks; running the full gate on them would not validate the proposed runtime. In separately approved isolated CI, install the resolved trees and run all 12 dependency-security regressions (both extraction APIs, benign entries, buffered and streaming Excel, and patch checks), the full backend suite, both Okta/Authentik IdP suites, the real-cache Guardian harness with both token shapes and mandatory 401/403 denials, browser workflows, frontend build and production Docker smoke. Preserve existing browser artifacts. Use `.github/skills/guardian-integration-handover/scripts/verify-guardian-integration.sh --full` with the approved real acceptance report, without weakening its gates. Real IdP sign-in and live deployment remain unverified. Obtain a reviewed Terraform validation/plan in a separately trusted initialized environment before any infrastructure rollout.

---

## OWASP Compliance Summary

The feature notes below describe implementation intent and historical work, not a current exhaustive independent assessment.

| Standard | Status | Notes |
| --- | --- | --- |
| **OWASP Top 10 2025** | Not assessed comprehensively | Implementation notes below; unresolved findings above |
| **OWASP API Security Top 10** | Not assessed comprehensively | Documented controls are not proof of complete coverage |
| **OWASP GenAI Top 10** | Not assessed comprehensively | Requires a separately scoped assessment |

---

## Security Features

### Access Control (A01)
- **RBAC**: Testing Objective and Testing Method require Assessor role.
- **Enforcement**: Frontend disables fields; backend validates with `authenticate`, `authorize`, `requireRole`.
- **Auth**: Session-based + Bearer token; role checked on every request.

### Cryptography & Session (A02, A07)
- **HTTPS** in production; secure cookies: `httpOnly`, `sameSite: 'strict'`, `secure` in production.
- No sensitive data in cookies; session timeout configured.

#### Config secrets (_cfgenc and AWS SM)

- **EC2 (production):** Sensitive platform settings (Slack webhook URL, AI tokens, SSO client secrets) use **`OSCAL_SECRETS_MODE=aws-sm`** and a single AWS Secrets Manager JSON bundle; `config.json` holds `{ "_sm": "OSCAL/..." }` pointers only. Saves **fail** if SM is unavailable (no plaintext fallback). Startup auto-migrates any plaintext to SM. See **`backend/utils/secretsManager.js`** and **`backend/utils/configSecretMigration.js`**.
- **Local / Docker / offline:** Secrets are stored as **`{ "_cfgenc": "v1$..." }`** envelopes in `config.json` using PBKDF2-SHA256 + AES-256-GCM (`backend/utils/configFieldCrypto.js`). Set **`OSCAL_CONFIG_FIELD_SECRET`** or **`SESSION_SECRET`**. Docker entrypoint generates and persists keys under `/data/.field-secret` and `/data/.session-secret`. **Pass vault is not required.**
- **Optional operator tooling:** The laptop pass vault is optional; set **`OSCAL_PASS_DISABLED=1`** in Docker (default in compose).
- **Never commit** plaintext secrets; use `config.json.example` pointers or `_cfgenc` placeholders only.

#### Password storage (PBKDF2 and legacy SHA-256 migration)

- **Current storage format**: New and rotated passwords are stored as **PBKDF2-SHA256** with random salt and **100,000 iterations** (`pbkdf2$sha256$...` prefix). Implementation: `backend/auth/userManager.js` (`hashPassword` / `verifyPassword`).
- **Legacy format**: Older rows may still hold a **single-round SHA-256 hex** of the password (64 hex characters, no `pbkdf2$` prefix). Verifying those rows **requires** the same digest algorithm until each user successfully signs in once with the correct password.
- **Automatic upgrade**: On successful password authentication, if the stored value is legacy format, **`migratePasswordToPBKDF2`** rewrites the stored hash to PBKDF2. No user action beyond normal login.
- **Removal gate**: When **no** users remain on legacy format in all environments you operate (see Platform Admin **GET `/api/users/legacy-password-hash-stats`**), the legacy verification branch in `verifyPassword` may be deleted; until then, removing it would lock out any account still on legacy hashes.
- **Static analysis (CodeQL `js/insufficient-password-hash`)**: Tools flag any `createHash('sha256')` used with password material. Here that call exists **only** for backward-compatible verification of **already stored** legacy digests, not for new storage. **Governance**: document this transitional behavior; use GitHub “won’t fix” / dismissal with the same narrative if the alert persists until the legacy branch is removed after migration completes.

### Injection & Input (A03, A05)
- **Sanitization**: User input sanitized for OSCAL; no raw user input in queries or commands.
- **No SQL**: Data in JSON files and client storage; no command execution with user input.
- **Output encoding** for context (HTML, OSCAL).

### Design & Misconfiguration (A04, A05)
- Secure defaults; optional fields; separation of SAR vs SSP.
- No stack traces to users; generic error messages in production.
- **Settings API (VULN-36998):** `GET /api/settings` requires authentication and **Platform Admin** (`EDIT_SETTINGS`); returns full config with secret masking only. `GET /api/settings/runtime` requires authentication and returns an allowlisted subset (`databaseConfig.enabled`, `publishedSoaUrl`) for non-admin app features. Unauthenticated requests receive **401**; non-admin full-settings requests receive **403**. POST `/api/settings` responses omit server filesystem paths and redact secrets in returned `config`.

### Logging & Errors (A09, A10)
- **Security logging**: Auth success/failure, access denied, validation failures.
- **Structured logs** with OpenTelemetry-style attributes; no secrets in logs.
- **Error handling**: Specific exceptions; generic user-facing messages.

### API & DoS (API4)
- **Request limits**: Export payloads use configurable caps (default 10,000 controls, 512KB metadata); set `OSCAL_EXPORT_MAX_CONTROLS` and `OSCAL_EXPORT_MAX_METADATA_BYTES` for large catalogs. Same checks apply to CCM/Excel/PDF and async job routes.
- **Rate limiting**: 100 requests per 15 minutes per IP.
- **Timeout**: 240-second server timeout.

### CSRF
- **Token-based** CSRF for state-changing browser requests.
- **API endpoints** use Bearer token (CSRF not applicable); architecture documented for scanner suppression.

---

## Vulnerability History

### v1.6.7 – AWS SDK / fast-xml-parser DoS (February 2026)
- **Issue**: fast-xml-parser DoS (CVE-2026-25128); transitive via `@aws-sdk/xml-builder`.
- **Scope**: AWS Bedrock integration only (optional).
- **Fix**: `fast-xml-parser` 5.2.5 → 5.3.4; `@aws-sdk/xml-builder` updated. `npm audit`: 0 vulnerabilities.
- **Action**: If using AWS Bedrock, run integration tests after upgrade.

### CSRF Refinement (January 2026)
- **Issue**: CSRF middleware caused 403 on many API endpoints.
- **Fix**: API routes under `/api/` exempted; Bearer token used for API (CSRF not applicable). State-changing browser flows still use CSRF tokens.

### v1.9.0 – Dependency and runtime remediation; Guardian access controls (November 2026)
- **Issue:** `npm audit` reported 41 backend findings (11 high), including a legacy `nodemon` 1.x dependency chain, and 2 high in the frontend and 1 high plus 1 moderate at the root (`vite`, `follow-redirects`, `body-parser`, `qs`). The Docker image and direct-run EC2 bootstrap used Node.js 20, which is end-of-life.
- **Fix:** Dependencies updated to the latest releases; `nodemon` removed (development now uses `node --watch`); Node.js 24 in the Docker image, Terraform user data and deploy script. Result: backend 5 low (the `deepmerge` dependency of the Jest test runner, no upstream fix), frontend 0, root 0; Trivy lockfile scan 0; source secret scan 0.
- **Guardian access controls:** Guardian assessment retrieval is off by default. When enabled, IdP groups and tokens stay server-side; the Generic SSO access token is verified (issuer, signature, audience, expiry, custom scope, group) before use; requests go only to owner-approved exact hostnames over HTTPS with no redirects; privileged use needs an explicit confirmation and is audit-logged; any missing setting fails closed. See [GUARDIAN_ASSESSMENTS.md](GUARDIAN_ASSESSMENTS.md).
- **Not verified:** real Okta/Authentik authentication and live Guardian endpoints. The Terraform scan's 29 Checkov and 24 Trivy hardening findings are not remediated in this release.
- **Post-deploy:** rebuild the image, run `npm ci`, and sign in again; configure Guardian only after the owner prerequisites in [GUARDIAN_DEPLOY_INPUTS.md](GUARDIAN_DEPLOY_INPUTS.md) are met.

### v1.7.27 – Async job auth / IDOR / DoS (VULN-37000) (July 2026)
- **Issue:** Unauthenticated async job creation (`optionalAuth`); job status/download accessible by UUID without ownership check; requester IP in status JSON; job flooding DoS.
- **Fix:** `authenticate` on all job routes; `canAccessJob` owner-or-Platform-Admin checks; `sanitizeJobForClient`; per-user rate limit and concurrent job cap. See [CHANGELOG.md](CHANGELOG.md#1727---2026-07-20).
- **Post-deploy:** Pentest retest steps 1–4; Jira → Remediated – Pending Retest.

### v1.7.25 – Settings disclosure (VULN-36998) (July 2026)
- **Issue:** Unauthenticated `GET /api/settings` returned full platform configuration (DB, SSO, group mappings, Bedrock ARNs, legacy SMTP). CWE-200; CVSS 8.2 on production pentest.
- **Fix:** Platform Admin required for full settings; `GET /api/settings/runtime` for allowlisted runtime flags; POST save responses redacted; SMTP/email and self-registration removed. See [CHANGELOG.md](CHANGELOG.md#1725---2026-07-18).
- **Post-deploy:** Rotate exposed credentials; review OAuth redirect URIs in Okta Admin Console.

### v1.7.25 – SSRF and proxy endpoints (VULN-36986) (July 2026)
- **Issue**: Unauthenticated `/api/proxy-fetch` and `/api/fetch-catalogue` allowed SSRF (hex IP bypass, redirect to IMDS).
- **Fix**: Session auth required; `strictUserFetch` / `strictCatalogueFetch` profiles; no redirects on protected axios calls; encoded-IP rejection. See [CHANGELOG.md](CHANGELOG.md#1725---2026-07-18).

### v1.7.25 – Cross-account Bedrock exposure (VULN-37020) (July 2026)
- **Issue**: Stolen instance creds could assume cross-account Bedrock role; settings API leaked role ARN to non-admins.
- **Fix**: Settings redaction; Terraform requires `bedrock_external_id` when cross-account enabled; Account B runbook for logging and trust policy. See [CROSS_ACCOUNT_BEDROCK_PHASE1.md](CROSS_ACCOUNT_BEDROCK_PHASE1.md).

### v1.7.25 – AMS Non-Prod InfraSec (SSAAU-216 / SSAAU-212) (July 2026)
- **SSAAU-216:** Stale Image Factory EMR AMI → dynamic lookup + ASG refresh to IF **3.0.2**.
- **SSAAU-212:** Splunk UF installed but missing `deploymentclient.conf` → automated bootstrap in Terraform user-data/SSM. See [terraform/envs/aws4403/README.md](../terraform/envs/aws4403/README.md).
- **SSAAU-212, reopened (September 2026):** logs still weren't reaching Security Splunk SCC after the above fix. Live diagnosis on Green/Blue found the deployment-client config, journald input stanzas, and meta fields all already correct — the actual failure was repeated `errno 104` connection resets on Splunk UF's mutual-TLS output path to the indexer tier (`hf3.splunk.adobe.net`), caused by the VPC/subnets never having been tagged for Adobe's Emissary network allowlist. Fixed by tagging `aws_vpc.main` / `aws_subnet.public` with `emissary = "trusted"` (`terraform/vpc.tf`); also added a defensive `etc/system/local/deploymentclient.conf` override and `splunk btool` check (config-precedence hygiene, not the root cause), and fixed a bootstrap-script bug that would have overwritten Image Factory's already-correct `00-secops_meta_app` meta fields. See the **1.7.30** and **1.7.25** entries and **Appendix A** (reusable runbook) in [CHANGELOG.md](CHANGELOG.md), and `scripts/debug/diagnose-splunk-uf-on-ec2.sh`.

---

## References

- [OWASP Top 10 2025](https://owasp.org/Top10/)
- [OWASP API Security Top 10](https://owasp.org/API-Security/)
- [OWASP GenAI Top 10](https://owasp.org/www-project-top-10-for-large-language-model-applications/)
- [AI integration – architecture and security](AI_INTEGRATION.md#ai-integration-architecture-security-design)

---

**Application baseline:** 2.1.4 · **Last updated:** December 9, 2026 · **Current remediation:** unreleased, validation blocked; cached 2.1.4 image affected
