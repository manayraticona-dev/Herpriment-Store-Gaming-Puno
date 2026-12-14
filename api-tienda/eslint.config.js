// QUÉ HACE: reglas del linter (ARQ-02).
const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  js.configs.recommended,
  {
    languageOptions: { sourceType: 'commonjs', globals: { ...globals.node } },
    rules: {
      complexity: ['warn', 10],
      'max-depth': ['warn', 3],
      eqeqeq: 'error',
    },
  },
];
