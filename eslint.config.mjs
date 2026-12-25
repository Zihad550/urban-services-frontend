import babelParser from '@babel/eslint-parser';
import js from '@eslint/js';
import { configs as airbnb } from 'eslint-config-airbnb-extended/legacy';
import prettierConfig from 'eslint-config-prettier';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import prettier from 'eslint-plugin-prettier';
import globals from 'globals';

export default [
    { ignores: ['build/', 'coverage/', 'playwright-report/', 'test-results/'] },
    ...airbnb.react.recommended,
    ...airbnb.react.hooks,
    { rules: js.configs.recommended.rules },
    prettierConfig,
    { rules: jsxA11y.flatConfigs.recommended.rules },
    {
        files: ['**/*.{js,jsx,mjs}'],
        plugins: { prettier },
        languageOptions: {
            parser: babelParser,
            parserOptions: {
                requireConfigFile: false,
                babelOptions: { presets: ['@babel/preset-react'] }
            },
            globals: { ...globals.browser, ...globals.node, ...globals.jest }
        },
        rules: {
            'react/react-in-jsx-scope': 0,
            'react-hooks/rules-of-hooks': 'error',
            'no-console': 0,
            'react/state-in-constructor': 0,
            indent: 0,
            'linebreak-style': 0,
            'react/prop-types': 0,
            'jsx-a11y/click-events-have-key-events': 0,
            'jsx-a11y/anchor-is-valid': 0,
            'react/jsx-props-no-spreading': 0,
            'no-unused-vars': 0,
            'react/button-has-type': 0,
            'jsx-a11y/no-static-element-interactions': 0,
            'react-hooks/exhaustive-deps': 0,
            'consistent-return': 0,
            'jsx-a11y/label-has-associated-control': 0,
            'no-lone-blocks': 0,
            'no-restricted-syntax': 0,
            'no-labels': 0,
            'no-unused-labels': 0,
            'no-unused-expressions': 0,
            'import/no-unresolved': 0,
            'no-shadow': 0,
            'no-underscore-dangle': 0,
            'default-param-last': 0,
            'no-nested-ternary': 0,
            'import/no-cycle': 0,
            'import/prefer-default-export': 0,
            'no-param-reassign': 0,
            'react/function-component-definition': 0,

            'react/jsx-filename-extension': [
                1,
                {
                    extensions: ['.js', '.jsx']
                }
            ],
            'prettier/prettier': [
                'error',
                {
                    trailingComma: 'none',
                    singleQuote: true,
                    printWidth: 100,
                    tabWidth: 4,
                    semi: true,
                    endOfLine: 'auto'
                }
            ]
        }
    },
    {
        files: ['e2e/**/*.{js,mjs}', 'playwright.config.mjs'],
        rules: {
            'import/no-extraneous-dependencies': ['error', { devDependencies: true }]
        }
    }
];
