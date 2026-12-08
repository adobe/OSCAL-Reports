---
description: "Use for every task in this repository: allow approved Adobe Toolkit security rules while preventing unrelated assistant artifacts."
applyTo: "**"
---

<!-- Concept: Mukesh Kesharwani; Contact: mukesh.kesharwani@adobe.com -->

# Workspace assistant artifacts

- The user permits Adobe Developer Toolkit to install and update its security
  rules in the root `.claude/rules/` directory, including its rules manifest.
  Do not remove these approved generated rules merely because of their location.
- Do not create unrelated `.claude` artifacts, nested Claude directories,
  `.cc-writes`, Claude settings or permission caches. Do not create `.cursor`
  directories.
- Keep Copilot customizations in `.github/`; do not initialize Claude tooling
  or copy personal assistant configuration into this checkout.
- Keep both `adt.autoInstallSecurityRules` and `adt.autoUpdate.enabled` enabled
  in workspace settings, as explicitly requested by the user.
- Git ignore rules do not prevent directory creation. If a tool requires writing
  artifacts outside the approved Toolkit rule store, stop and report the conflict
  instead of creating or hiding them.
