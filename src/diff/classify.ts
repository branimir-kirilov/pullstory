import type { FileKind } from '../shared/types.ts';

const GENERATED = [
  /(^|\/)(package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|go\.sum|bun\.lockb?)$/,
  /\.lock$/,
  /(^|\/)(node_modules|vendor|dist|__generated__|generated)\//,
  /\.(generated|gen|pb|min)\.\w+$/,
  /\.(map|svg)$/,
];

const TESTS = [
  /(^|\/)(tests?|__tests__|__mocks__|__snapshots__|e2e|spec|fixtures|testdata)\//i,
  /[._-](spec|test|e2e|e2e-spec|mock|stories)\.\w+$/i,
  /(^|\/)test_[^/]+\.py$/,
  /\.snap$/,
];

const BUILD_FILES = [
  /(^|\/)CMakeLists\.txt$/i,
  /(^|\/)[^/]*(requirements|constraints)[^/]*\.txt$/i,
  /(^|\/)requirements\/[^/]+\.txt$/i,
];

const DOCS = [/\.(md|mdx|rst|adoc|txt)$/i, /(^|\/)(LICENSE|CHANGELOG)$/];

const matches = (patterns: readonly RegExp[], path: string): boolean =>
  patterns.some((pattern) => pattern.test(path));

export function classify(path: string): FileKind {
  if (matches(GENERATED, path)) return 'generated';
  if (matches(TESTS, path)) return 'tests';
  if (matches(BUILD_FILES, path)) return 'code';
  if (matches(DOCS, path)) return 'docs';
  return 'code';
}
