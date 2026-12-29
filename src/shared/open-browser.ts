import { run } from './run.ts';

const COMMANDS: Partial<Record<NodeJS.Platform, [string, ...string[]]>> = {
  darwin: ['open'],
  win32: ['rundll32', 'url.dll,FileProtocolHandler'],
};

export async function openBrowser(url: string): Promise<void> {
  const [command, ...args] = COMMANDS[process.platform] ?? ['xdg-open'];
  await run(command, [...args, url], { timeLimit: 0 });
}
