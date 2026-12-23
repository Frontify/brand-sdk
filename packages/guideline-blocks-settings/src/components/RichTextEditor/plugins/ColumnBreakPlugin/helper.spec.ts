/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it, test } from 'vitest';

import { getResponsiveColumnClasses } from './helpers';

describe('RichTextEditor helpers', () => {
    it('should return empty string if no column count is provided', () => {
        expect(getResponsiveColumnClasses()).toBe('');
    });

    it('should not create a multi-column container for one column', () => {
        expect(getResponsiveColumnClasses(1)).toBe('tw-columns-auto');
    });

    it('should fall back to the classes for one column for an unknown column count', () => {
        expect(getResponsiveColumnClasses(123)).toBe('tw-columns-auto');
    });

    test.each([
        [2, '@sm:!tw-columns-2'],
        [3, '@md:!tw-columns-3'],
        [4, '@md:!tw-columns-4'],
        [5, '@md:!tw-columns-5'],
    ])('should only set %i columns from the container query', (columnCount, containerQueryClass) => {
        const classes = getResponsiveColumnClasses(columnCount).split(' ');

        expect(classes.filter((className) => className.includes('tw-columns-'))).toEqual([
            'tw-columns-auto',
            containerQueryClass,
        ]);
    });
});
