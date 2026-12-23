/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it, test } from 'vitest';

import { columnClassMap, getResponsiveColumnClasses } from './helpers';

describe('RichTextEditor helpers', () => {
    it('should return empty string if no column count is provided', () => {
        expect(getResponsiveColumnClasses()).toBe('');
    });

    test.each([
        [1, columnClassMap[1]],
        [2, columnClassMap[2]],
        [3, columnClassMap[3]],
        [4, columnClassMap[4]],
        [5, columnClassMap[5]],
        [123, columnClassMap[1]],
    ])('should return the proper classes for %i column count', (columnCount, expectedClasses) => {
        expect(getResponsiveColumnClasses(columnCount)).toBe(expectedClasses);
    });

    it('should not create a multi-column container for one column', () => {
        expect(getResponsiveColumnClasses(1)).toBe('tw-columns-auto');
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
