/* (c) Copyright Frontify Ltd., all rights reserved. */

import { join } from 'node:path';

import reactConfig from '@frontify/oxlint-config-react';
import { defineConfig } from 'oxlint';

// eslint-plugin-tailwindcss looks for the Tailwind config in the working directory. The editor's Oxc
// language server lints from the repo root, where it would pick up the root config without the Fondue preset.
const tailwindOptions = { config: join(import.meta.dirname, 'tailwind.config.ts') };

export default defineConfig({
    extends: [reactConfig],
    ignorePatterns: ['tailwind.config.*', '**/*.config.{js,mjs,cjs,ts}', '**/*.md'],
    overrides: [
        {
            files: ['**/*.{js,jsx,mjs,cjs,ts,tsx}'],
            jsPlugins: ['@tony.ganchev/eslint-plugin-header', 'eslint-plugin-tailwindcss'],
            rules: {
                '@tony.ganchev/header/header': [
                    'error',
                    {
                        header: {
                            commentType: 'block',
                            lines: [' (c) Copyright Frontify Ltd., all rights reserved. '],
                        },
                        trailingEmptyLines: {
                            minimum: 2,
                        },
                    },
                ],
                'tailwindcss/no-custom-classname': [
                    'warn',
                    {
                        ...tailwindOptions,
                        whitelist: ['^(?!tw-).*$'],
                        callees: ['className', 'sv', 'class', 'merge', 'joinClassNames'],
                        cssFiles: ['**/*.css', '!**/node_modules', '!**/.*', '!**/dist', '!**/build', '!**/public'],
                    },
                ],
                'tailwindcss/no-contradicting-classname': ['error', tailwindOptions],
                'tailwindcss/enforces-negative-arbitrary-values': ['error', tailwindOptions],
                'tailwindcss/no-unnecessary-arbitrary-value': ['error', tailwindOptions],
            },
        },
        {
            files: ['**/*.spec.{ts,tsx}'],
            plugins: ['vitest'],
            rules: {
                // Sinon's own assertions count as assertions: they report the calls a stub received when they fail.
                'vitest/expect-expect': [
                    'warn',
                    { assertFunctionNames: ['expect', 'expectTypeOf', 'assert', 'assertType', 'sinon.assert.*'] },
                ],
            },
        },
    ],
});
