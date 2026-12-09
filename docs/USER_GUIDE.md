<!-- Concept: Mukesh Kesharwani; Contact: mukesh.kesharwani@adobe.com -->

# OSCAL Report Generator - User Guide

## Table of Contents

1. [Getting Started](#getting-started)
2. [Guardian Deployment Settings](#guardian-deployment-settings)
3. [Control Management](#control-management)
4. [Testing & Evidence Section](#testing--evidence-section)
5. [Assessment Fields](#assessment-fields)
6. [Exporting Reports](#exporting-reports)
7. [Best Practices](#best-practices)

## Getting Started

### Accessing the Application

1. Open your web browser
2. Navigate to the application URL
3. Log in with your credentials
4. Choose one of the three scenarios:
   - **Fresh Deployment for New AMS Platform Implementation**: start a new report and select a catalog.
   - **Update & Analyse Existing Assessment**: load an existing OSCAL SSP, update its catalog or classification, preserve control data, review new or modified requirements, and export the updated report and change summary.
   - **Multi-Report Comparison**: compare a baseline with Cloud Service Provider reports.

Hover over a scenario card, or focus its button with the keyboard, to see the
feature comparison for these three scenarios. Updating an assessment and analysing
changes share one workflow; there is no separate analysis card.

### User Roles

Different roles have different permissions:

- **Viewer**: Can view controls, cannot edit
- **Editor**: Can edit most fields, create controls
- **Assessor**: Can edit all fields including Testing Method and Testing Objective
- **Admin**: Full access to all features

## Guardian Deployment Settings

In the Guardian assessment workflow, **Load assessment runs** loads up to
**365 unique runs per click** (not a 365-day filter). Each batch is newest-first;
**Load more runs** appends the next batch below earlier batches without
reordering them. Page leftovers are retained, so the boundary does not skip
runs. Storage order determines which runs belong to each batch.

Platform Settings opens **SSO Integration** first. Tabs are ordered
**SSO Integration**, **Slack Notifications**, **AI Integration**, **Database Integration**,
**Guardian Agent Integration**, then **API Gateway Configuration**.

Platform Admins can open **Platform Settings > Guardian Agent Integration >
Guardian Assessment Fetch** to view current settings and
configure the Guardian deployment for their geography.

The form shows each value's current source and provides endpoint/identity fields,
one-value-per-line host/group/scope lists, bounded token-age input and structured
assessment targets with provider dropdowns. Use the values approved by the
Guardian and identity-provider administrators; the GUI does not change their
deployments, scopes or grants.

**Save Settings** validates on the server and persists changes in the existing
application configuration. Saved Guardian overrides take precedence over
environment defaults and take effect on subsequent requests. Invalid input is
rejected without changing saved settings. Environment and deployment YAML files
are not rewritten.

**Use deployment defaults**, then **Save Settings**, removes GUI overrides.
To turn fetch off regardless of the defaults, set the Guardian Assessment Fetch
toggle to **Disabled** and save instead. Set it to **Enabled** and save to turn
fetch back on. No passwords or tokens belong in these
fields. After identity, scope or lifetime changes, sign out and in again.
See [Guardian configuration](GUARDIAN_ASSESSMENTS.md#configure-from-platform-settings)
for inheritance, shared Okta identity settings, security restrictions and rollback.

### API Gateway Configuration

AWS and Azure gateway configuration is separate from Guardian assessment fetching.
Platform Admins configure, enable, test and save gateways under **API Gateway Configuration**.
Opening that tab refreshes the current browser's gateway configuration from the
server; saving refreshes it again. **Automated by Tools > Fetch Data** in the standard
and CCM control editors uses that browser configuration, preferring AWS when both
gateways are enabled, and retains the last 12 data-history entries.

Gateway settings apply to these control-data requests, not Guardian assessment
endpoints. Each integration tab saves only its own configuration.

## Control Management

### Viewing Controls

Controls are displayed with:
- Control ID (e.g., AC-1, AU-2)
- Control Title
- Implementation Status
- Responsible Party
- Control Type

### Editing Controls

1. Click on a control to expand it
2. Navigate through tabs: Implementation, Roles, Testing & Evidence, Risk
3. Edit fields as needed
4. Changes are auto-saved

### Control Status Options

- **Effective**: Control is implemented and working
- **Implemented**: Control is in place
- **Partial**: Control is partially implemented
- **Planned**: Control will be implemented
- **Ineffective**: Control exists but doesn't work properly
- **Not Implemented**: Control is not in place
- **Not Assessed**: Assessment not yet performed

## Testing & Evidence Section

The Testing & Evidence tab contains all assessment-related information:

### Field Overview

```
Testing & Evidence
├── Control Type
├── Assessment/Testing Objective (NEW)
├── Evidence Location
├── Testing Method
├── Testing Frequency
└── Last Test Date
```

## Assessment Fields

### Assessment/Testing Objective

**Purpose**: Defines what you're trying to verify during assessment.

**When to use**: 
- Required for NIST SP 800-53 compliance
- Part of Security Assessment Results (SAR)
- Helps assessors understand testing goals

**Examples**:

**Good Objectives**:
- "Verify that access controls prevent unauthorized data access"
- "Confirm that encryption is properly implemented for data in transit and at rest"
- "Validate that audit logs capture all security-relevant events"

**Poor Objectives**:
- "Check access" (too vague)
- "Test the system" (not specific)
- "Ensure compliance" (not measurable)

**Permission**: Requires Assessor role to edit

**OSCAL Mapping**: Maps to `assessment-objective` → `local-objective` in SAR

---

### Testing Method

**Purpose**: Describes how you're testing the control.

**When to use**:
- Document the specific testing procedures
- Required for audit and compliance
- Part of SAR export

**Examples**:

**Good Methods**:
- "Review access control logs for the past 30 days and perform penetration testing to verify access restrictions"
- "Examine encryption certificates and perform packet capture analysis to verify TLS 1.2+"
- "Interview system administrators and review audit log configuration files"

**Poor Methods**:
- "Testing" (not descriptive)
- "Manual review" (too generic)
- "Check it" (no detail)

**Permission**: Requires Assessor role to edit

**OSCAL Mapping**: Maps to `assessment-method` → `description` in SAR

---

### Control Type

**Purpose**: Categorizes how the control is implemented.

**Options**:
- **Policy**: Documented policies and procedures
- **Process (Isolated Implementation by Human)**: Manual processes
- **Orchestrated in Clusters or Pools by Tools**: Semi-automated
- **Automated by Tools**: Fully automated controls

**Note**: This affects how Testing Method is interpreted in SAR generation.

---

### Evidence Location

**Purpose**: Documents where evidence of control implementation is stored.

**Examples**:
- "SharePoint/Security/Policies/AccessControl.pdf"
- "AWS S3 bucket: s3://compliance-evidence/ac-1/"
- "Confluence: https://wiki.company.com/security/ac-1"
- "GitHub: github.com/company/security-policies/blob/main/access-control.md"

**Best Practices**:
- Use consistent path formats
- Include version information if applicable
- Ensure paths are accessible to assessors
- Update when evidence location changes

---

### Testing Frequency

**Purpose**: How often the control is tested or assessed.

**Options**:
- **Continuous**: Automated monitoring
- **Daily**: Daily automated checks
- **Weekly**: Weekly testing
- **Monthly**: Monthly assessments
- **Quarterly**: Every 3 months
- **Semi-Annual**: Twice per year
- **Annual**: Once per year
- **Ad-hoc**: As needed basis

**Guidelines**:
- High-risk controls → More frequent testing
- Automated controls → Continuous or daily
- Policy controls → Annual or as updated
- Critical controls → At least quarterly

---

### Last Test Date

**Purpose**: Records when testing was last performed.

**Format**: Use the date picker (YYYY-MM-DD format)

**Best Practices**:
- Update immediately after testing
- Include in audit trail
- Use to track overdue assessments

---

## Exporting Reports

### Export Formats

The application supports multiple export formats:

#### 1. SSP (System Security Plan) in OSCAL
- **Format**: JSON
- **Purpose**: Document control implementations
- **Use**: FedRAMP, FISMA compliance
- **Contains**: Control details, implementations, roles

#### 2. SAR (Security Assessment Results) in OSCAL
- **Format**: JSON
- **Purpose**: Document assessment results
- **Use**: Audit reports, compliance verification
- **Contains**: Assessment objectives, methods, findings, evidence
- **NEW**: Includes proper NIST SP 800-53 field mappings

#### 3. Excel SSP/CCM
- **Format**: XLSX
- **Purpose**: Human-readable spreadsheet
- **Use**: Manual review, distribution
- **Contains**: All control information in spreadsheet format

#### 4. PDF Report
- **Format**: PDF
- **Purpose**: Professional compliance report
- **Use**: Presentations, documentation
- **Contains**: System info, controls, assessment summary

### How to Export

1. **Complete Control Information**
   - Fill in all required fields
   - Complete Testing & Evidence section
   - Update assessment dates

2. **Select Export Type**
   - Click the appropriate export button
   - For SAR: Click "Export SAR (Assessment Results)"

3. **Configure Validation** (Optional)
   - Check validation options if desired
   - Select which aspects to validate
   - Click "Validate OSCAL" to check before export
   - Leave **No Additional Properties** unchecked for a report you intend to
     reimport. Selecting it deliberately excludes custom system and control
     properties, including risk fields, compensating controls, exceptions,
     ownership, evidence/testing properties and review dates. The app displays
     an exclusion warning; this mode is not a lossless backup.

4. **Download**
   - File downloads automatically
   - Check your browser's download folder

SSP export preserves internal line breaks, indentation and Markdown in narrative
fields while trimming whitespace at the beginning and end. Valid multiline text
does not produce whitespace warnings. If an older backend floods the terminal
with these warnings, update/restart it before exporting again; do not remove line
breaks from your report to work around the warnings.

### When to Use Each Export

| Export Type | Best For | Audience |
|-------------|----------|----------|
| SSP (OSCAL) | Implementation documentation | Implementers, system owners |
| SAR (OSCAL) | Assessment results | Auditors, assessors, compliance teams |
| Excel | Collaboration, review | Business stakeholders, reviewers |
| PDF | Presentations, reports | Management, external auditors |

### File integrity checks

OSCAL JSON exports include a SHA-256 checksum. On Load Existing Report, the app
compares it with the imported content and warns if they differ. Metadata and its
properties array are initialized before calculating the checksum, so a newly
exported report verifies even when the source had no metadata properties.

The checksum ignores JSON formatting, object-key order and the checksum/timestamp
properties themselves. It is not a digital signature: someone who edits the
content and recalculates the checksum can produce a matching file. Re-exporting
also calculates a new checksum for the current content. The app checks the
imported snapshot; edits made to the disk file after loading require reimport.

An older export affected by the missing-properties bug may show a false warning.
Review a trusted source and re-export it with the updated backend; existing valid
checksums remain compatible. This fix does not modify reports already on disk.

### Risk field persistence and compatibility

For **Ineffective** and **Not Implemented** controls, the Risk & Compliance tab
in the modal and CCM editor displays **Justification**, **Inherent Risk Level**
and **Residual Risk**. The standard control editor exposes the same fields in
its risk section.

Normal OSCAL JSON import, catalogue comparison, baseline edits and export retain
`justification`, `risk-rating` and `residual-risk` properties, together with
compensating controls and exceptions. Multiline Markdown justification is
preserved; it is not copied into Notes/Remarks or consumer guidance. Database
export sync also stores the risk fields when database integration is enabled.

All three editors accept lowercase and title-case risk levels (for example
`medium`/`Medium` and `low`/`Low`) and show the same readable labels. Changing a
risk dropdown stores its new value in lowercase. Saving another field does not
rewrite the casing of an untouched risk value.

After updating the application, restart the backend and restart the development
frontend, or rebuild the production frontend through your normal release
process. Refresh the browser and **load the original repaired report again**
through Load Existing Report and catalogue selection; an already-loaded editor
may still contain the old importer result. Check the seven affected controls
before exporting with **No Additional Properties** unchecked. If an older export
already omitted these properties, reloading that export cannot recover them;
use the original report or a backup containing the values.

## Best Practices

### 1. Complete Assessment Fields

Always fill in both Assessment Objective and Testing Method:
- **Objective** = What you're verifying
- **Method** = How you're verifying it

### 2. Use Specific Language

**Assessment Objectives should**:
- Be specific and measurable
- Focus on what you're verifying
- Align with control requirements

**Testing Methods should**:
- Describe actual procedures performed
- Include tools and techniques used
- Be detailed enough for repeatability

### 3. Maintain Evidence

- Store evidence in consistent locations
- Use clear naming conventions
- Include dates in evidence filenames
- Keep evidence accessible for audits

### 4. Regular Updates

- Update Last Test Date after each assessment
- Review and update objectives when controls change
- Keep methods current with actual procedures

### 5. Role-Based Workflow

1. **Implementer** completes Implementation tab
2. **System Owner** assigns Roles
3. **Assessor** completes Testing & Evidence
4. **Risk Manager** reviews Risk tab
5. **Compliance Team** exports SAR

### 6. Consistent Naming

Use consistent formats:
- Evidence paths: `Domain/Category/ControlID/Description.ext`
- Dates: YYYY-MM-DD format
- Control IDs: Uppercase (AC-1, not ac-1)

### 7. Testing Frequency Guidelines

| Control Risk Level | Recommended Frequency |
|-------------------|----------------------|
| Critical/High | Quarterly or Continuous |
| Medium | Semi-Annual |
| Low | Annual |
| Automated | Continuous |
| Policy-based | Annual or when updated |

## Troubleshooting

### Cannot Edit Testing Fields

**Issue**: Testing Method and Testing Objective are disabled

**Solution**: These fields require Assessor role
- Contact your administrator for role assignment
- Check user permissions in Settings

### Missing Fields in Export

**Issue**: SAR export doesn't include assessment data

**Solution**: 
- Ensure Assessment/Testing Objective is filled in
- Complete Testing Method field
- Save changes before exporting

### Evidence Not Accessible

**Issue**: Evidence location path doesn't work

**Solution**:
- Verify path is correct
- Ensure proper access permissions
- Use absolute paths when possible
- Test paths before saving

## Additional Resources

- [OSCAL SAR Guide](OSCAL_SAR.md) - Detailed SAR documentation
- [Deployment Guide](DEPLOYMENT_AND_OPERATIONS.md) - Installation and setup
- [Architecture](ARCHITECTURE.md) - Technical details

## Support

For additional help:
1. Check application documentation
2. Review NIST OSCAL specifications
3. Contact your security team
4. Refer to NIST SP 800-53 guidance

---

**Document Version**: 1.0  
**Last Updated**: February 5, 2025  
**Author**: Mukesh Kesharwani
