// Concept: Mukesh Kesharwani
// Contact: mukesh.kesharwani@adobe.com

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const vpcTerraform = readFileSync(path.join(repoRoot, 'terraform/vpc.tf'), 'utf8');

function resourceHasTrustedEmissaryTag(source, resourceType, resourceName) {
  const resourcePattern = new RegExp(`^resource\\s+"${resourceType}"\\s+"${resourceName}"\\s*\\{`, 'm');
  const match = resourcePattern.exec(source);
  if (!match) return false;

  const start = match.index;
  const followingResource = source.slice(start + match[0].length).search(/^resource\s+"/m);
  const resource = followingResource < 0
    ? source.slice(start)
    : source.slice(start, start + match[0].length + followingResource);

  const tags = resource.match(/^\s*tags\s*=\s*\{([^}]*)\}/m)?.[1];
  return Boolean(tags && /^\s*emissary\s*=\s*"trusted"\s*$/m.test(tags));
}

test('the OSCAL VPC retains the trusted Emissary tag', () => {
  assert.equal(resourceHasTrustedEmissaryTag(vpcTerraform, 'aws_vpc', 'main'), true);
});

test('the OSCAL public subnets retain the trusted Emissary tag', () => {
  assert.equal(resourceHasTrustedEmissaryTag(vpcTerraform, 'aws_subnet', 'public'), true);
});

test('the tag check rejects a VPC resource without the Emissary tag', () => {
  const source = 'resource "aws_vpc" "main" {\n  tags = { Environment = "test" }\n}';
  assert.equal(resourceHasTrustedEmissaryTag(source, 'aws_vpc', 'main'), false);
});

test('the tag check rejects a subnet resource without the Emissary tag', () => {
  const source = 'resource "aws_subnet" "public" {\n  tags = { Stack = "test" }\n}';
  assert.equal(resourceHasTrustedEmissaryTag(source, 'aws_subnet', 'public'), false);
});
