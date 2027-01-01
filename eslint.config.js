import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier/flat';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const functionsOnlySyntax = [
  {
    selector:
      ':matches(Program, ExportNamedDeclaration) > VariableDeclaration > VariableDeclarator > ArrowFunctionExpression',
    message: 'Module logic and utils use `function name() {}`.',
  },
];

export default defineConfig([
  globalIgnores(['**/node_modules', 'coverage', 'dist', 'docs', '.superpowers', 'playground']),
  {
    files: ['**/*.ts'],
    extends: [js.configs.recommended, tseslint.configs.strictTypeChecked],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.node,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { '@stylistic': stylistic },
    rules: {
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { ignoreRestSiblings: true, argsIgnorePattern: '^_' },
      ],
      'max-lines': ['error', { max: 150, skipBlankLines: true, skipComments: true }],
      '@stylistic/padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: '*', next: 'return' },
      ],
      'id-length': [
        'error',
        { min: 2, exceptions: ['i', 'j', 'x', 'y', 'a', 'b', '_'], properties: 'never' },
      ],
      'no-restricted-syntax': ['error', ...functionsOnlySyntax],
    },
  },
  {
    files: ['**/*.test.ts'],
    rules: { 'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }] },
  },
  {
    // Not *.utils.test.ts: the glob needs the file to end in .utils.ts.
    files: ['**/*.utils.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...functionsOnlySyntax,
        {
          selector:
            'Program > VariableDeclaration, Program > ExportNamedDeclaration > VariableDeclaration',
          message: '`.utils.ts` holds functions only: constants go in `consts/` or `config/`.',
        },
      ],
    },
  },
  { files: ['**/*.js'], extends: [js.configs.recommended] },
  prettier,
  {
    // eslint-config-prettier turns these off; both are Prettier-compatible, so re-enable them last.
    files: ['**/*.ts'],
    plugins: { '@stylistic': stylistic },
    rules: {
      curly: ['error', 'all'],
      '@stylistic/curly-newline': ['error', 'always'],
      '@stylistic/brace-style': ['error', '1tbs'],
    },
  },
]);
