export type JsonObject = Record<string, unknown>;

export const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function parseJson(text: string, from: string): unknown {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`${from} did not answer with JSON.`, { cause: error });
  }
}

export const textOf = (raw: unknown, fallback = ''): string =>
  typeof raw === 'string' && raw !== '' ? raw : fallback;
