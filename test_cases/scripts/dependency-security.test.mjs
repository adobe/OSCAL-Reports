// Concept: Mukesh Kesharwani
// Contact: mukesh.kesharwani@adobe.com
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, symlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { URL } from 'node:url';
import test from 'node:test';

const require = createRequire(new URL('../../backend/package.json', import.meta.url));
const ExcelJS = require('exceljs');
const JSZip = require('jszip');
const unzipper = require('unzipper');

function scratch(t) {
  const directory = mkdtempSync(path.join(tmpdir(), 'oscal-dependency-security-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

// Reverting either upstream containment guard must make these regressions fail.
for (const api of ['Extract', 'Open']) {
  for (const entry of ['../dest-evil/escaped.txt', '..\\dest-evil\\escaped.txt', 'nested/allowed.txt']) {
    test(`${api} confines ZIP entry ${JSON.stringify(entry)} to its destination`, { timeout: 10000 }, async (t) => {
      const base = scratch(t);
      const destination = path.join(base, 'dest');
      mkdirSync(destination);
      const zip = new JSZip();
      zip.file(entry, 'fixture content', { createFolders: false });
      const buffer = await zip.generateAsync({ type: 'nodebuffer' });

      if (api === 'Extract') {
        await Readable.from([buffer]).pipe(unzipper.Extract({ path: destination })).promise();
      } else {
        await (await unzipper.Open.buffer(buffer)).extract({ path: destination });
      }

      assert.deepEqual(readdirSync(base), ['dest'], 'ZIP must not create a sibling destination');
      if (entry === 'nested/allowed.txt') {
        assert.equal(readFileSync(path.join(destination, entry), 'utf8'), 'fixture content');
      } else {
        assert.deepEqual(readdirSync(destination), [], 'rejected traversal must not create files');
      }
    });
  }
}

test('buffered Excel export/import preserves cells and styles', async () => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Controls');
  sheet.addRow(['ism-0001', 'line one\nline two']);
  sheet.getCell('A1').font = { bold: true };
  const restored = new ExcelJS.Workbook();
  await restored.xlsx.load(await workbook.xlsx.writeBuffer());
  assert.equal(restored.getWorksheet('Controls').getCell('A1').value, 'ism-0001');
  assert.equal(restored.getWorksheet('Controls').getCell('A1').font.bold, true);
  assert.equal(restored.getWorksheet('Controls').getCell('B1').value, 'line one\nline two');
});

test('streaming Excel archive writer and reader remain compatible', { timeout: 10000 }, async () => {
  const writer = new ExcelJS.stream.xlsx.WorkbookWriter({ useSharedStrings: true, useStyles: true });
  writer.addWorksheet('Controls').addRow(['ism-0001', 'effective']).commit();
  await writer.commit();
  const rows = [];
  const reader = new ExcelJS.stream.xlsx.WorkbookReader(Readable.from([writer.stream.read()]));
  for await (const worksheet of reader) {
    for await (const row of worksheet) rows.push([row.getCell(1).value, row.getCell(2).value]);
  }
  assert.deepEqual(rows, [['ism-0001', 'effective']]);
});

test('security patch refuses an unexpected unzipper version without writing files', (t) => {
  const directory = scratch(t);
  const manifest = path.join(directory, 'package.json');
  writeFileSync(manifest, '{"name":"unzipper","version":"99.0.0"}\n');
  const before = readFileSync(manifest);
  assert.throws(() => {
    const { patchUnzipperPackage } = require('./scripts/patch-unzipper.cjs');
    patchUnzipperPackage(directory);
  }, /Unsupported unzipper version/);
  assert.deepEqual(readFileSync(manifest), before);
});

const patchFiles = ['lib/extract.js', 'lib/Open/directory.js'];
const fileHashes = (directory) => patchFiles.map((file) =>
  createHash('sha256').update(readFileSync(path.join(directory, file))).digest('hex'));

function originalPackageFixture(t) {
  // The isolated launcher supplies verified published source as data, never as executable modules.
  const source = process.env.OSCAL_UNZIPPER_PATCH_FIXTURE_DIR || path.dirname(require.resolve('unzipper/package.json'));
  const directory = scratch(t);
  for (const relative of ['package.json', ...patchFiles]) {
    let content = readFileSync(path.join(source, relative), 'utf8');
    const indent = relative === 'lib/extract.js' ? '    ' : '            ';
    content = content.replace(
      `${indent}const rel = path.relative(opts.path, extractPath);\n` +
        `${indent}if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) {`,
      `${indent}if (extractPath.indexOf(opts.path) != 0) {`);
    if (relative === 'lib/Open/directory.js') {
      content = content.replace(
        String.raw`const extractPath = path.join(opts.path, entry.path.replace(/\\/g, '/'));`,
        'const extractPath = path.join(opts.path, entry.path);');
    }
    const target = path.join(directory, relative);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  return directory;
}

test('security patch rejects unpatched startup, applies the reviewed fix and is idempotent', (t) => {
  const { patchUnzipperPackage } = require('./scripts/patch-unzipper.cjs');
  const directory = originalPackageFixture(t);
  const before = fileHashes(directory);
  assert.throws(() => patchUnzipperPackage(directory, { checkOnly: true }), /security patch missing/);
  assert.deepEqual(fileHashes(directory), before);
  assert.equal(patchUnzipperPackage(directory), 2);
  assert.deepEqual(fileHashes(directory), [
    '45894edaa4fb188ed5696501f4618f7187fa3cd4d35ffc79a0987c5132954a02',
    '47c63bcd159d1facc02375aec9916bfee1a3ebfd3ae5338e10f6db2846a16645',
  ]);
  assert.equal(patchUnzipperPackage(directory), 0);
  assert.equal(patchUnzipperPackage(directory, { checkOnly: true }), 0);
});

test('security patch checks both original hashes before modifying either file', (t) => {
  const { patchUnzipperPackage } = require('./scripts/patch-unzipper.cjs');
  const directory = originalPackageFixture(t);
  const altered = path.join(directory, patchFiles[1]);
  writeFileSync(altered, readFileSync(altered, 'utf8') + '\n// unexpected contents\n');
  const before = fileHashes(directory);
  assert.throws(() => patchUnzipperPackage(directory), /Unexpected unzipper contents/);
  assert.deepEqual(fileHashes(directory), before);
});

test('security patch refuses symlinked files without modifying the link target', (t) => {
  const { patchUnzipperPackage } = require('./scripts/patch-unzipper.cjs');
  const directory = originalPackageFixture(t);
  const victim = path.join(scratch(t), 'untouched.txt');
  writeFileSync(victim, 'must remain unchanged');
  const target = path.join(directory, patchFiles[1]);
  rmSync(target);
  symlinkSync(victim, target);
  assert.throws(() => patchUnzipperPackage(directory), /Unsafe unzipper security-patch target/);
  assert.equal(readFileSync(victim, 'utf8'), 'must remain unchanged');
});

test('ExcelJS ZIP iteration compatibility patch is verified, idempotent and fails closed', (t) => {
  const { patchExceljsPackage } = require('./scripts/patch-unzipper.cjs');
  const directory = scratch(t);
  const relative = 'lib/stream/xlsx/workbook-reader.js';
  const source = readFileSync(path.join(path.dirname(require.resolve('exceljs/package.json')), relative), 'utf8')
    .replace('for await (const entry of zip) {', 'for await (const entry of iterateStream(zip)) {');
  const target = path.join(directory, relative);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(path.join(directory, 'package.json'), '{"name":"exceljs","version":"4.4.0"}\n');
  writeFileSync(target, source);
  assert.throws(() => patchExceljsPackage(directory, { checkOnly: true }), /security patch missing/);
  assert.equal(patchExceljsPackage(directory), 1);
  assert.equal(patchExceljsPackage(directory), 0);
  assert.equal(patchExceljsPackage(directory, { checkOnly: true }), 0);
  const altered = readFileSync(target, 'utf8') + '\n// unexpected contents\n';
  writeFileSync(target, altered);
  assert.throws(() => patchExceljsPackage(directory), /Unexpected exceljs contents/);
  assert.equal(readFileSync(target, 'utf8'), altered);
});
