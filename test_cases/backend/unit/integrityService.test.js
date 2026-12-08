/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
import { createHash } from 'node:crypto';
import { describe, test, expect } from '@jest/globals';
import {
  addIntegrityHash,
  verifyIntegrityHash,
  INTEGRITY_PROPERTY_NAME,
  INTEGRITY_PROPERTY_NAMESPACE,
} from '../../../backend/integrityService.js';

const metadataCases = [
  ['missing metadata', undefined],
  ['empty metadata', {}],
  ['metadata without props', { title: 'Synthetic SSP' }],
  ['empty props', { title: 'Synthetic SSP', props: [] }],
  ['existing custom props', { title: 'Synthetic SSP', props: [{ name: 'source', value: 'Synthetic catalogue' }] }],
];

describe.each(['ssp', 'root'])('integrity initialization: %s document', format => {
  test.each(metadataCases)('fresh hash verifies after serialization with %s', (name, metadata) => {
    const body = {
      'control-implementation': {
        'implemented-requirements': [{ 'control-id': 'test-1', description: 'Original narrative' }],
      },
      ...(metadata === undefined ? {} : { metadata: structuredClone(metadata) }),
    };
    const document = format === 'ssp' ? { 'system-security-plan': body } : body;
    const exported = JSON.parse(JSON.stringify(addIntegrityHash(document)));
    expect(verifyIntegrityHash(exported)).toMatchObject({ valid: true, verified: true, hasHash: true });

    const exportedBody = format === 'ssp' ? exported['system-security-plan'] : exported;
    expect(exportedBody['control-implementation']).toEqual({
      'implemented-requirements': [{ 'control-id': 'test-1', description: 'Original narrative' }],
    });
    for (const prop of metadata?.props || []) {
      expect(exportedBody.metadata.props).toContainEqual(prop);
    }

    exportedBody['control-implementation']['implemented-requirements'][0].description = 'Edited outside the app';
    expect(verifyIntegrityHash(exported)).toMatchObject({ valid: false, verified: true, hasHash: true });
  });
});

test('verification remains compatible with an independently calculated existing export hash', () => {
  const document = {
    'system-security-plan': {
      metadata: { title: 'Synthetic SSP', props: [] },
      'control-implementation': {
        'implemented-requirements': [{ 'control-id': 'test-1', description: 'Original narrative' }],
      },
    },
  };
  const canonical = '{"system-security-plan":{"control-implementation":{"implemented-requirements":[{"control-id":"test-1","description":"Original narrative"}]},"metadata":{"props":[],"title":"Synthetic SSP"}}}';
  const storedHash = createHash('sha256').update(canonical, 'utf8').digest('hex');
  document['system-security-plan'].metadata.props.push({
    name: INTEGRITY_PROPERTY_NAME, ns: INTEGRITY_PROPERTY_NAMESPACE, value: storedHash,
  });
  expect(verifyIntegrityHash(document)).toMatchObject({ valid: true, storedHash });

  addIntegrityHash(document);
  expect(verifyIntegrityHash(document)).toMatchObject({ valid: true, storedHash });
  expect(document['system-security-plan'].metadata.props.filter(
    prop => prop.name === INTEGRITY_PROPERTY_NAME && prop.ns === INTEGRITY_PROPERTY_NAMESPACE,
  )).toHaveLength(1);
});
