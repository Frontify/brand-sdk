/* (c) Copyright Frontify Ltd., all rights reserved. */

/// <reference types="vite/client" />

import { describe, expect, it } from 'vitest';

import { readProofRows } from './proofCases';
import { type TestCaseRow, readRows } from './testCases';

const JSON_UNICODE_ESCAPE = String.raw`\u`;
const ESCAPED_TEXT_ROW_ID = 'a-read-core/emoji-and-text/unicode-escapes';
const CENSUS_LISTS = ['comments', 'theme'] as const;
const NORMALISATIONS = ['inline-edge-padding', 'text-style-p-leaf-merge', 'text-style-block-leaf-drop'];

type CensusList = (typeof CENSUS_LISTS)[number];
/** What the census reads of a row, shared by the converter rows and the proof rows. */
type CensusRow = Pick<TestCaseRow, 'id' | 'legacy' | 'outcome' | 'written'>;

/** A feature of the production census and the row that covers it. */
type CensusEntry = { feature: string; row: string } & (
    | { treatment: 'identity' }
    | { treatment: 'normalised'; normalisation: string }
    | { treatment: 'approved-fallback'; reason: string }
);

type CensusFile = { [list in CensusList]: CensusEntry[] };

// The census file is this suite's own data, so a file that differs from its type fails the assertions that read it.
const CENSUS_FILES = import.meta.glob<CensusFile>('./proofCases/census.json', { eager: true, import: 'default' });
const CENSUS = Object.values(CENSUS_FILES).flatMap((file) => {
    return CENSUS_LISTS.flatMap((list) => file[list].map((entry) => ({ list, ...entry })));
});
const ROWS: CensusRow[] = [...readRows(), ...readProofRows()];

const findRow = (id: string): CensusRow => {
    const row = ROWS.find((candidate) => candidate.id === id);
    if (row === undefined) {
        throw new Error(`The census points at the missing row ${id}`);
    }

    return row;
};

/** The stored legacy tree of a row, parsed when the row stores it as JSON text. */
const readStoredTree = ({ legacy }: CensusRow): unknown => {
    if (typeof legacy === 'string') {
        return JSON.parse(legacy);
    }

    return legacy;
};

const expectTreatment = (entry: CensusEntry, row: CensusRow): void => {
    switch (entry.treatment) {
        case 'identity':
            // A row leaves out the exact outcome.
            expect(row.outcome).toBeUndefined();
            expect(row.written).toStrictEqual(readStoredTree(row));
            return;
        case 'normalised':
            expect(NORMALISATIONS).toContain(entry.normalisation);
            expect(row.written).toBeDefined();
            expect(row.written).not.toStrictEqual(readStoredTree(row));
            return;
        case 'approved-fallback':
            expect(entry.reason).not.toBe('');
            return;
    }
};

describe('production census checklist', () => {
    it.each(CENSUS_LISTS)('should list features of the census %s', (list) => {
        expect(CENSUS.filter((entry) => entry.list === list).length).toBeGreaterThan(0);
    });

    for (const entry of CENSUS) {
        it(`should cover the ${entry.list} feature ${entry.feature} with ${entry.row} as ${entry.treatment}`, () => {
            expectTreatment(entry, findRow(entry.row));
        });
    }

    it('should store the escaped text row with a JSON unicode escape', () => {
        expect(findRow(ESCAPED_TEXT_ROW_ID).legacy).toContain(JSON_UNICODE_ESCAPE);
    });
});
