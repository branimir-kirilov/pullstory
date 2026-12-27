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

export interface QuickCheck {
  question: string;
  options: string[];
  answer: number;
  why: string;
}

export interface TourPart {
  title: string;
  before?: string;
  now: string;
  keyCode: KeyCode;
  code: CodeRef[];
  check?: QuickCheck;
}

export interface Tour {
  summary: string;
  parts: TourPart[];
  tryByHand: string;
}
