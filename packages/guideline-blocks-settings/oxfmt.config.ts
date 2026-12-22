/* (c) Copyright Frontify Ltd., all rights reserved. */

import { defineConfig } from '@frontify/oxfmt-config';

export default defineConfig({
    trailingComma: 'all',
    overrides: [
        {
            files: ['tsconfig.json', 'tsconfig.*.json'],
            options: {
                trailingComma: 'none',
            },
        },
    ],
});
