export interface LineRange {
  from: number;
  to: number;
}

export interface KeyCode {
  file: string;
  lines: LineRange;
}

export interface CodeRef {
  file: string;
  lines?: LineRange;
}

export interface QuizCheck {
  kind: 'quiz';
  question: string;
  options: string[];
  answer: number;
  why: string;
}

export interface FindLineCheck {
  kind: 'find-line';
  question: string;
  code: KeyCode;
  answer: number;
  why: string;
}

export type Check = QuizCheck | FindLineCheck;

export interface TourPart {
  title: string;
  before?: string;
  now: string;
  keyCode: KeyCode;
  code: CodeRef[];
  check?: Check;
}

export interface Tour {
  title: string;
  summary: string;
  parts: TourPart[];
  tryByHand: string;
}
