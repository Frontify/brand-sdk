/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { convertLegacyRichText } from './convertLegacyRichText';
import { readConvertCases, readToLegacyCases, toStoredValue } from './testCases';
import { toLegacyRichText } from './toLegacyRichText';

describe('convertLegacyRichText test cases', () => {
    it.each(['convert', 'convert-edge'] as const)('should find the cases of the area %s', (area) => {
        expect(readConvertCases(area).length).toBeGreaterThan(0);
    });

    for (const testCase of [...readConvertCases('convert'), ...readConvertCases('convert-edge')]) {
        it(`should ${testCase.description} (${testCase.id})`, () => {
            const result = convertLegacyRichText(toStoredValue(testCase.stored));

            expect(result).toStrictEqual({
                outcome: testCase.outcome,
                document: testCase.document,
                diagnostics: testCase.diagnostics,
            });
        });
    }
});

describe('toLegacyRichText test cases', () => {
    it('should find the cases of the area toLegacy', () => {
        expect(readToLegacyCases().length).toBeGreaterThan(0);
    });

    for (const testCase of readToLegacyCases()) {
        it(`should ${testCase.description} (${testCase.id})`, () => {
            // Reflect.apply because a stored document can be any JSON, not only the open document type.
            const result: unknown = Reflect.apply(toLegacyRichText, undefined, [
                testCase.stored,
                { columns: testCase.columns },
            ]);

            expect(result).toStrictEqual({
                outcome: testCase.outcome,
                value: testCase.legacy,
                diagnostics: testCase.diagnostics,
            });
        });
    }
});
