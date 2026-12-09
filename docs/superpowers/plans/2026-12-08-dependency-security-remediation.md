<!-- Concept: Mukesh Kesharwani; Contact: mukesh.kesharwani@adobe.com -->

# Dependency Security Remediation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Preserve all pre-existing worktree edits.

**Goal:** Remediate source-backed npm advisories and safe Terraform misconfigurations without downgrades, deployment, or false clean-security claims.

**Architecture:** Keep ExcelJS and the existing application APIs. Use scoped archive dependency overrides, a shared modern glob pin after removing legacy consumers, and a reproducible fail-closed upstream ZIP-containment patch where the published release lacks the advertised fix. Restrict Terraform changes to existing resources and preserve the deliberate public-ALB/instance networking design.

**Tech Stack:** Node.js >=24.9.0, npm lockfiles, ExcelJS, Node test runner, Terraform AWS provider 5.x, Checkov 3.3.30, Trivy 0.76.1.

**Spec:** The user's request to incorporate GitHub dependency suggestions and fix application/Terraform vulnerabilities; autonomous implementation requested when clarification was offered. The choices below are assistant decisions, not separately owner-approved architecture changes.

**2026-12-09 check-in follow-up:** This is the historical implementation plan.
The owner subsequently approved restoring dependencies and checking in version
2.1.6. Resolved-tree archive/operator tests now pass (15 tests), as does the full
Guardian gate (689 backend tests passed, one skipped; both IdPs and both
real-cache token shapes exercised). The incompatible archiver 7 override was
removed in favor of ExcelJS's supported archiver 5.3.2. The existing fail-closed
postinstall helper also applies a hash-checked native ZIP-iteration compatibility
fix to ExcelJS 4.4.0. Prior installation, runtime-test and whitespace blockers
below are historical, not the current check-in status. See the latest entries in
[SECURITY.md](../../SECURITY.md) and
[GUARDIAN_HANDOVERS.md](../../GUARDIAN_HANDOVERS.md) for residual lint, IaC,
manual-authentication and release/deployment limitations.

## Global Constraints

- Preserve the pending operator-script moves and all unrelated changes.
- No force-audit downgrades, automatic bot merge, commit, push, AWS/vault call, or Terraform init/plan/apply/provider execution.
- Preserve the saved Terraform plan and existing browser artifacts; never read or publish their contents.
- Security-workflow target execution requires network isolation, allowlisted empty environment, read-only source/toolchain, scratch-only writes, and explicit resource/wall-clock limits. Do not install dependencies during that workflow. Record checks that cannot satisfy these controls as blocked, not passed.
- No Guardian checkout changes. Both IdPs and the full Guardian gate remain mandatory release verification; earlier passing receipts do not validate this change.

## Evidence and approaches

- Live GitHub review: three open backend Dependabot alerts; PR #126's minimatch 11.0.11 update is already local. Code-scanning API returned 404, not a clean result.
- Fresh npm baseline: root/frontend zero; backend 16 affected package entries (3 high, 13 moderate), production-only 8 (3 high, 5 moderate). These counts include propagated advisories.
- Trusted fresh Terraform baseline: 29 Checkov findings, 24 Trivy IaC findings, one lockfile CVE; no execution errors. CIS AWS Foundations v5.0.0 Level 1 remains partial static evidence, not certification.
- Verified published unzipper 0.12.4 tarball still uses vulnerable prefix checks in both extraction APIs despite the advisory's patched-version label. Upstream commit `dd164d828787396d3b657ec08291dac885c11c87` supplies the containment fix.
- Recommended approach: bounded dependency changes plus the reviewed upstream fix and regression checks. A version-only bump is insufficient; replacing the Excel stack would be unnecessarily disruptive. Do not force callback-based glob 7 consumers directly onto glob 14.

## Review Focus

- Both ZIP extraction APIs must block sibling-prefix and backslash traversal while extracting ordinary nested files.
- Unexpected dependency contents must stop patch application, not silently produce a supposedly secured install.
- Buffered and streaming Excel import/export must remain compatible with the archive dependency changes.
- ALB egress must still reach both target groups and health checks without introducing a security-group reference cycle.
- Scanner counts, unknown deployment facts, missing execution controls and skipped integration checks must remain explicit.

## Task 1: Archive dependency remediation

**Files:** `backend/package.json`, `backend/package-lock.json`, `backend/scripts/patch-unzipper.cjs`, `test_cases/scripts/dependency-security.test.mjs`.

