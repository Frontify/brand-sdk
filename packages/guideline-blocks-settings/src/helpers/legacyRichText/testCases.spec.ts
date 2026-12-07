/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { convertLegacyRichText } from './convertLegacyRichText';
import { type TestCaseRow, readRows, toExpectedRead, toStoredValue } from './testCases';
import { toLegacyPlainText } from './toLegacyPlainText';
import { toLegacyRichText } from './toLegacyRichText';
import { type MentionLookup, type MentionText, type ResolveMention } from './types';

const PERSON_KIND = 'person';
const UNKNOWN_MENTION: MentionLookup = { status: 'unknown' };
/** The keys whose values are source content that a diagnostic must never hold. */
const SOURCE_TEXT_KEYS = ['text', 'href', 'color'];

const mentionText: MentionText = (kind, id) => `${kind ?? PERSON_KIND}:${id}`;

const toResolveMention = ({ mentions }: TestCaseRow): ResolveMention | undefined => {
    if (mentions === undefined) {
        return undefined;
    }

    return (_kind, id) => mentions[id] ?? UNKNOWN_MENTION;
};

const expectReadSide = (row: TestCaseRow): void => {
    const result = convertLegacyRichText(toStoredValue(row), { resolveMention: toResolveMention(row) });

    expect(result).toStrictEqual(toExpectedRead(row));
    if (row.plainText !== undefined) {
        expect(toLegacyPlainText(toStoredValue(row), { mentionText })).toStrictEqual(row.plainText);
    }
};

const expectWriteSide = (row: TestCaseRow, written: unknown[]): void => {
    const { writeDiagnostics = [] } = row;
    let storedDocument: unknown = { version: 1, blocks: row.document };
    if ('storedDocument' in row) {
        storedDocument = row.storedDocument;
    }

    let outcome = 'exact';
    if (writeDiagnostics.length > 0) {
        outcome = 'lossy';
    }

    // Reflect.apply because a stored document can be any JSON, not only the open document type.
    const result: unknown = Reflect.apply(toLegacyRichText, undefined, [storedDocument, { columns: row.columns }]);

    expect(result).toStrictEqual({ outcome, value: written, diagnostics: writeDiagnostics });
    // Walking the stored document as JSON visits every text, link address and colour it holds.
    JSON.stringify(storedDocument, (key, value: unknown) => {
        if (SOURCE_TEXT_KEYS.includes(key) && typeof value === 'string' && value !== '') {
            expect(JSON.stringify(writeDiagnostics)).not.toContain(value);
        }

        return value;
    });
};

describe('legacy rich text test case rows', () => {
    for (const row of readRows()) {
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
