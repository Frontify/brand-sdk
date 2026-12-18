/* (c) Copyright Frontify Ltd., all rights reserved. */

import { MultiInputLayout } from '@frontify/sidebar-settings';
import { describe, expect, it } from 'vitest';

import { type SwitchBlock } from '..';

import { Radius, getExtendedBorderRadiusSettings } from '.';

const getMultiInput = (settings: SwitchBlock) => {
    const block = settings.on?.[0];
    if (!block || !('blocks' in block)) {
        throw new Error('Expected the first "on" block to have nested blocks');
    }
    return block;
};

describe('getBorderRadiusExtendedSettings', () => {
    it('should return extended border radius settings without arguments', () => {
        const extendedBorderRadiusSettings = getExtendedBorderRadiusSettings() as SwitchBlock;

        expect(extendedBorderRadiusSettings).toHaveProperty('id', 'hasExtendedCustomRadius');
        expect(extendedBorderRadiusSettings).toHaveProperty('label', 'Corner radius');
        expect(extendedBorderRadiusSettings).toHaveProperty('type', 'switch');
        expect(extendedBorderRadiusSettings).toHaveProperty('defaultValue', false);
        expect(extendedBorderRadiusSettings.on?.[0]).toHaveProperty('id', 'extendedRadiusValue');
        expect(extendedBorderRadiusSettings.on?.[0]).toHaveProperty('type', 'multiInput');
        expect(extendedBorderRadiusSettings.on?.[0]).toHaveProperty('layout', MultiInputLayout.Columns);

        expect(getMultiInput(extendedBorderRadiusSettings).blocks[0]).toHaveProperty('id', 'extendedRadiusTopLeft');
        expect(getMultiInput(extendedBorderRadiusSettings).blocks[1]).toHaveProperty('id', 'extendedRadiusTopRight');
        expect(getMultiInput(extendedBorderRadiusSettings).blocks[2]).toHaveProperty('id', 'extendedRadiusBottomLeft');
        expect(getMultiInput(extendedBorderRadiusSettings).blocks[3]).toHaveProperty('id', 'extendedRadiusBottomRight');
        expect(extendedBorderRadiusSettings.off?.[0]).toHaveProperty('id', 'extendedRadiusChoice');
        expect(extendedBorderRadiusSettings.off?.[0]).toHaveProperty('type', 'segmentedControls');
        expect(extendedBorderRadiusSettings.off?.[0]).toHaveProperty('defaultValue', Radius.None);
    });

    it('should return extended border radius settings with id', () => {
        expect(getExtendedBorderRadiusSettings({ id: 'Test' })).toHaveProperty('id', 'hasExtendedCustomRadius_Test');
    });

    it('should return extended border settings with custom default value', () => {
        const extendedBorderRadiusSettings = getExtendedBorderRadiusSettings({
            defaultValue: Radius.Large,
        }) as SwitchBlock;
        expect(extendedBorderRadiusSettings.off?.[0]).toHaveProperty('defaultValue', Radius.Large);
    });
});
