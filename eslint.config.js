import ts from 'typescript-eslint'
export default [
  { ignores: ['**/dist/**', '**/node_modules/**'] },
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: { parser: ts.parser },
    plugins: { '@typescript-eslint': ts.plugin },
    rules: {
      'no-debugger': 'error',
      'no-eval': 'error',
      'no-duplicate-case': 'error',
      'no-constant-condition': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { args: 'none' }],
    },
  },
]
