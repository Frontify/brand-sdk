/* (c) Copyright Frontify Ltd., all rights reserved. */

// @ts-expect-error - No types for oxfmt-config
import { defineConfig } from '@frontify/oxfmt-config';

export default defineConfig({
    trailingComma: 'all',
    // The converter's test cases keep a compact layout, one short object per line, that the formatter would expand.
    ignorePatterns: ['src/helpers/legacyRichText/testCases/**'],
    overrides: [
        {
            files: ['tsconfig.json', 'tsconfig.*.json'],
            options: {
                trailingComma: 'none',
            },
        },
    ],
});
