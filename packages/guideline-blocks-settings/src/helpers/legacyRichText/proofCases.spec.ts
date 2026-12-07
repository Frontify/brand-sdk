/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { convertLegacyRichText } from './convertLegacyRichText';
import { type ProofRow, readProofRows } from './proofCases';
import { toLegacyRichText } from './toLegacyRichText';
import { type MentionLookup, type ResolveMention, type ToLegacyRichTextResult } from './types';

type WriteOutcome = ToLegacyRichTextResult['outcome'];
type ExpectedWrite =
    | { outcome: Exclude<WriteOutcome, 'not-reversible'>; value: unknown[]; diagnostics: unknown[] }
    | { outcome: Extract<WriteOutcome, 'not-reversible'>; diagnostics: unknown[] };

const UNKNOWN_MENTION: MentionLookup = { status: 'unknown' };
const DIAGNOSTIC_KEYS = ['code', 'path'];

const toResolveMention = ({ mentions }: ProofRow): ResolveMention | undefined => {
    if (mentions === undefined) {
        return undefined;
    }

    return (_kind, id) => mentions[id] ?? UNKNOWN_MENTION;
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

const expectCodeAndPathOnly = (diagnostics: object[]): void => {
    for (const diagnostic of diagnostics) {
        expect(Object.keys(diagnostic)).toEqual(DIAGNOSTIC_KEYS);
    }
};

const expectReadSide = (row: ProofRow): void => {
    const { outcome = 'exact', document, diagnostics = [] } = row;
    const result = convertLegacyRichText(JSON.stringify(row.legacy), { resolveMention: toResolveMention(row) });

    expect(result).toStrictEqual({ outcome, document: { version: 1, blocks: document }, diagnostics });
    expectCodeAndPathOnly(result.diagnostics);
};

const expectWriteSide = ({ document, writeDiagnostics = [] }: ProofRow, written: unknown[] | null): void => {
    // Reflect.apply because a row's document is any JSON, not only the open document type.
    const result: unknown = Reflect.apply(toLegacyRichText, undefined, [{ version: 1, blocks: document }]);

    expect(result).toStrictEqual(toExpectedWrite(written, writeDiagnostics));
    expectCodeAndPathOnly(writeDiagnostics);
};

describe('legacy rich text proof rows', () => {
    for (const row of readProofRows()) {
        it(`should ${row.description} (${row.id})`, () => {
            if (row.legacy !== undefined) {
                expectReadSide(row);
            }

            if (row.written !== undefined) {
                expectWriteSide(row, row.written);
            }
        });
    }
});
