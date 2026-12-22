/* (c) Copyright Frontify Ltd., all rights reserved. */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { generateRandomString } from './hash';

describe('generateRandomString', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it.each([1, 6, 32, 100])('should return a string of %i characters', (length) => {
        expect(generateRandomString(length)).toMatch(new RegExp(`^[0-9a-j]{${length}}$`));
    });

    it('should return 6 characters by default', () => {
        expect(generateRandomString()).toHaveLength(6);
    });

    it('should return a different string on every call', () => {
        const randomStrings = new Set(Array.from({ length: 100 }, () => generateRandomString(32)));

        expect(randomStrings.size).toBe(100);
    });

    it('should take its randomness from the cryptographically secure source', () => {
        const getRandomValues = vi.spyOn(crypto, 'getRandomValues');
        const mathRandom = vi.spyOn(Math, 'random');

        generateRandomString(32);

        expect(getRandomValues).toHaveBeenCalled();
        expect(mathRandom).not.toHaveBeenCalled();
    });

    it('should skip the bytes that would make some characters more likely', () => {
        // 240 and above are skipped, 239 is the last byte that maps to a character.
        vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
            if (array instanceof Uint8Array) {
                array.set([255, 240, 239, 0]);
            }
            return array;
        });

        expect(generateRandomString(4)).toBe('j0j0');
    });
});