- [x] Add bounded extraction, patch-idempotence/fail-closed and Excel compatibility regressions; establish the vulnerable baseline in an isolated container using already-available dependencies. Baseline: 4 passed / 5 failed of 9. Four subsequent helper checks pass; total authored suite now 12, not fully run on resolved dependencies.
- [x] Use CommonJS-compatible archiver 7.0.1 and archiver-utils 5.0.2 with glob 14.0.6 after integrity/source/API verification; replace unzipper's legacy fstream/rimraf chain with 0.12.4. Final ruling: one global glob pin after removing legacy consumers; lockfile-only dedupe removed stale nested 14.0.5 resolutions. Locked archiver-utils calls `glob.sync`; locked glob retains that API and includes the advisory-related ignore/brace changes.
- [x] Apply exactly the two reviewed upstream containment changes through a version/content-checked postinstall helper, with no network or optional fallback. Helper is copied before Docker npm ci; server's static CCM import checks the installation. Docker excludes nested host dependencies, environment files, private runtime artifacts and Terraform plans/state.
- [x] Regenerate/dedupe lock metadata without executing lifecycle scripts. All six full/production audits return zero; manifest/lock roots match. Direct updates and archive dependency removal/API choices are source-backed; runtime compatibility remains unverified.
- [ ] **BLOCKED — resolved-tree runtime compatibility:** Policy prohibits dependency installation during this security run. Installed modules remain old; no fresh install, complete 12-test security run, full backend gate or production-image build is claimed.

## Task 2: Safe Terraform remediation

**Files:** `terraform/alb.tf`, `terraform/security_groups.tf`, `terraform/rds.tf`, and relevant existing test/configuration files only where needed.

- [x] Enable invalid-header rejection and explicit strict desync mitigation on the existing ALB.
- [x] Limit ALB egress to the configured app port and VPC destination CIDR; add missing rule descriptions. Explicit `egress = []` removes RDS-initiated outbound access. Official AWS documentation confirms stateful reply traffic is allowed independently of outbound rules; outbound-initiating DB features need separate review.
- [x] Preserve deliberate internet-facing topology, optional HTTP testing, EC2 package-update egress and existing KMS/storage architecture. Record residual findings rather than silently enabling paid services, replacing encrypted resources, or suppressing scanners. These are unresolved owner decisions, not accepted exceptions.
- [x] Changed-file fmt passes. Trusted rescan: Checkov 24, Trivy IaC 17, supported lockfile CVEs 0, no execution errors; whole-directory fmt still fails. Coverage limitations and representative residual IDs/resources are recorded in SECURITY.md. CIS: 1 FAIL_EVIDENCE / 40 NOT_ASSESSED, not compliance. No provider validation/plan/apply executed.

## Task 3: Verification and handover

**Files:** `docs/SECURITY.md`, `docs/GUARDIAN_HANDOVERS.md`, this plan.

- [x] Check package/lock consistency and fresh root/backend/frontend full/production audit results; dependency-free test manifest without a lock is not an audited-zero result.
- [ ] **BLOCKED — full Guardian gate:** Not run on this change. A separately approved isolated installation matching the locks is required before backend, both IdPs, real-cache Guardian token shapes/401/403 denials, browser, build and image checks. No real sign-in was performed. Earlier passing receipts are historical only.
- [x] Obtain independent bounded source review and assess its hypotheses against exact source. The review's callback-API concern is contradicted by integrity-verified archiver-utils `file.js:65` (`glob.sync`), not proof of runtime compatibility. Its skipped-hook concern is covered by the existing static server import/startup check and missing-patch regression; the suggested npm `--scripts` flag was not adopted. Speculative future defaults, state removal and unused frontend archive dependencies do not establish current defects. Resolved-tree execution remains blocked independently of these review dispositions.
- [x] Document before/after evidence, residual scanner IDs/resources, patch maintenance, honest Guardian handover, source-diagnostic status and the final whitespace-check outcome. Existing Markdown lint warnings outside the new sections are not a clean-lint result.
- [x] Leave all work uncommitted for review; no push, merge, deployment, live AWS change or Guardian-checkout write. Overall status remains **INCOMPLETE / RELEASE BLOCKED**, not task completion.

**Final verification receipt:** All four isolated helper tests passed again; manifest/lock roots match and changed Terraform fmt exits 0. `git diff --check` exits 2 because `.dockerignore:51` has new trailing blank lines. Three attempted text-edit corrections did not remove the whitespace and reached the retry limit; no further edit to that file was attempted. This defect is explicitly outstanding alongside the mandatory runtime gate. Nothing is staged. No task-completion signal is warranted.
