import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

const jsxScopePlugin = {
  rules: {
    'jsx-uses-and-no-undef': {
      meta: {
        type: 'problem',
        messages: {
          undef: "'{{name}}' is not defined.",
        },
      },
      create(context) {
        return {
          JSXOpeningElement(node) {
            let nameNode = node.name;
            while (nameNode.type === 'JSXMemberExpression') {
              nameNode = nameNode.object;
            }
            if (nameNode.type !== 'JSXIdentifier') return;
            const name = nameNode.name;
            // Mark variable as used so no-unused-vars recognizes JSX components
            context.sourceCode.markVariableAsUsed(name, node);

            // Enforce definition for PascalCase JSX components
            if (/^[A-Z]/.test(name)) {
              let scope = context.sourceCode.getScope(node);
              let found = false;
              while (scope) {
                if (scope.set.has(name)) {
                  found = true;
                  break;
                }
                scope = scope.upper;
              }
              if (!found) {
                context.report({
                  node: nameNode,
                  messageId: 'undef',
                  data: { name },
                });
              }
            }
          },
        };
      },
    },
  },
};

export default [
  { ignores: ['dist', 'playwright-report', 'test-results'] },
  {
    files: ['**/*.{js,jsx,mjs}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'jsx-scope': jsxScopePlugin,
    },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      'jsx-scope/jsx-uses-and-no-undef': 'error',
      'react/jsx-no-target-blank': 'off',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^(_|React$)' }],
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/purity': 'warn',
    },
  },
  {
    files: ['scripts/**/*.{js,mjs}', 'e2e/**/*.{js,mjs}', '*.config.js'],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
  },
];
