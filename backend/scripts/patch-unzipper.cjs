// Concept: Mukesh Kesharwani
// Contact: mukesh.kesharwani@adobe.com
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

// GHSA-2756-j7rr-9464: the published 0.12.4 tarball lacks this upstream fix.
// https://github.com/ZJONSSON/node-unzipper/commit/dd164d828787396d3b657ec08291dac885c11c87
// Remove this helper only after verifying a corrected release and both extraction regressions.
const patches = [
  ['lib/extract.js',
    'c99484fcfa953cad745ef733f7c6d9ec710d450249f644ce66f1ac05d805a5e9',
    '45894edaa4fb188ed5696501f4618f7187fa3cd4d35ffc79a0987c5132954a02'],
  ['lib/Open/directory.js',
    'd3ecba91d5cae063a6a570d3b22edd26421bfdfc8acfb48c9f94f8491598e073',
    '47c63bcd159d1facc02375aec9916bfee1a3ebfd3ae5338e10f6db2846a16645'],
];
const digest = (source) => createHash('sha256').update(source).digest('hex');
const unzipperSpec = {
  name: 'unzipper',
  version: '0.12.4',
  files: patches,
  transform: source => source
    .replace('const extractPath = path.join(opts.path, entry.path);',
      String.raw`const extractPath = path.join(opts.path, entry.path.replace(/\\/g, '/'));`)
    .replace(/^([ \t]*)if \(extractPath\.indexOf\(opts\.path\) != 0\) \{/m,
      (_, indent) => `${indent}const rel = path.relative(opts.path, extractPath);\n` +
        `${indent}if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) {`),
};
const exceljsSpec = {
  name: 'exceljs',
  version: '4.4.0',
  files: [['lib/stream/xlsx/workbook-reader.js',
    'f7625f314ff39396989c91880b8565d22b448e7760fc9e5f61bc661b5c234077',
    'bf1ecf4f693d0c409d145aefb36dd7db7f662e2843c72dfaba84e24380ef2870']],
  // Unzipper's writable finish event can precede its last ZIP entry; native iteration waits for entries.
  transform: source => source.replace('for await (const entry of iterateStream(zip)) {',
    'for await (const entry of zip) {'),
};

function patchPackage(directory, { name, version, files, transform }, { checkOnly = false } = {}) {
  const root = fs.realpathSync(directory);
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  if (manifest.name !== name || manifest.version !== version) {
    throw new Error(`Unsupported ${name} version; review the security patch before updating`);
  }

  // Preflight every file before writing; unexpected package contents fail closed.
  const changes = files.flatMap(([relative, beforeHash, afterHash]) => {
    const file = path.join(root, relative);
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > 128 * 1024 || fs.realpathSync(file) !== file) {
      throw new Error(`Unsafe ${name} security-patch target: ${relative}`);
    }
    const source = fs.readFileSync(file, 'utf8');
    if (digest(source) === afterHash) return [];
    if (digest(source) !== beforeHash) throw new Error(`Unexpected ${name} contents: ${relative}`);
    const patched = transform(source);
    if (digest(patched) !== afterHash) throw new Error(`${name} patch verification failed: ${relative}`);
    return [{ file, patched }];
  });
  if (checkOnly && changes.length) {
    throw new Error(`${name} security patch missing; run backend npm ci with lifecycle scripts enabled`);
  }
  for (const { file, patched } of changes) fs.writeFileSync(file, patched);
  return changes.length;
}

function patchUnzipperPackage(directory, options) {
  return patchPackage(directory, unzipperSpec, options);
}

function patchExceljsPackage(directory, options) {
  return patchPackage(directory, exceljsSpec, options);
}

function installedDirectory(name) {
  const directory = path.dirname(require.resolve(`${name}/package.json`, {
    paths: [path.dirname(require.resolve('exceljs'))],
  }));
  const modules = fs.realpathSync(path.join(__dirname, '..', 'node_modules'));
  if (!fs.realpathSync(directory).startsWith(modules + path.sep)) {
    throw new Error(`${name} must resolve inside this application node_modules directory`);
  }
  return directory;
}

function verifyInstalledDependencies() {
  patchUnzipperPackage(installedDirectory('unzipper'), { checkOnly: true });
  patchExceljsPackage(installedDirectory('exceljs'), { checkOnly: true });
}

if (require.main === module) {
  const count = patchUnzipperPackage(installedDirectory('unzipper'));
  const compatibilityCount = patchExceljsPackage(installedDirectory('exceljs'));
  console.log(`Unzipper containment and ExcelJS compatibility verified (${count + compatibilityCount} files patched)`);
}

module.exports = { patchUnzipperPackage, patchExceljsPackage, verifyInstalledDependencies };
