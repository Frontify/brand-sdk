/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { getSecurityDownloadableSetting, getSecurityGlobalControlSetting } from './security';
import { Security } from './types';

describe('getSecurityGlobalControlSetting', () => {
    it('should return global control setting without id', () => {
        expect(getSecurityGlobalControlSetting()).toEqual({
            id: 'security',
            type: 'segmentedControls',
            defaultValue: Security.Global,
            helperText: 'Change global settings here.',
            choices: [
                {
                    value: Security.Global,
                    label: 'Global Settings',
                },
                {
                    value: Security.Custom,
                    label: 'Custom',
                },
            ],
        });
    });

    it('should return global control setting with custom id', () => {
        expect(getSecurityGlobalControlSetting('customId')).toEqual({
            id: 'customId',
            type: 'segmentedControls',
            defaultValue: Security.Global,
            helperText: 'Change global settings here.',
            choices: [
                {
                    value: Security.Global,
                    label: 'Global Settings',
                },
                {
                    value: Security.Custom,
                    label: 'Custom',
                },
            ],
        });
    });
});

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
