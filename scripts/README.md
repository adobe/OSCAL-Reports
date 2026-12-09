<!--
Concept: Mukesh Kesharwani
Contact: mukesh.kesharwani@adobe.com
-->

# OSCAL Reports Scripts

Operational scripts for the OSCAL Report Generator. Production runs on **AWS
(Terraform-managed EC2, Green/Blue behind an ALB)**; secrets live in **AWS
Secrets Manager** and config/users are backed to **S3**.

Run everything from the **repository root**. Terraform-dependent scripts read
AWS credentials from Pass via `terraform/run-with-aws-pass.sh` and derive
instance IPs from the selected Terraform workspace. `deploy-to-ec2.sh` uses
SSM Run Command and temporary S3 staging for automated deployment; no SSH key
is needed for that path. Despite its historical name, `ssh-ec2.sh` also uses
keyless SSM Session Manager for interactive access, not SSH.

## Layout

- [`scripts/`](.) — top-level deploy and operations scripts.
- [`scripts/lib/`](lib/) — shared helpers sourced by other scripts (EC2/Pass/Terraform, config↔S3 sync, Bedrock drop-ins, systemd env). Not run directly.
- [`scripts/ci/`](ci/) — CI helpers (post-deploy smoke test, workflow/CodeQL validation).
- [`scripts/debug/`](debug/) — diagnostics and on-instance operator tools (see below).

### JavaScript modules versus tests

The `.mjs` extension means an ES module, not a test case. The seven modules in
this directory tree are tools or shared helpers; automated tests live under
`test_cases/`.

| Module | Role |
| --- | --- |
| `check-node-runtime.mjs` | Node version gate used during deployment and automatic updates. |
| `guardian-local-e2e.mjs` | Local development launcher for Guardian and the OSCAL backend (`npm run dev:guardian-local`). |
| `local-guardian-oscal-demo.mjs` | Synthetic Guardian HTTP bridge for manual local demos and integration-test support. |
| `lib/localGuardianEnv.mjs`, `lib/config-secrets-plaintext-check.mjs` | Shared local-development environment and production backup-validation helpers. |
| `debug/probe-sso-secrets.mjs`, `debug/repair-ec2-config-from-backups.mjs` | SSO diagnostics and break-glass configuration recovery. |

## Deploy & operations (top-level)

| Script | Purpose |
| --- | --- |
| [`deploy-to-ec2.sh`](deploy-to-ec2.sh) | Full deploy to Green/Blue: `--update-s3` publishes the repo (including `config/constants/` and `config/catalogues/`); the deploy then syncs the snapshot, builds/restarts through SSM Run Command, and checks readiness. `--both` is passive-first and wakes a stopped passive ASG. |
| [`ssh-ec2.sh`](ssh-ec2.sh) | Interactive SSM shell to Green/Blue using current ASG membership. No SSH key or port 22; `list` shows online targets and `green svc` / `blue svc` opens a service-user shell. Not used by automated deployment. |
| [`ec2_automation.sh`](ec2_automation.sh) | On-instance cron: backup config/users to S3; optional installer sync + build + restart. |
| [`oscal-staggered-ami-refresh.sh`](oscal-staggered-ami-refresh.sh) | Staggered ASG AMI refresh with health gating between roles. |
| [`check-ami-drift.sh`](check-ami-drift.sh) | Report AMI drift between launch templates and the latest published image. |
| [`oscal-standby.sh`](oscal-standby.sh) | Toggle standby/traffic mode for an instance. |
| [`letsencrypt-acm-import.sh`](letsencrypt-acm-import.sh) | Let's Encrypt → ACM emergency TLS fallback (see [docs/BEST_PRACTICES.md](../docs/BEST_PRACTICES.md) Part 5: TLS/PKI). |
| [`restart-local-dev.sh`](restart-local-dev.sh) | Restart the local npm dev stack (frontend + backend). |

## Build & release

| Script | Purpose |
| --- | --- |
| [`build-and-push-dockerhub.sh`](build-and-push-dockerhub.sh) | Build the image locally and push to Docker Hub (version-tagged, plus `latest`). Requires `docker login`; `DOCKERHUB_USERNAME` defaults to `keekar`. |
| [`install_from_dockerhub.sh`](install_from_dockerhub.sh) | Pull-based deploy from Docker Hub with backup + auto-rollback (used for standalone/TrueNAS hosts, not the AWS ASG path). |
| [`truenas_apply_app_env.py`](truenas_apply_app_env.py) | Apply reviewed Generic SSO/Guardian environment and DNS settings to a TrueNAS app; dry-run by default, with a backup before applying. |
| [`bump_version.sh`](bump_version.sh) | Bump package manifests, lockfile root metadata, README version, and changelog. Set `BUMP_VERSION_SKIP_DEPENDENCY_UPDATES=1 BUMP_VERSION_SKIP_BEST_PRACTICES=1 BUMP_VERSION_SKIP_GIT_OPERATIONS=1` for a metadata-only bump without forced dependency upgrades or a commit. |
| [`push-and-merge-main.sh`](push-and-merge-main.sh) | Repo git-flow helper for pushing/merging. |
| [`setup-git-hooks.sh`](setup-git-hooks.sh) | Install the repo's `.githooks`. |
| [`switch-github-account.sh`](switch-github-account.sh) | Switch the active GitHub account for pushes. |

## User consolidation

| Script | Purpose |
| --- | --- |
| [`consolidate-users.sh`](consolidate-users.sh) | Merge users between Blue and Green with duplicate detection (no overwrites). |

