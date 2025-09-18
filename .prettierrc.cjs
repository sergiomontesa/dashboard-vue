/**
 * Prettier configuration for dashboard-vue
 *
 * Aligned with ESLint (plugin:prettier/recommended).
 * Any formatting concerns should be handled here instead of custom ESLint stylistic rules.
 *
 * Run manually:
 *   npx prettier . --write
 *
 * Suggested package.json scripts:
 *   "format": "prettier . --write",
 *   "format:check": "prettier . --check"
 *
 * Notes:
 *  - printWidth 100 strikes balance between readability and avoiding excessive wrapping in Vue SFC templates.
 *  - trailingComma 'all' improves cleaner diffs.
 *  - endOfLine 'lf' normalizes line endings across platforms (Git can still auto-convert on checkout if configured).
 */
module.exports = {
  // Core style
  semi: true,
  singleQuote: true,
  printWidth: 100,
  tabWidth: 2,
  useTabs: false,
  trailingComma: 'all',
  bracketSpacing: true,
  arrowParens: 'always',
  jsxSingleQuote: false,

  // Vue / HTML
  vueIndentScriptAndStyle: false,
  htmlWhitespaceSensitivity: 'ignore',
  singleAttributePerLine: false,

  // Other
  quoteProps: 'as-needed',
  proseWrap: 'preserve',
  embeddedLanguageFormatting: 'auto',

  // EOL handling
  endOfLine: 'lf',

  // Overrides for specific file types
  overrides: [
    {
      files: ['*.yml', '*.yaml'],
      options: {
        singleQuote: false,
      },
    },
    {
      files: ['*.md'],
      options: {
        printWidth: 90,
        proseWrap: 'always',
      },
    },
    {
      files: ['*.json', '*.jsonc'],
      options: {
        trailingComma: 'none',
      },
    },
  ],
}
