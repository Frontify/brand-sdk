/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { getSecurityDownloadableSetting } from './securityDownloadable';

describe('getSecurityDownloadableSetting', () => {
    it('should return downloadable setting without arguments', () => {
        const { show, ...setting } = getSecurityDownloadableSetting();

        expect(setting).toEqual({
            id: 'downloadable',
            type: 'switch',
            defaultValue: false,
            label: 'Downloadable',
        });
        expect(show).toBeTypeOf('function');
    });

    it('should return downloadable setting with custom id', () => {
        const { show, ...setting } = getSecurityDownloadableSetting({ id: 'customId' });

        expect(setting).toEqual({
            id: 'customId',
            type: 'switch',
            defaultValue: false,
            label: 'Downloadable',
        });
        expect(show).toBeTypeOf('function');
    });

    it('should return downloadable setting with custom global control id', () => {
        const { show, ...setting } = getSecurityDownloadableSetting({ globalControlId: 'globalCustomId' });

        expect(setting).toEqual({
            id: 'downloadable',
            type: 'switch',
            defaultValue: false,
            label: 'Downloadable',
        });
        expect(show).toBeTypeOf('function');
    });

    it('should return downloadable setting with custom id and global control id', () => {
        const { show, ...setting } = getSecurityDownloadableSetting({
            id: 'customId',
            globalControlId: 'globalCustomId',
        });

        expect(setting).toEqual({
            id: 'customId',
            type: 'switch',
            defaultValue: false,
            label: 'Downloadable',
        });
        expect(show).toBeTypeOf('function');
    });
});
