export const say = (text: string): void => void process.stderr.write(`${text}\n`);

export const reasonOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);
