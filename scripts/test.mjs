import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

if (process.argv.slice(2).some((arg) => arg !== '--run')) {
  throw new Error('Usage: npm test -- --run');
}

const files = readdirSync('src', { recursive: true })
  .filter((file) => file.endsWith('.test.mjs'))
  .sort()
  .map((file) => `src/${file}`);
const result = spawnSync(process.execPath, ['--experimental-strip-types', '--test', ...files], {
  stdio: 'inherit',
});
process.exitCode = result.status ?? 1;
