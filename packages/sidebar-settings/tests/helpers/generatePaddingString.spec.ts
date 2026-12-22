/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, test } from 'vitest';

import { generatePaddingString } from '../../src/helpers/generatePaddingString';

describe('generatePaddingString', () => {
    test('should return the padding spider array as a sorted padding string', () => {
        const result = generatePaddingString(['10px', '20px', '30px', '40px']);
        expect(result).toBe('10px 30px 40px 20px');
    });
    test('should handle falsey values by replacing them with "0px"', () => {
        const result = generatePaddingString([null, '20px', null, null]);
        expect(result).toBe('0px 0px 0px 20px');
    });
    test('should return "0px" if spider input array is empty', () => {
        const result = generatePaddingString([]);
        expect(result).toBe('0px');
    });
    test('should not fail if array is smaller than 4 items', () => {
        const result = generatePaddingString(['4px', null, '1px']);
        expect(result).toBe('4px 1px 0px 0px');
    });
});
