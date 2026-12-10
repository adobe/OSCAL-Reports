<!--
Concept: Mukesh Kesharwani
Contact: mukesh.kesharwani@adobe.com
-->

# Guardian-populated automated control testing: design

Status: draft for owner approval. Date: 2026-12-10.

## Intent

The **Testing & Evidence** tab of a control set to **Automated by Tools** was designed when every control was expected to
have its own API URL that an assessor would type in and fetch by hand. Guardian Agent now assesses controls automatically
and the OSCAL Reports Guardian workflow already writes the results into the report. The tab should show those results,
filled in automatically, instead of asking for manual input, so an assessor can see where each value came from without
typing anything. The report must stay valid against the NIST OSCAL schema.

## What exists today (VERIFIED in code)

- `frontend/src/components/ControlItem.jsx` (about line 462): for **Automated by Tools** the tab shows only the API URL
  field, **Fetch Data**, a gateway notice and **API Data History**. Testing procedure, frequency, objective and evidence are
  shown only for other control types, so Guardian's values are written but hidden.
- History rendering expects `{ timestamp, success, data }`. Guardian entries are
  `{ source, provider, generatedAt, controlId, status, statusRaw, statusApplied, statusPreserved, snapshotMeta, targetId,
  runId, ... }`, so every Guardian entry renders as **Invalid Date / Failed** with an empty body (the owner's screenshot).
- Guardian (`GuardianAgent/scripts/lib/guardian-ssp-merge.js`) writes, per matched control: `implementation-status`,
  `evidence` (multi-line, one section per provider), `testing-procedure` (one line per provider, newline separated),
  `last-test-date`, `testing-frequency` = `On demand / CI when Guardian report is regenerated`, and appends to
  `api-data-history` (JSON string, at most 24 entries, newest last). It never writes `control-type`, `remarks` or
  `consumer-guidance`.
- The Testing Frequency dropdown has no `daily` option and does not contain Guardian's value.
- Export (`backend/server.js`, `customFieldsMapping` about line 4744) writes custom fields as props with **no `ns`**;
  `sanitizeOSCALString` allows internal line breaks.
- OSCAL's Guardian contract check (`frontend/src/services/guardianAssessmentContract.js`) accepts a preview only if it
  changes control `props` and metadata props; any other document change is rejected.
- OSCAL calls Guardian at `<configured endpoint>/assessments/<provider>/<runId>/<targetId>` (`backend/guardianAssessments.js`,
  about line 401). The endpoint is non-secret configuration; the bearer token is never part of the URL.
- Guardian's default schedule is EventBridge `rate(1 day)`, configurable per deployment.

## OSCAL schema findings (VERIFIED against `backend/oscal-schema.json`, OSCAL 1.1.2, with AJV)

| Shape | Result |
|---|---|
| Property with a new hyphenated name, with or without `ns` | PASS |
| Property name containing `:` | FAIL (must be a token: letters, digits, `.`, `-`, `_`) |
| Property value containing a line break | FAIL (value pattern `^\S(.*\S)?$`, single line) |
| Back-matter resource with multi-line `description` and `props` | PASS |
| Control `links` entry `{ href: "#<resource-uuid>", rel: "evidence" }` | PASS |

Consequences: reports populated by Guardian today are already invalid under strict validation (multi-line
`evidence` and `testing-procedure`). Properties without `ns` are, by OSCAL convention, NIST-defined names; the app's
custom names should eventually carry the app's namespace (deferred, see decision 5). Not verified: the official NIST
`oscal-cli`.

## Goals

1. Guardian-assessed controls show Guardian's values automatically, labelled with their source, with no manual input.
2. The assessor can see the Guardian retrieval URL used for the control.
3. Testing frequency defaults to **Daily** for Guardian controls; the reviewer can change it.
4. Exported reports, including Guardian-populated ones, pass the bundled OSCAL schema in strict mode.
5. Existing reports (no namespaces, multi-line values, old history shape) still open and display correctly.

## Non-goals

- No change to how Guardian assesses controls, its schedule, authentication, tokens, groups or grants.
- No change to controls that use the existing direct-API **Fetch Data** workflow, beyond schema-safe export.
- No new theme or visual system; the tab uses the existing shared controls and tokens.

## Anti-goals

- An assessor's deliberate choice is silently overwritten (except the evidence field, which the owner accepted, see
  decision 1).
- A Guardian control shows **Invalid Date**, **Failed** or an empty panel for a successful run.
- A secret, token or storage path (`s3:`, bucket, ARN) appears in the report or on screen.
- The fix produces reports that pass the app's permissive check but fail strict OSCAL validation.

## Owner decisions

