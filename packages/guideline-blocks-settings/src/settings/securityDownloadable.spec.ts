/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { getSecurityDownloadableSetting } from './securityDownloadable';

describe('getSecurityDownloadableSetting', () => {
    it.each([
        { name: 'without arguments', options: undefined, expectedId: 'downloadable' },
        { name: 'with custom id', options: { id: 'customId' }, expectedId: 'customId' },
        {
            name: 'with custom global control id',
            options: { globalControlId: 'globalCustomId' },
            expectedId: 'downloadable',
        },
        {
            name: 'with custom id and global control id',
            options: { id: 'customId', globalControlId: 'globalCustomId' },
            expectedId: 'customId',
        },
    ])('should return downloadable setting $name', ({ options, expectedId }) => {
        const { show, ...setting } = getSecurityDownloadableSetting(options);

        expect(setting).toEqual({
            id: expectedId,
            type: 'switch',
            defaultValue: false,
            label: 'Downloadable',
        });
        expect(show).toBeTypeOf('function');
    });
});
