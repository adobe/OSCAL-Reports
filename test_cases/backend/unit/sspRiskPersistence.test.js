/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
import { describe, test, expect } from '@jest/globals';
import { extractControlsFromSSP, compareWithExistingSSP, prepareSspExportPayload } from '../../../backend/sspComparisonV3.js';
import { riskSsp, findings, justification } from '../fixtures/riskSsp.js';

describe('SSP risk persistence', () => {
  test('extracts exact risk props for all seven findings without altering the source', () => {
    const ssp = riskSsp();
    const original = structuredClone(ssp);
    const controls = extractControlsFromSSP(ssp);
    expect(controls).toHaveLength(7);
    controls.forEach((control, index) => {
      expect(control).toMatchObject({
        id: findings[index][0], status: findings[index][1],
        justification, riskRating: 'medium', residualRisk: 'low',
        compensatingControls: 'Synthetic compensating control', exceptions: 'Synthetic exception',
      });
    });
    expect(ssp).toEqual(original);
  });

  test.each([
    [{}, { justification: '', riskRating: '', residualRisk: '' }],
    [{ props: [{ name: 'justification', value: '' }, { name: 'residual-risk', value: null }] },
      { justification: '', riskRating: '', residualRisk: '' }],
    [{ justification, riskRating: 'Medium', residualRisk: 'Low' },
      { justification, riskRating: 'Medium', residualRisk: 'Low' }],
    [{ props: [{ name: 'justification', value: '' }, { name: 'residual-risk', value: '' }],
      justification, residualRisk: 'Low' }, { justification, riskRating: '', residualRisk: 'Low' }],
  ])('supports missing, empty and direct legacy fields: %j', (fields, expected) => {
    const ssp = { 'system-security-plan': {
      'control-implementation': { 'implemented-requirements': [{ 'control-id': 'legacy', ...fields }] },
    } };
    expect(extractControlsFromSSP(ssp)[0]).toMatchObject(expected);
  });

  test.each([false, true])('retains risk fields on catalogue comparison (changed=%s)', changed => {
    const ssp = riskSsp();
    const catalog = findings.map(([id]) => ({
      id, title: changed ? `Updated ${id}` : id, description: 'Synthetic catalogue definition',
    }));
    const { controls } = compareWithExistingSSP(catalog, ssp, null);
    controls.forEach((control, index) => {
      expect(control).toMatchObject({
        status: findings[index][1], changeStatus: changed ? 'changed' : 'unchanged',
        justification, riskRating: 'medium', residualRisk: 'low',
      });
    });
  });

  test('baseline export preparation keeps risk edits out of catalogue props', () => {
    const payload = prepareSspExportPayload(riskSsp(), {
      'ism-0408': { justification: `${justification}\n\nSynthetic edit`, residualRisk: 'Medium' },
    });
    expect(payload.controls[0]).toMatchObject({
      justification: `${justification}\n\nSynthetic edit`, residualRisk: 'Medium', riskRating: 'medium',
    });
    for (const control of payload.controls) {
      expect(control.props.map(prop => prop.name)).not.toEqual(expect.arrayContaining(['justification']));
      expect(control.props.map(prop => prop.name)).not.toEqual(expect.arrayContaining(['residual-risk']));
    }
  });
});
