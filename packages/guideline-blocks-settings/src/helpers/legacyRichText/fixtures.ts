/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type TestCaseRow, readRows, readSideOf, toStoredValue } from './testCases';
import { type ConvertLegacyRichTextResult, type LegacyRichTextDiagnostic } from './types';

export type LegacyFixture = {
    id: string;
    legacy: string;
    expectedOutcome: ConvertLegacyRichTextResult['outcome'];
    expectedDocument?: unknown;
    expectedDiagnostics?: LegacyRichTextDiagnostic<string>[];
};

// The rows that were the convert cases before the rows were grouped by rule, so the fixture specs keep their set.
const FIXTURE_ROW_IDS = [
    'a-read-core/alignment/logical-start',
    'a-read-core/check-lists/levels',
    'a-read-core/colour/rgba-to-hex',
    'a-read-core/colour/unparsed',
    'a-read-core/column-breaks/flags-to-blocks',
    'a-read-core/emoji-and-text/emoji-characters',
    'a-read-core/emoji-and-text/unicode-escapes',
    'a-read-core/line-breaks/line-feed',
    'a-read-core/lists/inline-run-in-list-item',
    'a-read-core/lists/nested-lists',
    'a-read-core/marks/all-marks-and-false',
    'a-read-core/marks/excluded-sub-and-superscript',
    'a-read-core/paragraphs-and-text-styles/image-title-centred',
    'a-read-core/paragraphs-and-text-styles/leaf-text-style-unknown',
    'a-read-core/paragraphs-and-text-styles/several-blocks',
    'a-read-core/paragraphs-and-text-styles/text-styles',
    'a-read-core/quote/quote',
    'a-read-core/text-leaves/merge-equal-marks',
    'a-read-core/unknown-elements/unknown-block',
    'a-read-core/unknown-properties/leaf-property',
    'a-read-core/value/column-layout-arrays',
    'a-read-core/value/empty-string',
    'a-read-core/value/html',
    'a-read-core/value/json-scalar',
    'a-read-core/value/leaf-text-not-string',
    'a-read-core/value/line-break-tag',
    'a-read-core/value/nesting-limit',
    'a-read-core/value/null-text',
    'b-read-inline/buttons/defaults',
    'b-read-inline/buttons/secondary',
    'b-read-inline/buttons/unknown-style',
    'b-read-inline/links/anchor-new-tab',
    'b-read-inline/links/chosen-link-address-conflict',
    'b-read-inline/links/chosen-link-agrees',
    'b-read-inline/links/chosen-link-tab-conflict',
    'b-read-inline/links/chosen-link-wins-both-conflicts',
    'b-read-inline/links/chosen-link-without-url',
    'b-read-inline/links/empty-search-result-reads-url',
    'b-read-inline/links/target-only-new-tab-conflict',
    'b-read-inline/links/unsafe-url',
    'b-read-inline/mentions/all-unresolved',
    'b-read-inline/mentions/empty-value-unresolved',
    'b-read-inline/mentions/group-unresolved',
    'b-read-inline/mentions/user-unresolved',
];

const toLegacyFixture = (row: TestCaseRow): LegacyFixture => {
    const read = readSideOf(row);
    if (read === undefined) {
        throw new Error(`Fixture ${row.id} has no read side`);
    }

    const legacy = toStoredValue(read.input);
    if (legacy === null || legacy === undefined) {
        throw new Error(`Fixture ${row.id} stores no string, but a fixture holds a stored string`);
    }

    const fixture: LegacyFixture = {
        id: row.id,
        legacy,
        expectedOutcome: read.outcome,
        expectedDiagnostics: read.diagnostics,
    };
    if (read.document !== null) {
        fixture.expectedDocument = read.document;
    }

    return fixture;
};

export const LEGACY_FIXTURES: LegacyFixture[] = readRows()
    .filter((row) => FIXTURE_ROW_IDS.includes(row.id))
    .map(toLegacyFixture);
