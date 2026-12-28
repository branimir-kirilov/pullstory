import { isObject } from './json.ts';
import type { Snippet, TourPayload } from './tour-payload.ts';

export interface Question {
  part: number;
  text: string;
}

export interface ReviewRequest {
  message: string;
  questions: Question[];
}

export interface GitHubReview {
  commit_id: string;
  event: 'COMMENT';
  body: string;
  comments: { path: string; line: number; side: 'RIGHT'; body: string }[];
}

export interface PostedReview {
  url: string;
}

const MAX_LENGTH = 60_000;

export function commentLine({ blocks }: Snippet): number | null {
  const lines = blocks.flat().filter(({ newLine }) => newLine !== null);
  const line = lines.find(({ kind }) => kind === 'added') ?? lines[0];
  return line?.newLine ?? null;
}

function readText(raw: unknown): string {
  if (typeof raw !== 'string') throw new Error('A text is missing.');
  const text = raw.trim();
  if (text.length > MAX_LENGTH) throw new Error('A text is too long.');
  return text;
}

function readQuestion(raw: unknown, partCount: number): Question {
  if (!isObject(raw)) throw new Error('A question is not readable.');
  const part = Number(raw.part);
  if (!Number.isInteger(part) || part < 0 || part >= partCount) {
    throw new Error('A question belongs to no part.');
  }
  const text = readText(raw.text);
  if (!text) throw new Error('A question is empty.');
  return { part, text };
}

export function readReviewRequest(
  raw: unknown,
  { parts }: TourPayload,
): ReviewRequest {
  if (!isObject(raw) || !Array.isArray(raw.questions)) {
    throw new Error('The review is not readable.');
  }
  const message = readText(raw.message);
  const questions = raw.questions.map((question) =>
    readQuestion(question, parts.length),
  );
  if (!message && questions.length === 0) throw new Error('The review is empty.');
  return { message, questions };
}

export function toGitHubReview(
  { pullRequest, parts }: TourPayload,
  { message, questions }: ReviewRequest,
): GitHubReview {
  const comments = questions.map(({ part, text }) => {
    const keyCode = parts[part]?.keyCode;
    const line = keyCode ? commentLine(keyCode) : null;
    if (!keyCode || line === null) throw new Error('A question has no line.');
    return { path: keyCode.file, line, side: 'RIGHT' as const, body: text };
  });
  return {
    commit_id: pullRequest.headSha,
    event: 'COMMENT',
    body: message,
    comments,
  };
}
