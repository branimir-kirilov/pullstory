import { tmpdir } from 'node:os';
import { isObject, parseJson } from '../shared/json.ts';
import { run } from '../shared/run.ts';

export interface ClaudeUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface ClaudeRequest {
  prompt: string;
  schema: object;
  input: string;
  model: string;
}

export interface ClaudeAnswer {
  answer: unknown;
  models: string[];
  usage: ClaudeUsage;
}

const TEN_MINUTES = 600_000;

export const argumentsFor = ({
  prompt,
  schema,
  model,
}: ClaudeRequest): string[] => [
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
  prompt,
  '--json-schema',
  JSON.stringify(schema),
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

export function readClaudeAnswer(output: string): ClaudeAnswer {
  const parsed = parseJson(output, 'Claude Code');
  const events: unknown[] = Array.isArray(parsed) ? parsed : [parsed];
  const result = events.filter(isObject).find(({ type }) => type === 'result');
  if (!result) throw new Error('Claude Code gave no result.');
  if (result.is_error || !isObject(result.structured_output)) {
    throw new Error(
      `Claude Code gave no usable answer: ${String(result.result ?? result.subtype).slice(0, 500)}`,
    );
  }
  return {
    answer: result.structured_output,
    models: isObject(result.modelUsage) ? Object.keys(result.modelUsage) : [],
    usage: usageOf(result.usage),
  };
}

export async function askClaude(
  request: ClaudeRequest,
): Promise<ClaudeAnswer> {
  return readClaudeAnswer(
    await run('claude', argumentsFor(request), {
      input: request.input,
      cwd: tmpdir(),
      timeLimit: TEN_MINUTES,
    }),
  );
}
