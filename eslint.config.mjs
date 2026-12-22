import { dirname } from 'path';
import { fileURLToPath } from 'url';
import { FlatCompat } from '@eslint/eslintrc';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  { ignores: ['.next/**', 'node_modules/**', 'public/**', 'scripts/**', 'next.config.mjs'] },
  ...compat.extends('next/core-web-vitals').map((entry) => ({
    ...entry,
    files: ['**/*.{js,jsx}'],
  })),
  {
    files: ['**/*.{js,jsx}'],
    rules: {
      'react/no-unescaped-entities': 'off',
      '@next/next/no-img-element': 'off',
    },
  },
];

export default eslintConfig;
