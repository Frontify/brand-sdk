/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type TestCaseRow, readRows, toExpectedRead, toStoredValue } from './testCases';
import { type ConvertLegacyRichTextResult } from './types';

export type LegacyFixture = {
    id: string;
    legacy: string;
    expectedOutcome: ConvertLegacyRichTextResult['outcome'];
    expectedDocument?: unknown;
};

// The rows that were the convert cases before the rows were grouped by rule, so the fixture specs keep their set.
const FIXTURE_ROW_IDS = [
    'a-read-core/alignment/unknown-value',
    'a-read-core/check-lists/levels',
    'a-read-core/colour/rgba-to-hex',
    'a-read-core/colour/unparsed',
    'a-read-core/column-breaks/inactive-flag-on-paragraph',
    'a-read-core/emoji-and-text/unicode-escapes',
    'a-read-core/line-breaks/line-feed',
    'a-read-core/lists/inline-run-in-list-item',
    'a-read-core/lists/nested-lists',
    'a-read-core/marks/all-marks',
    'a-read-core/marks/excluded-sub-and-superscript',
    'a-read-core/paragraphs-and-text-styles/leaf-text-style',
    'a-read-core/paragraphs-and-text-styles/several-blocks',
    'a-read-core/paragraphs-and-text-styles/text-styles',
    'a-read-core/text-leaves/merge-equal-marks',
    'a-read-core/unknown-elements/unknown-block',
    'a-read-core/unknown-properties/leaf-property',
    'a-read-core/value/column-layout-arrays',
    'a-read-core/value/empty-string',
    'a-read-core/value/html',
    'a-read-core/value/json-scalar',
    'a-read-core/value/nesting-limit',
    'b-read-inline/buttons/defaults',
    'b-read-inline/buttons/secondary-in-text',
    'b-read-inline/buttons/unknown-style',
    'b-read-inline/links/anchor-same-tab-in-text',
    'b-read-inline/links/chosen-link-wins-both-conflicts',
    'b-read-inline/links/empty-search-result-reads-url',
    'b-read-inline/links/unsafe-url',
    'b-read-inline/mentions/user-unresolved',
    'd-proofs/deterministic/marks-link-and-colour',
    'd-proofs/round-trip/link-and-mention',
];

const toLegacyFixture = (row: TestCaseRow): LegacyFixture => {
    const legacy = toStoredValue(row);
    if (typeof legacy !== 'string') {
        throw new TypeError(`Fixture ${row.id} stores no string, but a fixture holds a stored string`);
    }

    const { outcome, document } = toExpectedRead(row);
    const fixture: LegacyFixture = { id: row.id, legacy, expectedOutcome: outcome };
    if (document !== null) {
        fixture.expectedDocument = document;
    }

    return fixture;
};

export const LEGACY_FIXTURES: LegacyFixture[] = readRows()
    .filter((row) => FIXTURE_ROW_IDS.includes(row.id))
    .map(toLegacyFixture);
