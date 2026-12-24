import { configs, extensions, plugins } from 'eslint-config-airbnb-extended';
import vue from 'eslint-plugin-vue';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import fewComments from './eslint-rules/few-comments.js';

const sources = ['**/*.{js,ts,vue}'];

const withVue = (config) => (
  config.files ? { ...config, files: [...config.files, '**/*.vue'] } : config
);

export default [
  { ignores: ['dist', 'coverage', 'reports', 'test-results', 'playwright-report', '.stryker-tmp'] },
  ...[
    plugins.stylistic,
    plugins.importX,
    plugins.typescriptEslint,
    ...configs.base.recommended,
    ...configs.base.typescript,
    ...extensions.base.typescript,
  ].map(withVue),
  ...vue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser, extraFileExtensions: ['.vue'] } },
  },
  {
    files: sources,
    plugins: { local: { rules: { 'few-comments': fewComments } } },
    languageOptions: { globals: globals.browser },
    rules: {
      'local/few-comments': ['error', { max: 2 }],
      'no-inline-comments': 'error',
      'no-warning-comments': 'error',
      '@stylistic/max-len': ['error', {
        code: 100,
        ignoreUrls: true,
        ignoreRegExpLiterals: true,
        ignoreStrings: true,
        ignoreTemplateLiterals: true,
      }],
    },
  },
  {
    files: ['tests/**', '*.config.{js,ts}'],
    rules: {
      'import-x/extensions': 'off',
      'import-x/no-extraneous-dependencies': 'off',
      'import-x/prefer-default-export': 'off',
    },
  },
];
