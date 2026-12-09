#!/usr/bin/env bash
# Concept: Mukesh Kesharwani
# Contact: mukesh.kesharwani@adobe.com

set -euo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
python3 - "$REPO_ROOT" <<'PY'
from pathlib import Path
from fnmatch import fnmatch
import re
import shlex
import subprocess
import sys
import tempfile

root = Path(sys.argv[1])
deploy_script = (root / "scripts/deploy-to-ec2.sh").read_text()
required_filter = "'config/constants/**'"
if deploy_script.count(required_filter) != 2:
    raise SystemExit("expected config/constants include in both S3 sync filters")

required_files = [
    "classification-levels.json",
    "control-status.json",
    "roles.json",
    "service-models.json",
    "system-status.json",
]
missing = [name for name in required_files if not (root / "config/constants" / name).is_file()]
if missing:
    raise SystemExit("missing tracked frontend config constants: " + ", ".join(missing))

local_excludes = shlex.split(re.search(
    r"DEPLOY_S3_SYNC_EXCLUDES=\((.*?)\n\)", deploy_script, re.S
).group(1))
local_includes = shlex.split(re.search(
    r"DEPLOY_S3_SYNC_INCLUDES=\((.*?)\n\)", deploy_script, re.S
).group(1))
remote_sync = re.search(
    r'aws s3 sync "s3://\$\{BUCKET\}/installer/".*?2>&1', deploy_script, re.S
).group(0)
remote_filters = re.findall(r"--(exclude|include) '([^']+)'", remote_sync)
automation_script = (root / "scripts/oscal-scheduled-maintenance.sh").read_text()
automation_excludes = shlex.split(re.search(
    r"INSTALLER_S3_EXCLUDES=\((.*?)\n\)", automation_script, re.S
).group(1))
automation_includes = re.findall(r"--include '([^']+)'", automation_script)
first_boot_script = (root / "terraform/templates/oscal-first-boot-install.sh.tftpl").read_text()
first_boot_filters = re.findall(r"--(exclude|include) '([^']+)'", first_boot_script)
failures = []

def included(path, filters):
    result = True
    for action, pattern in filters:
        if fnmatch(path, pattern):
            result = action == "include"
    return result

for label, filters in [
    ("upload", [("exclude", p) for p in local_excludes] +
               [("include", p) for p in local_includes]),
    ("instance download", remote_filters),
    ("automatic update", [("exclude", p) for p in automation_excludes] +
                         [("include", p) for p in automation_includes]),
    ("first boot", first_boot_filters),
]:
    for path in [
        ".env", ".env.production", "backend/.env", "frontend/.env.local",
        "nested/project/.env", ".claude/rules/private.md",
        "nested/.claude/rules/private.md", ".codex/settings.json",
        "nested/.cursor/rules/private.mdc",
        ".DS_Store", "nested/.DS_Store",
    ]:
        if included(path, filters):
            failures.append(f"{label} would include private deployment input: {path}")
    required_inputs = ["backend/guardianSettings.js", "frontend/src/components/GuardianAssessment.jsx",
                       "config/constants/control-status.json", "config/catalogues/catalog.json"]
    for path in required_inputs:
        if not included(path, filters):
            failures.append(f"{label} excludes required application input: {path}")

cleanup = re.search(
    r'sudo find "\$\{APP_DIR\}/config" (.*?) \+ ', automation_script
).group(1)
with tempfile.TemporaryDirectory(prefix="oscal-deploy-constants-") as temporary:
    config = Path(temporary) / "config"
    (config / "constants").mkdir(parents=True)
    (config / "catalogues").mkdir()
    for name in required_files:
        (config / "constants" / name).write_text('{"fixture":true}\n')
    (config / "catalogues" / "catalog.json").write_text('{"fixture":true}\n')
    (config / "stale-config.json").write_text('{"fixture":true}\n')
    subprocess.run(["find", str(config), *shlex.split(cleanup), "+"], check=True)
    for name in required_files:
        path = config / "constants" / name
        if not path.is_file() or path.read_text() != '{"fixture":true}\n':
            failures.append("automatic updater cleanup removed frontend build input: " + name)
    if not (config / "catalogues" / "catalog.json").is_file():
        raise SystemExit("automatic updater cleanup removed catalogues")
    if (config / "stale-config.json").exists():
        raise SystemExit("automatic updater cleanup retained stale runtime config")

if failures:
    raise SystemExit("\n".join(failures))

print("S3 deploy filters include all shared frontend constants.")
print("Upload, deployment and automatic update exclude environment files and assistant configuration.")
print("Automatic updater cleanup preserves every shared frontend constant and catalogue.")
PY