See [CONFIG_AND_USER_MIGRATION.md](../docs/CONFIG_AND_USER_MIGRATION.md#user-consolidation).

## Debug & on-instance tools ([`scripts/debug/`](debug/))

Diagnostics and operator tools. The deploy script copies the on-instance
helpers from the S3 installer snapshot and invokes remote deploy operations via
SSM. Other diagnostics run locally through AWS APIs or use the separate connection
helper; check each script's usage before moving it.

| Script | Purpose |
| --- | --- |
| [`reactivate-admin.sh`](debug/reactivate-admin.sh) | Recovery: reactivate an admin user in `users.json` (repo or `/opt/oscal/data/users.json`). |
| [`sync-consolidation-script.sh`](debug/sync-consolidation-script.sh) | Maintenance: copy `consolidate-users.sh` to separate Blue/Green script directories. |
| `diagnose-splunk-uf-on-ec2.sh` | Diagnose the Splunk Universal Forwarder on EC2. |
| `probe-sso-secrets.mjs` | Resolve SSO client secrets under the production env (also invoked by the Terraform SSM document). |
| `alb-target-health.sh` | Print ALB Green/Blue target health via AWS CLI. |
| `terraform-find-sg-dependencies.sh` | List ENIs/SGs depending on a security group (when Terraform hits `DependencyViolation`). |
| `audit-config-secrets.sh` | Audit `config.json` secret-storage shape (`_sm`/`_pass`/`_cfgenc`/plaintext); prints no secret values. |
| `backup-config-to-s3.sh` | On-instance backup of config/users to S3 (cron companion). |
| `publish-config-default-to-s3.sh` | Publish the golden config/users snapshot to `s3://<bucket>/config/default/`. |
| `restore-config-from-s3-default.sh` | Restore `/opt/oscal/data` from the golden snapshot (fast rollback). |
| `sync-config-from-s3-newest.sh` | Pull the newest shared config from S3 (`config/active`, `config/green`, `config/blue`). |
| `repair-ec2-config-from-backups.mjs` | Break-glass: rebuild `config.json` from local backups and repoint `_sm`. |
| `update-pass-credential.sh` | Interactive Pass entry management (list/add/delete; credentials read from stdin, never written to disk). |

## Testing

Run the deployment script test suite from the repo root:

```bash
./test_cases/scripts/test-deployment-script.sh
```

Run the keyless SSM transport, passive-ASG wake, and maintenance-readiness tests:

```bash
node --test test_cases/scripts/ssh-ssm-connect.test.mjs
node --test test_cases/scripts/operator-script-layout.test.mjs
bash scripts/ci/test-deploy-ssm-transport.sh
bash scripts/ci/test-deploy-passive-wake.sh
bash scripts/ci/test-deploy-constants-sync.sh
bash scripts/ci/test-deploy-maintenance-readiness.sh
```

Shell scripts are lint-checked in CI via `.github/workflows/shell-validation.yml`.

## Interactive EC2 access (SSM, no SSH key)

Run `./scripts/ssh-ec2.sh green` or `./scripts/ssh-ec2.sh blue`. Use `list` to
check available targets without opening a session; `--help` requires no credentials.
The helper reads AWS API credentials from exported variables or `AWS_PASS_ENTRY`
(default `AWS/AMS_4403-STG`), never from the retired SSH-key vault entry.

Install the AWS CLI, Terraform and Session Manager plugin locally. The helper
reads ASG names directly from `terraform output` under `TERRAFORM_DIR` (default
`terraform/envs/aws4403`), then selects a current ASG member whose SSM agent
is Online. `AWS_REGION` / `AWS_DEFAULT_REGION` override the Terraform region.
ASG lifecycle Standby does not prevent an otherwise Online SSM session.
It does not invoke the Terraform wrapper, rewrite tfvars, change traffic routing or fall
back to SSH. AWS credentials need STS, ASG describe, SSM instance-information and
Session Manager permissions; the instance needs a working SSM agent, IAM role
and SSM endpoint connectivity. Existing IAM/session policies remain authoritative.

If the selected role has no Online instance, the helper reports current SSM status
and waits for launch/registration rather than immediately failing. If live desired
capacity is zero **and** Terraform identifies that role as passive in active-passive
mode, it asks before setting that ASG's desired capacity to one (EC2 charges apply).
Answer `y` to wake it, or decline to leave capacity unchanged. EOF also declines.
Waking requires `autoscaling:SetDesiredCapacity`; a denied wake stops the connection.
The active role is never automatically scaled, and `list` never wakes or waits.
Polling defaults to a 900-second delay budget with 15-second intervals; override
`OSCAL_STANDBY_MAX_WAIT_SECONDS` and `OSCAL_STANDBY_POLL_SECONDS` if needed. API-call
time is additional. Persistent failure reports a timeout with the observed status.

The default session uses the account's Session Manager shell/user preferences.
Append `svc` for the existing service-user environment (`svc_ams-oscal`, overridden
with `OSCAL_SVC_USER`); this uses `AWS-StartInteractiveCommand` and requires that
document to be allowed and the session user to have sudo permission. Run commands
inside the SSM shell.

## More documentation

- **AWS operations & runbooks:** [docs/DEPLOYMENT_AND_OPERATIONS.md](../docs/DEPLOYMENT_AND_OPERATIONS.md)
- **Config & user migration:** [docs/CONFIG_AND_USER_MIGRATION.md](../docs/CONFIG_AND_USER_MIGRATION.md)
- **Docker Hub deploys:** [docs/DOCKER_HUB_GUIDE.md](../docs/DOCKER_HUB_GUIDE.md)
- **Security:** [docs/SECURITY.md](../docs/SECURITY.md)

Support: open an issue at https://github.com/adobe/OSCAL-Reports/issues

---

**Author:** Mukesh Kesharwani
**Last Updated:** September 2026
