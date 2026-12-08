/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
export const justification = '**Risk statement:**\nAn attacker who gains access to an already-authenticated session could perform actions within that user’s permissions before the session is locked or revoked, resulting in unauthorised content changes/publication, information access or service disruption.';

export const findings = [
  ['ism-0408', 'ineffective'],
  ['ism-0428', 'ineffective'],
  ['ism-1213', 'not-implemented'],
  ['ism-1781', 'not-implemented'],
  ['ism-1782', 'ineffective'],
  ['ism-2017', 'ineffective'],
  ['ism-0471', 'not-implemented'],
];

export function riskSsp() {
  return {
    'system-security-plan': {
      metadata: { title: 'Synthetic risk regression', version: '1' },
      'import-profile': { href: 'https://example.test/catalog.json' },
      'system-characteristics': {
        'system-name': 'Synthetic system',
        'system-ids': [{ id: 'synthetic-system' }],
        description: 'Synthetic system only',
      },
      'control-implementation': {
        'implemented-requirements': findings.map(([id, status]) => ({
          'control-id': id,
          description: 'Synthetic implementation',
          remarks: 'Consumer Comments: synthetic guidance only',
          props: [
            { name: 'catalog-control-title', value: id },
            { name: 'catalog-control-description', value: 'Synthetic catalogue definition' },
            { name: 'implementation-status', value: status },
            { name: 'risk-rating', value: 'medium' },
            { name: 'residual-risk', value: 'low' },
            { name: 'justification', value: justification },
            { name: 'compensating-controls', value: 'Synthetic compensating control' },
            { name: 'exceptions', value: 'Synthetic exception' },
            { name: 'review-date', value: '2026-11-25' },
            { name: 'next-review-date', value: '2028-11-15' },
            { name: 'evidence', value: 'Synthetic evidence artefact' },
            { name: 'testing-procedure', value: 'Synthetic testing procedure' },
            { name: 'control-owner', value: 'Synthetic owner' },
            { name: 'adobe-team-responsible', value: '["Synthetic team","",""]' },
          ],
        })),
      },
    },
  };
}
