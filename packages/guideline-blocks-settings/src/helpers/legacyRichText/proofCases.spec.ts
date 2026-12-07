/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { convertLegacyRichText } from './convertLegacyRichText';
import { type ProofRow, readProofRows } from './proofCases';
import { toLegacyRichText } from './toLegacyRichText';
import {
    type ConvertLegacyRichTextResult,
    type LegacyRichTextDiagnostic,
    type LegacyRichTextTree,
    type MentionLookup,
    type ResolveMention,
    type ToLegacyRichTextResult,
} from './types';

type ExpectedRead = {
    outcome: ConvertLegacyRichTextResult['outcome'];
    document: unknown;
    diagnostics: LegacyRichTextDiagnostic<string>[];
};
type WriteOutcome = ToLegacyRichTextResult['outcome'];
type ExpectedWrite =
    | { outcome: Exclude<WriteOutcome, 'not-reversible'>; value: unknown[]; diagnostics: unknown[] }
    | { outcome: Extract<WriteOutcome, 'not-reversible'>; diagnostics: unknown[] };

const EXACT_OUTCOME = 'exact';
const UNKNOWN_MENTION: MentionLookup = { status: 'unknown' };
const DIAGNOSTIC_KEYS = ['code', 'path'];

const toResolveMention = ({ mentions }: ProofRow): ResolveMention | undefined => {
    if (mentions === undefined) {
        return undefined;
    }

    return (_kind, id) => mentions[id] ?? UNKNOWN_MENTION;
};

const toStoredValue = (legacy: string | LegacyRichTextTree): string => {
    if (typeof legacy === 'string') {
        return legacy;
    }

    return JSON.stringify(legacy);
};

const toExpectedRead = ({ outcome, document, diagnostics = [] }: ProofRow): ExpectedRead => {
    if (outcome === 'unsupported' || outcome === 'invalid') {
        return { outcome, document: null, diagnostics };
    }

    return { outcome: outcome ?? EXACT_OUTCOME, document: { version: 1, blocks: document }, diagnostics };
};

const toExpectedWrite = (written: unknown[] | null, diagnostics: unknown[]): ExpectedWrite => {
    if (written === null) {
        return { outcome: 'not-reversible', diagnostics };
    }

    if (diagnostics.length > 0) {
        return { outcome: 'lossy', value: written, diagnostics };
    }

    return { outcome: 'exact', value: written, diagnostics };
};

const expectCodeAndNumericPathOnly = (diagnostics: LegacyRichTextDiagnostic<string>[]): void => {
    for (const diagnostic of diagnostics) {
        expect(Object.keys(diagnostic)).toEqual(DIAGNOSTIC_KEYS);
        for (const element of diagnostic.path) {
            expect(typeof element).toBe('number');
        }
    }
};

const expectReadSide = (row: ProofRow, legacy: string | LegacyRichTextTree): void => {
    const result = convertLegacyRichText(toStoredValue(legacy), { resolveMention: toResolveMention(row) });

    expect(result).toStrictEqual(toExpectedRead(row));
    expectCodeAndNumericPathOnly(result.diagnostics);
};

const expectWriteSide = ({ document, writeDiagnostics = [] }: ProofRow, written: unknown[] | null): void => {
    // Reflect.apply because a row's document is any JSON, not only the open document type.
    const result: unknown = Reflect.apply(toLegacyRichText, undefined, [{ version: 1, blocks: document }]);

    expect(result).toStrictEqual(toExpectedWrite(written, writeDiagnostics));
    expectCodeAndNumericPathOnly(writeDiagnostics);
};

describe('legacy rich text proof rows', () => {
    for (const row of readProofRows()) {
        it(`should ${row.description} (${row.id})`, () => {
            if (row.legacy === undefined && row.written === undefined) {
                throw new Error(`The row ${row.id} has no read or write side`);
            }

            if (row.legacy !== undefined) {
                expectReadSide(row, row.legacy);
            }

            if (row.written !== undefined) {
                expectWriteSide(row, row.written);
            }
        });
    }
});
