/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { parseLegacyColor, toLegacyColor } from './color';

const MAX_ALPHA_BYTE = 255;
const ALPHA_HUNDREDTHS = 100;

describe('parseLegacyColor', () => {
    it('should reject a missing value', () => {
        expect(parseLegacyColor(undefined)).toBeNull();
    });
});

describe('toLegacyColor', () => {
    it('should read back every alpha byte of a hex8 colour unchanged (MIG-23)', () => {
        for (let byte = 0; byte <= MAX_ALPHA_BYTE; byte++) {
            const color = parseLegacyColor(`#ff0000${byte.toString(16).padStart(2, '0')}`);

            expect(parseLegacyColor(toLegacyColor(color ?? ''))).toBe(color);
        }
    });

    it('should write every two-decimal alpha back as the same rgba string (MIG-23)', () => {
        for (let hundredths = 0; hundredths <= ALPHA_HUNDREDTHS; hundredths++) {
            const rgba = `rgba(0, 128, 255, ${(hundredths / ALPHA_HUNDREDTHS).toFixed(2)})`;

            expect(toLegacyColor(parseLegacyColor(rgba) ?? '')).toBe(rgba);
        }
    });

    it.each(['rgba(0, 128, 255, 0.42)', '#AABBCC', '#f00', 'rgb(1, 2, 3)'])(
        'should read back the colour written for %s (MIG-23)',
        (input) => {
            const hex = parseLegacyColor(input);
            expect(hex).not.toBeNull();

            expect(parseLegacyColor(toLegacyColor(hex ?? ''))).toBe(hex);
        },
    );
});
