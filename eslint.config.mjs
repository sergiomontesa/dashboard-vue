/**
 * ESLint Flat Config (ESLint 9) - dashboard-vue
 * Migrado a “conjuntos oficiales” (config sets) y organizado en capas
 * para reducir coste de performance en TypeScript type‑checking.
 *
 * Stack: Vue 3 + TypeScript + Tailwind + Vite + Prettier
 */

import js from '@eslint/js';
import vuePlugin from 'eslint-plugin-vue';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import vueParser from 'vue-eslint-parser';
import importPlugin from 'eslint-plugin-import';
import unicornPlugin from 'eslint-plugin-unicorn';
import eslintCommentsPlugin from 'eslint-plugin-eslint-comments';
import prettierPlugin from 'eslint-plugin-prettier';

/* ---------------------------------- Constantes ---------------------------------- */
const OFF = 'off';
const WARN = 'warn';
const ERROR = 'error';

const TYPE_AWARE_TS_PROJECT = './tsconfig.json'; // Cambia a ./tsconfig.eslint.json si generas uno específico.

const ignores = [
  'dist',
  'node_modules',
  'coverage',
  '*.d.ts',              // Se tratarán con override propio más abajo
  '*.config.js',
  '*.config.cjs',
  '*.config.mjs',
  '*.config.mts',
  '*.config.ts',
];

/* ------------------------------------------------------------------------------
 * 1. Ignorados globales
 * ------------------------------------------------------------------------------ */
const ignoreConfig = { ignores };

/* ------------------------------------------------------------------------------
 * 2. Base JS (eslint:recommended)
 *    Se aplica universalmente antes de capas más específicas.
 * ------------------------------------------------------------------------------ */
const baseJsConfig = {
  files: ['**/*.{js,mjs,cjs,ts,vue}'],
  languageOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
  rules: {
    ...js.configs.recommended.rules,
  },
};

/* ------------------------------------------------------------------------------
 * 3. Capa TYPE-AWARE (código de aplicación)
 *    - Usa parser de Vue + parser TS interno.
 *    - Aplica conjuntos estrictos oficiales de @typescript-eslint.
 *    - Añade reglas Vue recomendadas (flat/vue3-recommended).
 * ------------------------------------------------------------------------------ */