1. **Evidence location shares one property (owner chose B).** The manual "Evidence/Artifacts Location" and Guardian's
   evidence summary both use `evidence`. A Guardian import replaces what was typed. The import confirmation must say so
   for any control whose `evidence` is currently non-empty and not Guardian-written.
2. **One retrieval URL per control (owner chose B).** The control's `api-url` holds the Guardian retrieval URL of the
   provider confirmed last. Earlier providers' URLs are not kept; the history still lists every provider and run.
3. **Testing frequency defaults to Daily** on each Guardian confirm, unless the reviewer has changed it (see rules).
4. **Assessor override of status** (from the earlier agreed principle: Guardian is read-only evidence; an assessor
   override sets the official status and is kept across later Guardian runs,    flagged when newer evidence arrives). **Anyone who can edit the control may override** (owner decision); the
   override's "by" value comes from the signed-in identity, not free text. No extra group check.
5. **No-namespace export retained.** Outside tools read exported files by bare field name, so exports do not add the app
   namespace yet; readers accept both forms.

## Approaches considered

| Approach | Trade-off | Chosen |
|---|---|---|
| A. Fix the screen only; leave stored data as is | Quick, but Guardian reports stay schema-invalid | No |
| B. Screen redesign + schema-safe storage: one-line props, full text in back-matter run records (app namespace deferred, decision 5) | Needs a Guardian contract change and a migration path | **Yes** |
| C. Store Guardian results only in a separate OSCAL assessment-results file | Most "pure" OSCAL, but the SSP editor and existing workflow lose inline visibility | No |

## Data model (target)

