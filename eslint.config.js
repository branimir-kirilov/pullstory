import solid from 'eslint-plugin-solid/configs/typescript';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['dist', 'eslint.config.js']),
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/require-await': 'off',
      '@typescript-eslint/no-floating-promises': [
        'error',
        {
          allowForKnownSafeCalls: [
            { from: 'package', name: 'test', package: 'node:test' },
          ],
        },
      ],
    },
  },
  { files: ['page/**/*.{ts,tsx}'], ...solid },
  {
    files: ['page/**/*.{ts,tsx}'],
    rules: {
      'solid/reactivity': 'off',
      'solid/components-return-once': 'off',
    },
  },
  { files: ['page/shared/icons.tsx'], rules: { 'solid/no-innerhtml': 'off' } },
);
