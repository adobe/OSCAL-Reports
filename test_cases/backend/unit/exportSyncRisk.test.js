/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
import { jest, test, expect } from '@jest/globals';
import { justification } from '../fixtures/riskSsp.js';

const query = jest.fn().mockResolvedValue({ rows: [] });
jest.unstable_mockModule('../../../backend/configManager.js', () => ({
  getResolvedConfig: () => ({ databaseConfig: { enabled: true } }),
}));
jest.unstable_mockModule('../../../backend/database/dbClient.js', () => ({
  connectPgClient: async () => ({ query, end: async () => {} }),
  ensureExtendedDataTable: async () => {},
}));
const { syncExportToDatabase } = await import('../../../backend/database/exportSync.js');

test('database export sync stores all risk fields in the control JSONB payload', async () => {
  query.mockResolvedValue({ rows: [] });
  await syncExportToDatabase([{
    id: 'synthetic-control', justification, riskRating: 'medium', residualRisk: 'low',
    compensatingControls: 'Synthetic compensation', exceptions: 'Synthetic exception',
  }], { systemId: 'synthetic-system' });
  const controlWrite = query.mock.calls.find(([sql]) => sql.includes("VALUES ('control'"));
  expect(JSON.parse(controlWrite[1][1])).toMatchObject({
    justification, riskRating: 'medium', residualRisk: 'low',
    compensatingControls: 'Synthetic compensation', exceptions: 'Synthetic exception',
  });
});
