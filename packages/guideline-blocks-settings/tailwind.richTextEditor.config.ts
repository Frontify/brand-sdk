/* (c) Copyright Frontify Ltd., all rights reserved. */

import packageConfig from './tailwind.config.ts';

module.exports = {
    presets: [packageConfig],
    content: ['src/richTextEditor/**/*.tsx', '!src/richTextEditor/**/*.spec.tsx'],
};
