/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
import { loadConfig } from './configManager.js';
import { applyGuardianSettings } from './guardianSettings.js';

export function readGuardianEnvironment() {
  return applyGuardianSettings(loadConfig().guardianConfig, process.env);
}
