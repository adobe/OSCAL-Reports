/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */

export const guardianControlFields = {
  guardianStatus: 'guardian-assessed-status',
  assessorStatusOverride: 'assessor-status-override',
  assessorOverrideReason: 'assessor-override-reason',
  assessorOverrideBy: 'assessor-override-by',
  assessorOverrideDate: 'assessor-override-date',
  testingFrequencySource: 'testing-frequency-source',
};

export const flattenOSCALPropValue = value => value.replace(/[ \t]*(?:\r\n|[\r\n\u2028\u2029])[ \t]*/g, ' | ');
export const restoreOSCALPropValue = value => value.replaceAll(' | ', '\n');
export const resolveEffectiveControlStatus = control => control.assessorStatusOverride || control.status;
export const implementationNarrativeProp = 'implementation-narrative';
export const catalogStructureProp = 'catalog-control-structure';

export function readGuardianControlFields(props) {
  return Object.fromEntries(Object.entries(guardianControlFields).flatMap(([field, name]) => {
    const value = props?.find(prop => prop?.name === name)?.value;
    if (typeof value !== 'string' || !value.trim() || value === 'No_Input_Recorded') return [];
    return [[field, field === 'assessorOverrideReason' ? restoreOSCALPropValue(value) : value]];
  }));
}
