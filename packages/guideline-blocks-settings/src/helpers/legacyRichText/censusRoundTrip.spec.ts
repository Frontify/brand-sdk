/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { type CensusEntry, type TestCaseRow, readCensus, readRows, readSideOf, writeSideOf } from './testCases';

const JSON_UNICODE_ESCAPE = String.raw`\u`;
const ESCAPED_TEXT_ROW_ID = 'a-read-core/emoji-and-text/unicode-escapes';

const CENSUS = readCensus();
const ROWS = readRows();

const findRow = (entry: CensusEntry): TestCaseRow => {
    const row = ROWS.find((candidate) => candidate.id === entry.row);
    if (row === undefined) {
        throw new Error(`The census feature ${entry.feature} points at the missing row ${entry.row}`);
    }

    return row;
};

/** The stored legacy tree of a row, parsed when the row stores it as JSON text. */
const readStoredTree = (row: TestCaseRow): unknown => {
    const read = readSideOf(row);
    if (read === undefined || read.input.kind === 'no-value') {
        return undefined;
    }

    const { legacy } = read.input;
    if (typeof legacy === 'string') {
        return JSON.parse(legacy);
    }

    return legacy;
};

const expectTreatment = (entry: CensusEntry, row: TestCaseRow): void => {
    switch (entry.treatment) {
        case 'identity':
            expect(readSideOf(row)?.outcome).toBe('exact');
            expect(writeSideOf(row)?.written).toStrictEqual(readStoredTree(row));
            return;
        case 'normalised':
            expect(writeSideOf(row)?.written).toBeDefined();
            expect(writeSideOf(row)?.written).not.toStrictEqual(readStoredTree(row));
            return;
        case 'approved-fallback':
            expect(entry.reason).not.toBe('');
            return;
    }
};

describe('production census checklist', () => {
    it.each(['comments', 'theme'] as const)('should list features of the census %s', (list) => {
        expect(CENSUS.filter((entry) => entry.list === list).length).toBeGreaterThan(0);
    });

    for (const entry of CENSUS) {
        it(`should cover the ${entry.list} feature ${entry.feature} with ${entry.row} as ${entry.treatment}`, () => {
            expectTreatment(entry, findRow(entry));
        });
    }

    it('should store the escaped text row with a JSON unicode escape', () => {
        const row = ROWS.find((candidate) => candidate.id === ESCAPED_TEXT_ROW_ID);
        if (row === undefined) {
            expect.unreachable(`The row ${ESCAPED_TEXT_ROW_ID} is missing`);
        }

        const read = readSideOf(row);
        if (read === undefined || read.input.kind === 'no-value') {
            expect.unreachable(`The row ${ESCAPED_TEXT_ROW_ID} has no stored value`);
        }

        expect(read.input.legacy).toContain(JSON_UNICODE_ESCAPE);
    });
});