Exported control props keep their **bare names (no `ns`) for now**, because outside tools read exported files by field
name (owner decision 5). Bare names pass the schema; the namespace is deferred until those consumers can be updated.
Readers still accept each name with or without `ns` (the app namespace
`https://oscal-report-generator.adobe.com/ns/oscal-reports`, or Guardian's own `ns`), so adding it later needs only an
export change.

| Screen field | Stored as | Writer | Value rule |
|---|---|---|---|
| Source badge | derived from `api-data-history` | none | "Guardian Agent" when any entry has `provider` and `generatedAt` |
| Implementation status | `implementation-status` (NIST name, no `ns`) | Guardian | Unchanged merge rule (worst assessed result) |
| Assessor override | `assessor-status-override`, `assessor-override-reason`, `assessor-override-by`, `assessor-override-date` | Assessor | When set, it is the status used by exports and reports; Guardian never changes these |
| Guardian retrieval URL | `api-url` | OSCAL on confirm | `<endpoint>/assessments/<provider>/<runId>/<targetId>` for the provider confirmed last; read-only on screen |
| Testing procedure | `testing-procedure` | Guardian | One line. Multiple providers joined with ` \| ` (Okta first) |
| Testing frequency | `testing-frequency` | OSCAL on confirm / reviewer | `daily` (see rules) |
| Last test date | `last-test-date` | Guardian | `generatedAt` date of the last applied run |
| Evidence (summary) | `evidence` | Guardian / assessor | One line, e.g. `Guardian: Okta partially-effective (run 2026-12-10T00:38Z) \| Cloudflare effective (run ...). Full text: back-matter.` |
| Evidence (full text) | back-matter `resource` per provider run; control `links` `{ href: "#<uuid>", rel: "evidence", text: "<Provider> run <time>" }` | Guardian | `title`, multi-line `description` = full evidence, props `provider`, `target-id`, `run-id`, `generated-at` (Guardian `ns`). Re-applying a provider replaces its own resource for that control |
| Testing objective | `testing-objective` | Assessor | Unchanged |
| Control type | `control-type` | OSCAL on confirm | Set to `Automated by Tools` only if empty |
| Assessment history | `api-data-history` (JSON string, single line) | Guardian | Unchanged shape; the screen renders Guardian entries with their own layout |

**Line breaks in manual fields.** On export, line breaks inside any property value become ` | `; on import, ` | `
becomes a line break again for fields the editor shows as multi-line. (Accepted risk: a literal ` | ` typed by a user is
shown as a line break after reopening.)

**Testing frequency rules.** Add `daily` to the dropdown (values stay lower-case tokens; existing values unchanged).
On a Guardian confirm, set `testing-frequency` to `daily` when it is empty, Guardian's legacy text, or was set by a
previous Guardian confirm. If the reviewer changed it since, keep the reviewer's value. Track this with
`testing-frequency-source` = `guardian` or `assessor`.

## Screen (Automated by Tools, Guardian-sourced)

```
Control Type: [Automated by Tools ▾]                     [Source: Guardian Agent]
Status: Partially effective   (from Guardian)            [Override status…]
Guardian retrieval URL (read-only, copy button):  https://…/v1/guardian/assessments/okta/<run>/<target>
Last test date: 2026-12-10 (read-only)     Testing frequency: [Daily ▾]
Testing procedure (read-only):  one row per provider
Evidence (read-only summary) + "View full evidence" per provider (expandable)
Testing objective: [manual]
Assessment history: date · provider · target · run · result · status applied?
```

- **API URL / Fetch Data** and the gateway notice are hidden for Guardian-sourced controls and unchanged otherwise.
- With an override, the status row shows the assessor's status, the reason, who and when, and "Guardian result: …".
  If a Guardian run newer than the override date exists, show "Newer Guardian evidence since this override".
- Direct-API history entries keep their current layout; legacy malformed entries show "Date unavailable", never
  "Invalid Date".
- The same treatment applies to `ControlItemCCM.jsx` and `ControlEditModal.jsx` where they show these fields.

## Work split

**OSCAL Reports (this repository)**
1. Editor: Guardian view of the Testing tab, history renderer for Guardian entries, override UI, `daily` option.
2. Confirm step: set `api-url`, `testing-frequency` (+ source), and `control-type` before finalization; warn when manual
   evidence will be replaced.
3. Export: bare prop names kept, line-break flattening, back-matter resources and control links preserved.
4. Import/comparison (`sspComparisonV3.js` and the editor loader): read props with or without `ns`, restore line breaks,
   read legacy multi-line Guardian values.
5. Contract check: accept a new Guardian contract version that may add or replace back-matter resources and control
   `links` with `rel="evidence"` for the changed controls only; keep version 1 accepted during transition.

**Guardian (handover, classification action required)**
1. Write single-line `evidence` and `testing-procedure` summaries; put full evidence in a back-matter resource per
   provider run, linked from the control (shape above), under a new contract version.
2. Write `testing-frequency` only when absent (OSCAL sets `daily`), or stop writing it.
3. Optional: include the provider API endpoint tested in each history entry, for a later "provider API" display.

## Transition

Until Guardian ships the new contract version, OSCAL accepts version 1 and, at export, flattens Guardian's multi-line
props to one line (` | `) so exports pass strict validation, at the cost of evidence formatting. After Guardian ships,
new imports use back-matter for full text.

## Verification

- Unit tests: property names and values pass `backend/oscal-schema.json` in strict mode; export of a Guardian-populated
  report passes strict validation; line-break round trip; frequency rules; override persistence; history rendering of
  Guardian, direct-API and malformed entries.
- Browser tests (existing Playwright): Guardian control shows source, URL, date, daily frequency and evidence; no
  "Invalid Date"; direct-API control still shows Fetch Data; light and dark themes legible.
- Guardian integration handover script for Okta and Authentik; real sign-in recorded as done or not done.
- Not covered unless run separately: NIST `oscal-cli` validation.

## Builder-check resolutions (designer's calls, for owner review)

1. **Override vs stored status.** The stored `implementation-status` keeps Guardian's value (Guardian recomputes it on
   every confirm). The override lives only in the `assessor-*` props. Every consumer uses the *effective status* =
   override when set, else `implementation-status`: editor, server export (writes the effective status into
   `implementation-status` of the exported file), `sspComparisonV3.js`, CCM views, dashboards and PDF/Excel. Shared
   helper, one place.
2. **Contract version 2 is defined by OSCAL Reports** and handed over to Guardian with the exact patch shape
   (`backMatter.resources` and control `links` before/after sections), the projection additions, the hash inputs, and
   the resource-prop namespace `https://guardian.keekar.au/ns/oscal-evidence`. OSCAL builds the v2 check now; v1 stays
   accepted.
3. **Which file must be strict-valid.** The server export must pass strict validation, so the editor data model is
   extended to carry back-matter resources and control `links` through edit and export (not only a mapping tweak), and
   requirement UUIDs are preserved where present. The downloaded finalized Guardian revision is Guardian's data as
   confirmed: under contract v1 it may still be strict-invalid (multi-line props); under v2 it is strict-valid. No
   flattening at finalize, so the contract check is unchanged.
4. **Re-feeding an exported file.** When a file is loaded, OSCAL normalizes it before anything else: ` | ` back to line
   breaks for multi-line fields and app `ns` ignored. The loaded hash is computed on the normalized document, so
   Guardian continuity holds. "Download unchanged source SSP" returns the original bytes as loaded.
5. **Which view applies.** The Guardian layout is chosen by source (any Guardian history entry), not by control type.
   A Manual or Hybrid control with Guardian history shows the Guardian section and keeps its own type.

## Left to the builder

- Back-matter resource UUID scheme (stable per control, provider and run is preferred).
- Exact copy text, layout spacing and component structure, within the existing shared design system.
- Whether the override is a small inline form or a dialog.
