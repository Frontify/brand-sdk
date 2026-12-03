/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { convertLegacyRichText } from './convertLegacyRichText';
import { type CensusCase, type Normalisation, readCensusCases, toStoredValue } from './testCases';
import { toLegacyRichText } from './toLegacyRichText';
import { type ResolveMention } from './types';

const JSON_UNICODE_ESCAPE = String.raw`\u`;
const ESCAPED_TEXT_CASE_ID = 'census-theme/u-escape-in-json';

const COMMENTS_CASES = readCensusCases('census-comments');
const THEME_CASES = readCensusCases('census-theme');
const CENSUS_CASES = [...COMMENTS_CASES, ...THEME_CASES];

const readStoredValue = (testCase: CensusCase): Parameters<typeof convertLegacyRichText>[0] => {
    if (testCase.stored === undefined) {
        return undefined;
    }

    return toStoredValue(testCase.stored);
};

const readResolveMention = (testCase: CensusCase): ResolveMention | undefined => {
    const { mentions } = testCase;
    if (mentions === undefined) {
        return undefined;
    }

    return (_kind, id) => {
        const answer = mentions.get(id);
        if (answer === undefined) {
            return { status: 'unknown' };
        }

        return { status: 'resolved', username: answer.username, name: answer.name };
    };
};

describe('legacy rich text round trips over the production census rows', () => {
    it('should find the cases of the area census-comments', () => {
        expect(COMMENTS_CASES.length).toBeGreaterThan(0);
    });

    it('should find the cases of the area census-theme', () => {
        expect(THEME_CASES.length).toBeGreaterThan(0);
    });

    for (const testCase of CENSUS_CASES) {
        it(`should ${testCase.description} (${testCase.id})`, () => {
            const stored = readStoredValue(testCase);
            const converted = convertLegacyRichText(stored, { resolveMention: readResolveMention(testCase) });

            expect(converted).toStrictEqual({
                outcome: testCase.outcome,
                document: testCase.document,
                diagnostics: testCase.diagnostics,
            });

            if (testCase.kind === 'identity') {
                if (typeof stored !== 'string') {
                    expect.unreachable('An identity row stores a legacy tree');
                }

                const storedTree: unknown = JSON.parse(stored);
                expect(testCase.legacy).toStrictEqual(storedTree);
            }

            if (converted.document === null) {
                expect(testCase.legacy).toBeNull();
                return;
            }

            expect(toLegacyRichText(converted.document)).toStrictEqual({
                outcome: 'exact',
                value: testCase.legacy,
                diagnostics: [],
            });
        });
    }

    it('should store the escaped text row with a JSON unicode escape', () => {
        const escapedTextCase = CENSUS_CASES.find((testCase) => testCase.id === ESCAPED_TEXT_CASE_ID);

        expect(escapedTextCase?.stored).toContain(JSON_UNICODE_ESCAPE);
    });

    it('should list exactly the rows that are approved fallbacks', () => {
        const approvedFallbacks = CENSUS_CASES.filter((testCase) => testCase.kind === 'approved-fallback').map(
            ({ id, outcome }) => ({ id, outcome }),
        );

        expect(approvedFallbacks).toStrictEqual([
            { id: 'census-comments/element-type-outside-the-known-set', outcome: 'requires-review' },
            { id: 'census-comments/textstyle-other-than-p', outcome: 'requires-review' },
            { id: 'census-theme/align-other-value', outcome: 'requires-review' },
            { id: 'census-theme/blank', outcome: 'exact' },
            { id: 'census-theme/column-break-breakaftercolumn', outcome: 'requires-review' },
            { id: 'census-theme/element-type-outside-the-known-set', outcome: 'requires-review' },
            { id: 'census-theme/footer-column-layout', outcome: 'invalid' },
            { id: 'census-theme/html', outcome: 'unsupported' },
            { id: 'census-theme/json-scalar', outcome: 'invalid' },
            { id: 'census-theme/null', outcome: 'exact' },
            { id: 'census-theme/plain-text', outcome: 'unsupported' },
            { id: 'census-theme/textstyle-other-value', outcome: 'requires-review' },
            { id: 'census-theme/video-key-missing', outcome: 'exact' },
        ]);
    });

    it('should list exactly the rows that are written in a normal form of their own', () => {
        const normalisedRows: { id: string; normalisation: Normalisation }[] = [];
        for (const testCase of CENSUS_CASES) {
            if (testCase.kind === 'normalised') {
                normalisedRows.push({ id: testCase.id, normalisation: testCase.normalisation });
            }
        }

        expect(normalisedRows).toStrictEqual([
            { id: 'census-comments/mention', normalisation: 'inline-edge-padding' },
            { id: 'census-comments/textstyle-p', normalisation: 'text-style-p-leaf-merge' },
            { id: 'census-theme/button', normalisation: 'inline-edge-padding' },
            { id: 'census-theme/textstyle-leaf-custom1', normalisation: 'text-style-block-leaf-drop' },
            { id: 'census-theme/textstyle-leaf-custom2', normalisation: 'text-style-block-leaf-drop' },
            { id: 'census-theme/textstyle-leaf-custom3', normalisation: 'text-style-block-leaf-drop' },
            { id: 'census-theme/textstyle-leaf-heading1', normalisation: 'text-style-block-leaf-drop' },
            { id: 'census-theme/textstyle-leaf-heading2', normalisation: 'text-style-block-leaf-drop' },
            { id: 'census-theme/textstyle-leaf-heading3', normalisation: 'text-style-block-leaf-drop' },
            { id: 'census-theme/textstyle-leaf-heading4', normalisation: 'text-style-block-leaf-drop' },
            { id: 'census-theme/textstyle-leaf-imagecaption', normalisation: 'text-style-block-leaf-drop' },
            { id: 'census-theme/textstyle-leaf-imagetitle', normalisation: 'text-style-block-leaf-drop' },
            { id: 'census-theme/textstyle-leaf-p', normalisation: 'text-style-p-leaf-merge' },
            { id: 'census-theme/textstyle-leaf-quote', normalisation: 'text-style-block-leaf-drop' },
        ]);
    });
});
