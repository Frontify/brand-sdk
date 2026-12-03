/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { convertLegacyRichText } from './convertLegacyRichText';
import {
    parseCensusCase,
    parseConvertCase,
    parseToLegacyCase,
    readConvertCases,
    readToLegacyCases,
    toStoredValue,
} from './testCases';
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

const CASE_ID = 'lorem/ipsum';
const LOREM_DESCRIPTION = 'lorem ipsum dolor sit amet';
const LOREM_TREE = [{ text: 'Lorem ipsum' }];
const LOREM_DOCUMENT = { version: 1, blocks: [] };

const CONVERT_RECORD = {
    description: LOREM_DESCRIPTION,
    stored: LOREM_TREE,
    outcome: 'exact',
    document: LOREM_DOCUMENT,
    diagnostics: [],
};

const TO_LEGACY_RECORD = {
    description: LOREM_DESCRIPTION,
    stored: LOREM_DOCUMENT,
    outcome: 'exact',
    legacy: LOREM_TREE,
    diagnostics: [],
};

const CENSUS_RECORD = {
    description: LOREM_DESCRIPTION,
    kind: 'identity',
    stored: LOREM_TREE,
    outcome: 'exact',
    document: LOREM_DOCUMENT,
    diagnostics: [],
    legacy: LOREM_TREE,
};

describe('test case reader', () => {
    it('should reject an unknown key on a convert case', () => {
        expect(() => parseConvertCase(CASE_ID, { ...CONVERT_RECORD, dolor: 'sit' })).toThrow('unknown keys dolor');
    });

    it('should reject a convert case without diagnostics', () => {
        const { diagnostics: _diagnostics, ...record } = CONVERT_RECORD;

        expect(() => parseConvertCase(CASE_ID, record)).toThrow('"diagnostics" must be a list');
    });

    it('should reject a null document with the outcome exact', () => {
        expect(() => parseConvertCase(CASE_ID, { ...CONVERT_RECORD, document: null })).toThrow(
            'so "document" must be an object',
        );
    });

    it('should reject a toLegacy case without stored', () => {
        const { stored: _stored, ...record } = TO_LEGACY_RECORD;

        expect(() => parseToLegacyCase(CASE_ID, record)).toThrow('"stored" is missing');
    });

    it('should reject a census identity case with the outcome requires-review', () => {
        expect(() => parseCensusCase(CASE_ID, { ...CENSUS_RECORD, outcome: 'requires-review' })).toThrow(
            '"outcome" must be one of exact',
        );
    });

    it('should reject a census mentions answer without a name', () => {
        const record = { ...CENSUS_RECORD, mentions: { 'user-1': { username: 'lorem' } } };

        expect(() => parseCensusCase(CASE_ID, record)).toThrow('"mentions" answer for user-1');
    });

    it('should reject a census mentions answer with an unknown key', () => {
        const mentions = { 'user-1': { username: 'lorem', name: 'Lorem Ipsum', dolor: 'sit' } };

        expect(() => parseCensusCase(CASE_ID, { ...CENSUS_RECORD, mentions })).toThrow('unknown keys dolor');
    });

    it('should parse a census case with mentions', () => {
        const mentions = { 'user-1': { username: 'lorem', name: 'Lorem Ipsum' } };

        expect(parseCensusCase(CASE_ID, { ...CENSUS_RECORD, mentions })).toStrictEqual({
            id: CASE_ID,
            description: LOREM_DESCRIPTION,
            kind: 'identity',
            stored: LOREM_TREE,
            mentions: new Map([['user-1', { username: 'lorem', name: 'Lorem Ipsum' }]]),
            outcome: 'exact',
            document: LOREM_DOCUMENT,
            diagnostics: [],
            legacy: LOREM_TREE,
        });
    });
});
