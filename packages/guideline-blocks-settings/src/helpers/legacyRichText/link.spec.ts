/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it, vi } from 'vitest';

import { isSafeHref, readButtonAppearance } from './link';

describe('readButtonAppearance', () => {
    it.each([undefined, null])('should not read %j as a button style', (style) => {
        expect(readButtonAppearance(style)).toBeUndefined();
    });
});

describe('isSafeHref', () => {
    it('should read credentials from the authority without URL.canParse', () => {
        vi.spyOn(URL, 'canParse').mockImplementation(() => {
            throw new Error('URL.canParse is unavailable');
        });

        expect(isSafeHref('https://user:secret@example.com/path')).toBe(false);
        expect(isSafeHref('https:user@example.com')).toBe(false);
        expect(isSafeHref('https:/\\user@example.com')).toBe(false);
        expect(isSafeHref('https://example.com/path?next=a@b#c@d')).toBe(true);
    });
});