const typeAwareAppConfig = {
  files: ['src/**/*.{ts,vue}'],
  languageOptions: {
    parser: vueParser,
    parserOptions: {
      parser: tsParser,
      project: TYPE_AWARE_TS_PROJECT,
      tsconfigRootDir: process.cwd(),
      extraFileExtensions: ['.vue'],
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
  },
  plugins: {
    '@typescript-eslint': tsPlugin,
    vue: vuePlugin,
    import: importPlugin,
    unicorn: unicornPlugin,
    'eslint-comments': eslintCommentsPlugin,
    prettier: prettierPlugin,
  },
  rules: {
    // Conjuntos oficiales TS estrictos (type-aware)
    ...(tsPlugin.configs['strict-type-checked']?.rules ?? {}),
    ...(tsPlugin.configs['stylistic-type-checked']?.rules ?? {}),
    // Vue recomendado (flat)
    ...(vuePlugin.configs['flat/vue3-recommended']?.rules ?? {}),

    /* --- Ajustes / Overrides sobre los sets oficiales --- */

    // Prettier (formato) como error
    'prettier/prettier': [
      ERROR,
      {
        singleQuote: true,
        semi: true,
        printWidth: 100,
        trailingComma: 'all',
        arrowParens: 'always',
        bracketSpacing: true,
      },
    ],

    /* JavaScript / generales */
    'no-console': [WARN, { allow: ['warn', 'error', 'info', 'groupCollapsed', 'groupEnd', 'table'] }],
    'no-debugger': ERROR,
    'no-alert': WARN,
    eqeqeq: [ERROR, 'always', { null: 'ignore' }],
    'prefer-const': [ERROR, { destructuring: 'all' }],
    'no-param-reassign': [
      ERROR,
      { props: true, ignorePropertyModificationsFor: ['state', 'acc', 'draft'] },
    ],
    'no-void': [WARN, { allowAsStatement: true }],

    /* Comentarios */
    'eslint-comments/disable-enable-pair': OFF,
    'eslint-comments/no-unused-disable': ERROR,

    /* Import organization */
    'import/first': ERROR,
    'import/no-unresolved': ERROR,
    'import/no-duplicates': ERROR,
    'import/newline-after-import': [ERROR, { count: 1 }],
    'import/no-mutable-exports': ERROR,
    'import/no-default-export': OFF, // Permitimos default export para componentes Vue
    'import/order': [
      ERROR,
      {
        groups: ['builtin', 'external', 'internal', ['parent', 'sibling', 'index'], 'object', 'type'],
        pathGroups: [
          { pattern: 'vue', group: 'external', position: 'before' },
          { pattern: '@/**', group: 'internal' },
        ],
        pathGroupsExcludedImportTypes: ['vue'],
        alphabetize: { order: 'asc', caseInsensitive: true },
        'newlines-between': 'always',
      },
    ],

    /* TypeScript refinements */
    '@typescript-eslint/no-unused-vars': [
      ERROR,
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
    ],
    '@typescript-eslint/consistent-type-imports': [
      ERROR,
      { prefer: 'type-imports', disallowTypeAnnotations: false, fixStyle: 'separate-type-imports' },
    ],
    '@typescript-eslint/prefer-nullish-coalescing': [
      WARN,
      { ignoreConditionalTests: true, ignoreTernaryTests: true, ignoreMixedLogicalExpressions: true },
    ],
    '@typescript-eslint/no-misused-promises': [ERROR, { checksVoidReturn: { arguments: false } }],
    '@typescript-eslint/no-floating-promises': [ERROR, { ignoreVoid: true, ignoreIIFE: true }],
    '@typescript-eslint/consistent-type-definitions': [ERROR, 'interface'],
    '@typescript-eslint/no-extraneous-class': OFF,
    '@typescript-eslint/no-inferrable-types': OFF,
    '@typescript-eslint/ban-ts-comment': [
      WARN,
      { 'ts-ignore': 'allow-with-description', minimumDescriptionLength: 5 },
    ],

    /* Vue */
    'vue/multi-word-component-names': OFF,
    'vue/no-v-html': OFF,
    'vue/attribute-hyphenation': [WARN, 'always'],
    'vue/html-self-closing': [
      WARN,
      {
        html: { void: 'never', normal: 'always', component: 'always' },
      },
    ],
    'vue/max-attributes-per-line': [
      WARN,
      { singleline: 4, multiline: { max: 1, allowFirstLine: false } },
    ],
    'vue/no-mutating-props': ERROR,
    'vue/no-unused-properties': [
      WARN,
      { groups: ['props', 'data', 'computed', 'methods', 'setup'], ignorePublicMembers: true },
    ],
    'vue/padding-line-between-blocks': [WARN, 'always'],
    'vue/script-setup-uses-vars': ERROR,
    'vue/no-useless-template-attributes': WARN,

    /* Unicorn (buenas prácticas) */
    'unicorn/filename-case': [
      WARN,
      {
        cases: { camelCase: true, pascalCase: true, kebabCase: true },
        ignore: ['^App.vue$', '^index.ts$'],
      },
    ],
    'unicorn/prefer-top-level-await': OFF,
    'unicorn/no-null': OFF,
    'unicorn/prevent-abbreviations': [
      WARN,
      {
        ignore: [/\benv\b/i, /\bprops\b/i, /\bargs\b/i, /\bparams?\b/i, /\bctx\b/i],
        replacements: {
          env: false,
          props: false,
          args: false,
          params: false,
          ctx: false,
        },
      },
    ],
    'unicorn/explicit-length-check': OFF,
    'unicorn/no-array-callback-reference': OFF,
    'unicorn/no-useless-undefined': OFF,
  },
  settings: {
    'import/extensions': ['.js', '.mjs', '.cjs', '.ts', '.vue'],
    'import/resolver': {
      typescript: { project: TYPE_AWARE_TS_PROJECT },
      node: { extensions: ['.js', '.mjs', '.cjs', '.ts', '.vue', '.json'] },
    },
  },
};

/* ------------------------------------------------------------------------------
 * 4. Capa NO type-aware (tests, tooling, config) – rápido.
 *    Usa parser TS sin 'project' (sin type checking) para reducir coste.
 * ------------------------------------------------------------------------------ */
const fastTsConfig = {
  files: [
    '**/*.config.*',
    'vite.config.*',
    'postcss.config.*',
    'tailwind.config.*',
    '**/__tests__/**/*.{ts,js}',
    '**/*.{spec,test}.{ts,js}',
  ],
  languageOptions: {
    parser: vueParser,
    parserOptions: {
      parser: tsParser,
      ecmaVersion: 'latest',
      sourceType: 'module',
      extraFileExtensions: ['.vue'],
      // Omitimos project -> sin type info
    },
  },
  plugins: {
    '@typescript-eslint': tsPlugin,
    vue: vuePlugin,
    import: importPlugin,
    prettier: prettierPlugin,
  },
  rules: {
    ...(tsPlugin.configs.recommended?.rules ?? {}), // versión “ligera” sin type info
    ...(vuePlugin.configs['flat/vue3-recommended']?.rules ?? {}),

    // Distensiones y overrides
    '@typescript-eslint/no-floating-promises': OFF,
    '@typescript-eslint/no-misused-promises': OFF,
    'no-console': OFF,
    'prettier/prettier': 'error',
  },
};

/* ------------------------------------------------------------------------------
 * 5. Overrides adicionales específicos
 * ------------------------------------------------------------------------------ */
const dtsFiles = {
  files: ['**/*.d.ts'],
  rules: {
    'import/no-duplicates': OFF,
    '@typescript-eslint/triple-slash-reference': OFF,
  },
};

const testsOverrides = {
  files: ['**/__tests__/**/*', '**/*.{spec,test}.{ts,js,vue}'],
  rules: {
    'no-console': OFF,
    '@typescript-eslint/no-explicit-any': OFF,
  },
};

/* ------------------------------------------------------------------------------
 * Export final
 * ------------------------------------------------------------------------------ */
export default [
  ignoreConfig,
  baseJsConfig,
  typeAwareAppConfig,
  fastTsConfig,
  dtsFiles,
  testsOverrides,
];

/**
 * Notas finales:
 *  - Puedes ejecutar sólo la capa rápida en CI preliminar apuntando a rutas específicas.
 *  - Para optimizar aún más, crea un tsconfig.eslint.json con únicamente "src" incluido.
 *  - Si añades nuevos alias en tsconfig, recuerda ajustar 'import/resolver'.
 */
