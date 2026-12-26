// Offline only: validate JSON and optionally write review artifacts. Never execute SQL.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { compileBundle } from './content-import.mjs';
const args = process.argv.slice(2);
if (!args.length || args.includes('--help')) {
  console.log('Usage: node scripts/prepare-content-import.mjs <bundle.json> [--output <review.sql>] [--allow-published]');
  console.log('Without --output: validate only. With --output: SQL and an answer-free manifest; no network/database access.');
} else {
  const allowed = new Set(['--output', '--allow-published']);
  for (let i = 1; i < args.length; i++) {
    if (!allowed.has(args[i])) throw new Error('Unknown argument: ' + args[i]);
    if (args[i] === '--output' && (!args[++i] || args[i].startsWith('--'))) throw new Error('--output requires a file path');
  }
  const input = resolve(args[0]);
  const { sql, manifest } = compileBundle(JSON.parse(readFileSync(input, 'utf8')), { baseDirectory: dirname(input), allowPublished: args.includes('--allow-published') });
  if (args.includes('--output')) {
    const output = resolve(args[args.indexOf('--output') + 1]);
    if (output === input || output + '.manifest.json' === input) throw new Error('Output cannot overwrite the source bundle');
    writeFileSync(output, sql, { flag: 'wx' });
    writeFileSync(output + '.manifest.json', JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
  }
  console.log(JSON.stringify({ packageId: manifest.packageId, payloadSha256: manifest.payloadSha256, topics: manifest.topics.length, lessons: manifest.lessons.length, diagrams: manifest.diagrams.length, action: args.includes('--output') ? 'review artifacts written; no SQL executed' : 'validation only; no files or database changed' }, null, 2));
}
