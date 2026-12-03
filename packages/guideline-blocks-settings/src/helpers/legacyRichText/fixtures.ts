/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type ConvertCase, readConvertCases, toStoredValue } from './testCases';
import { type ConvertLegacyRichTextResult, type LegacyRichTextDiagnostic } from './types';

export type LegacyFixture = {
    id: string;
    legacy: string;
    expectedOutcome: ConvertLegacyRichTextResult['outcome'];
    expectedDocument?: unknown;
    expectedDiagnostics?: LegacyRichTextDiagnostic<string>[];
};

const toLegacyFixture = (testCase: ConvertCase): LegacyFixture => {
    const legacy = toStoredValue(testCase.stored);
    if (legacy === null) {
        throw new Error(`Fixture ${testCase.id} stores null, but a fixture holds a stored string`);
    }

    const fixture: LegacyFixture = {
        id: testCase.id,
        legacy,
        expectedOutcome: testCase.outcome,
        expectedDiagnostics: testCase.diagnostics,
    };
    if (testCase.document !== null) {
        fixture.expectedDocument = testCase.document;
    }

    return fixture;
};

export const LEGACY_FIXTURES: LegacyFixture[] = readConvertCases('convert').map(toLegacyFixture);
