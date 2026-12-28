import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const folder = mkdtempSync(join(tmpdir(), 'pullstory-watch-'));
const tour = join(folder, 'tour.json');

function runNode(args: readonly string[], env: NodeJS.ProcessEnv = {}): number {
  const { status } = spawnSync(process.execPath, args, {
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });
  return status ?? 1;
}

process.on('SIGINT', () => {});
try {
  const saved = runNode(['src/cli.ts', ...process.argv.slice(2), '--save', tour]);
  process.exitCode =
    saved === 0
      ? runNode(['node_modules/vite/bin/vite.js', '--open'], { PULLSTORY_TOUR: tour })
      : saved;
} finally {
  rmSync(folder, { recursive: true, force: true });
}
