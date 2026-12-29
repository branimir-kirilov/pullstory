import { spawn } from 'node:child_process';

interface RunOptions {
  input?: string;
  cwd?: string;
  timeLimit?: number;
}

const TWO_MINUTES = 120_000;

const isMissing = (error: Error): boolean =>
  'code' in error && error.code === 'ENOENT';

export function run(
  command: string,
  args: readonly string[],
  { input = '', cwd, timeLimit = TWO_MINUTES }: RunOptions = {},
): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, timeout: timeLimit });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    child.stdout.on('data', (chunk: Buffer) => out.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => err.push(chunk));
    child.stdin.on('error', (error) => err.push(Buffer.from(error.message)));
    child.on('error', (error) =>
      reject(
        isMissing(error)
          ? new Error(`"${command}" is not installed or not on your PATH.`)
          : error,
      ),
    );
    child.on('close', (code) => {
      const stdout = Buffer.concat(out).toString('utf8');
      if (code === 0) return resolve(stdout);
      if (child.killed) return reject(new Error(`"${command}" took too long.`));
      const reason = Buffer.concat(err).toString('utf8').trim() || stdout.trim();
      reject(new Error(`"${command}" failed: ${reason.slice(0, 1000)}`));
    });
    child.stdin.end(input);
  });
}
