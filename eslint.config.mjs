const nodeGlobals = Object.fromEntries([
    'require', 'module', 'exports', '__dirname', '__filename', 'Buffer', 'console',
    'process', 'setTimeout', 'clearTimeout', 'setImmediate', 'URL', 'TextDecoder'
].map(name => [name, 'readonly']));

export default [
    { ignores: ['dist/**', 'node_modules/**', '.vscode-test/**'] },
    {
        files: ['**/*.js', '**/*.cjs', '**/*.mjs'],
        languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: nodeGlobals },
        rules: {
            'no-const-assign': 'error', 'no-this-before-super': 'error',
            'no-undef': 'error', 'no-unreachable': 'error',
            'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
            'constructor-super': 'error', 'valid-typeof': 'error', eqeqeq: 'error',
            indent: ['error', 4, { SwitchCase: 1 }],
            'brace-style': ['error', '1tbs', { allowSingleLine: false }],
            'object-curly-spacing': ['error', 'always'],
            'comma-spacing': 'error', 'keyword-spacing': 'error',
            'space-infix-ops': 'error', quotes: ['error', 'single', { avoidEscape: true }],
            semi: ['error', 'always'], 'no-trailing-spaces': 'error'
        }
    },
    { files: ['**/*.mjs'], languageOptions: { sourceType: 'module' } },
    {
        files: ['media/*.js'],
        languageOptions: { sourceType: 'script', globals: { document: 'readonly', window: 'readonly', acquireVsCodeApi: 'readonly' } }
    },
    { files: ['test/integration/*.js'], languageOptions: { globals: { suite: 'readonly', test: 'readonly' } } }
];
