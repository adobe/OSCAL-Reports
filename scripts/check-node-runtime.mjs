// Concept: Mukesh Kesharwani
// Contact: mukesh.kesharwani@adobe.com

import { readFileSync } from 'node:fs';

const { engines: { node: requirement } } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const match = /^>=(\d+)\.(\d+)\.(\d+)$/.exec(requirement);
if (!match) {
  throw new Error(`Unsupported deployment Node requirement: ${requirement}`);
}
const minimum = match.slice(1).map(Number);
const current = process.versions.node.split('.').map(Number);
const difference = current.map((value, index) => value - minimum[index]).find(value => value !== 0) ?? 0;
if (difference < 0) {
  console.error(`Node ${process.versions.node} does not satisfy ${requirement}; upgrade the runtime before deployment.`);
  process.exitCode = 1;
} else {
  console.log(`Node ${process.versions.node} satisfies ${requirement}`);
}
