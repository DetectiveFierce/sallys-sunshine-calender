import path from 'node:path'
import { fileURLToPath } from 'node:url'
import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export default tseslint.config(
  {
    // Resolve file/ignore patterns from the project root, not tooling/.
    basePath: rootDir,
  },
  {
    ignores: [
      'dist',
      'coverage',
      'playwright-report',
      'test-results',
      'firebase/emulator-data',
      'node_modules',
    ],
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'separate-type-imports' },
      ],
      // React Hook Form watch() is intentional; compiler skip is expected.
      'react-hooks/incompatible-library': 'off',
    },
  },
)
