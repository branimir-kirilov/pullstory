import { tmpdir } from 'node:os';
import { isObject, parseJson } from './json.ts';
import { PROMPT, STORY_SCHEMA } from './prompt.ts';
import { run } from './run.ts';

export interface ClaudeUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface ClaudeAnswer {
  story: unknown;
  usage: ClaudeUsage;
}

const argumentsFor = (model: string): string[] => [
  '--print',
  '--safe-mode',
  '--strict-mcp-config',
  '--no-session-persistence',
  '--tools',
  '',
  '--output-format',
  'json',
  '--model',
  model,
  '--system-prompt',
  PROMPT,
  '--json-schema',
  JSON.stringify(STORY_SCHEMA),
];

function usageOf(raw: unknown): ClaudeUsage {
  const usage = isObject(raw) ? raw : {};
  const count = (key: string): number => Number(usage[key] ?? 0);
  return {
    inputTokens:
      count('input_tokens') +
      count('cache_creation_input_tokens') +
      count('cache_read_input_tokens'),
    outputTokens: count('output_tokens'),
  };
}

export function readClaudeAnswer(answer: string): ClaudeAnswer {
  const parsed = parseJson(answer, 'Claude Code');
  const events: unknown[] = Array.isArray(parsed) ? parsed : [parsed];
  const result = events.filter(isObject).find(({ type }) => type === 'result');
  if (!result) throw new Error('Claude Code gave no result.');
  if (result.is_error || !isObject(result.structured_output)) {
    throw new Error(
      `Claude Code wrote no story: ${String(result.result ?? result.subtype).slice(0, 500)}`,
    );
  }
  return { story: result.structured_output, usage: usageOf(result.usage) };
}

export async function askClaude(
  input: string,
  model: string,
): Promise<ClaudeAnswer> {
  return readClaudeAnswer(
    await run('claude', argumentsFor(model), { input, cwd: tmpdir() }),
  );
}
