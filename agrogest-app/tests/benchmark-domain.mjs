// Synthetic Node benchmark, not mobile/production performance. No network or database writes.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { workspaceFixture, today } from './fixtures/workspace.mjs';

const ref = process.argv[2] ?? '698aa64';
const cwd = fileURLToPath(new URL('../../', import.meta.url));
const prefix = 'agrogest-app/apps/mobile/src/domain/';
const directory = await mkdtemp(join(tmpdir(), 'agrogest-benchmark-'));
const baselineUrl = pathToFileURL(directory).href + '/';
const hook = registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.startsWith(baselineUrl) && specifier.startsWith('./') && !specifier.endsWith('.ts')) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

try {
  const paths = execFileSync('git', ['ls-tree', '-r', '--name-only', ref, '--', prefix], { cwd, encoding: 'utf8' }).trim().split('\n');
  await mkdir(join(directory, 'domain'));
  await Promise.all(paths.filter((p) => p.endsWith('.ts')).map(async (path) => {
    const source = execFileSync('git', ['show', `${ref}:${path}`], { cwd, encoding: 'utf8' });
    await writeFile(join(directory, 'domain', path.slice(prefix.length)), source);
  }));
  const load = async (base) => Object.fromEntries(await Promise.all(['finance', 'stock', 'lot-metrics', 'format'].map(async (name) => [name, await import(new URL(`domain/${name}.ts`, base))])));
  const before = await load(baselineUrl);
  const after = await load(new URL('../apps/mobile/src/', import.meta.url));
  const snapshot = workspaceFixture(200, 30);
  const { lots, entries, payments, farms, supplies } = snapshot;
  const scenarios = [
    ['installments',
      () => before.finance.installmentViews(entries, payments, today),
      () => after.finance.installmentViews(entries, payments, today)],
    ['stock costs', () => before.stock.costEntries(entries), () => after.stock.costEntries(entries)],
    ['stock positions',
      () => before.stock.stockPositions(supplies, entries, ['f1', 'f2'], today),
      () => after.stock.stockPositions(supplies, entries, ['f1', 'f2'], today)],
    ['lot summaries (3 reads)',
      () => Array.from({ length: 3 }, () => lots.map((lot) => before['lot-metrics'].summarizeLot(lot, entries, farms.find((f) => f.id === lot.farmId).pastureRentCents, today))),
      () => {
        const summarize = after['lot-metrics'].createLotSummarizer(lots, entries, farms, today);
        return Array.from({ length: 3 }, () => lots.map((lot) => summarize(lot.id)));
      }],
    ['format 1000 numbers',
      () => Array.from({ length: 1000 }, (_, i) => before.format.formatNumber(i * 123.456, i % 4)),
      () => Array.from({ length: 1000 }, (_, i) => after.format.formatNumber(i * 123.456, i % 4))],
  ];
  function medianMs(run) {
    for (let i = 0; i < 3; i++) run();
    const samples = Array.from({ length: 9 }, () => {
      const start = performance.now();
      run();
      return performance.now() - start;
    }).sort((a, b) => a - b);
    return samples[4];
  }
  console.log(`Baseline: ${ref}; ${lots.length} lots; ${supplies.length} supplies; ${entries.length} entries; ${payments.length} payments.`);
  const rows = scenarios.map(([scenario, previous, current]) => {
    assert.deepEqual(current(), previous(), scenario);
    const beforeMs = medianMs(previous);
    const afterMs = medianMs(current);
    return { scenario, beforeMs: beforeMs.toFixed(3), afterMs: afterMs.toFixed(3), reduction: `${((1 - afterMs / beforeMs) * 100).toFixed(1)}%` };
  });
  console.table(rows);
} finally {
  hook.deregister();
  assert.equal(dirname(resolve(directory)), resolve(tmpdir()));
  assert.ok(basename(directory).startsWith('agrogest-benchmark-'));
  await rm(directory, { recursive: true, force: true });
}
