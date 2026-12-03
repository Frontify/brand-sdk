/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { convertLegacyRichText } from './convertLegacyRichText';
import {
    type ReadSide,
    type WriteSide,
    parseCensusEntry,
    parseRow,
    readRows,
    readRowsOfTag,
    readSideOf,
    toStoredValue,
    writeSideOf,
} from './testCases';
import { toLegacyPlainText } from './toLegacyPlainText';
import { toLegacyRichText } from './toLegacyRichText';
import { type MentionText, type ResolveMention } from './types';

const ROW_TAGS = ['a-read-core', 'b-read-inline', 'c-write'] as const;
const PERSON_KIND = 'person';

const mentionText: MentionText = (kind, id) => `${kind ?? PERSON_KIND}:${id}`;

const readResolveMention = (read: ReadSide): ResolveMention | undefined => {
    const { mentions } = read;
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

const expectReadSide = (read: ReadSide): void => {
    const result = convertLegacyRichText(toStoredValue(read.input), { resolveMention: readResolveMention(read) });

    expect(result).toStrictEqual({ outcome: read.outcome, document: read.document, diagnostics: read.diagnostics });

    if (read.plainText !== undefined) {
        expect(toLegacyPlainText(toStoredValue(read.input), { mentionText })).toStrictEqual(read.plainText);
    }
};

const expectWriteSide = (write: WriteSide): void => {
    // Reflect.apply because a stored document can be any JSON, not only the open document type.
    const result: unknown = Reflect.apply(toLegacyRichText, undefined, [
        write.storedDocument,
        { columns: write.columns },
    ]);

    expect(result).toStrictEqual({ outcome: write.outcome, value: write.written, diagnostics: write.diagnostics });
};

describe('legacy rich text test case rows', () => {
    it.each(ROW_TAGS)('should find the rows of the tag %s', (tag) => {
        expect(readRowsOfTag(tag).length).toBeGreaterThan(0);
    });

    for (const row of readRows()) {
        it(`should ${row.description} (${row.id})`, () => {
            const read = readSideOf(row);
            if (read !== undefined) {
                expectReadSide(read);
            }

            const write = writeSideOf(row);
            if (write !== undefined) {
                expectWriteSide(write);
            }
        });
    }
});

const ROW_ID = 'lorem/ipsum/dolor';
const LOREM_DESCRIPTION = 'lorem ipsum dolor sit amet';
const LOREM_TREE = [{ text: 'Lorem ipsum' }];
const LOREM_BLOCKS = [{ type: 'paragraph', children: [{ text: 'Lorem ipsum' }] }];
const LOREM_DIAGNOSTICS = [{ code: 'lorem', path: [0] }];

const READ_RECORD = { description: LOREM_DESCRIPTION, legacy: LOREM_TREE, document: LOREM_BLOCKS };
const WRITE_RECORD = { description: LOREM_DESCRIPTION, document: LOREM_BLOCKS, written: LOREM_TREE };
const CENSUS_RECORD = { feature: 'Lorem', row: ROW_ID, treatment: 'identity' };

describe('test case row reader', () => {
    it('should reject an unknown key on a row', () => {
        expect(() => parseRow(ROW_ID, { ...READ_RECORD, dolor: 'sit' })).toThrow('unknown keys dolor');
    });

    it('should reject a row with neither a read side nor a write side', () => {
        expect(() => parseRow(ROW_ID, { description: LOREM_DESCRIPTION, document: LOREM_BLOCKS })).toThrow(
            'a row needs a read side',
        );
    });

    it('should reject an explicit exact outcome, which a row leaves out', () => {
        expect(() => parseRow(ROW_ID, { ...READ_RECORD, outcome: 'exact' })).toThrow('"outcome" must be one of');
    });

    it('should reject a document with the outcome unsupported', () => {
        expect(() => parseRow(ROW_ID, { ...READ_RECORD, outcome: 'unsupported' })).toThrow('document must be absent');
    });

    it('should reject a read row without a document with the outcome exact', () => {
        const { document: _document, ...record } = READ_RECORD;

        expect(() => parseRow(ROW_ID, record)).toThrow('"document" must be a list');
    });

    it('should reject an empty list of diagnostics, which a row leaves out', () => {
        expect(() => parseRow(ROW_ID, { ...READ_RECORD, diagnostics: [] })).toThrow('"diagnostics" must be left out');
    });

    it('should reject legacy beside noValue', () => {
        expect(() => parseRow(ROW_ID, { ...READ_RECORD, noValue: true })).toThrow('legacy must be absent');
    });

    it('should reject columns on a row without written', () => {
        expect(() => parseRow(ROW_ID, { ...READ_RECORD, columns: 2 })).toThrow('columns must be absent');
    });

    it('should reject a stored document on a row with a read side', () => {
        expect(() => parseRow(ROW_ID, { ...READ_RECORD, ...WRITE_RECORD, storedDocument: {} })).toThrow(
            'storedDocument must be absent',
        );
    });

    it('should reject a plain text that is neither a string nor null', () => {
        expect(() => parseRow(ROW_ID, { ...READ_RECORD, plainText: 1 })).toThrow('"plainText" must be a string');
    });

    it('should reject a mentions answer without a name', () => {
        const record = { ...READ_RECORD, mentions: { 'user-1': { username: 'lorem' } } };

        expect(() => parseRow(ROW_ID, record)).toThrow('"mentions" answer for user-1');
    });

    it('should reject a mentions answer with an unknown key', () => {
        const mentions = { 'user-1': { username: 'lorem', name: 'Lorem Ipsum', dolor: 'sit' } };

        expect(() => parseRow(ROW_ID, { ...READ_RECORD, mentions })).toThrow('unknown keys dolor');
    });

    it('should parse a read-and-write row with mentions and derive a lossy write outcome', () => {
        const mentions = { 'user-1': { username: 'lorem', name: 'Lorem Ipsum' } };
        const record = { ...READ_RECORD, mentions, written: LOREM_TREE, writeDiagnostics: LOREM_DIAGNOSTICS };

        expect(parseRow(ROW_ID, record)).toStrictEqual({
            id: ROW_ID,
            description: LOREM_DESCRIPTION,
            kind: 'read-and-write',
            read: {
                input: { kind: 'stored', legacy: LOREM_TREE },
                mentions: new Map([['user-1', { username: 'lorem', name: 'Lorem Ipsum' }]]),
                outcome: 'exact',
                document: { version: 1, blocks: LOREM_BLOCKS },
                diagnostics: [],
                plainText: undefined,
            },
            write: {
                storedDocument: { version: 1, blocks: LOREM_BLOCKS },
                columns: undefined,
                outcome: 'lossy',
                written: LOREM_TREE,
                diagnostics: LOREM_DIAGNOSTICS,
            },
        });
    });

    it('should parse a write-only row whose input is not a document', () => {
        const { document: _document, ...record } = WRITE_RECORD;

        expect(parseRow(ROW_ID, { ...record, storedDocument: 'lorem' })).toStrictEqual({
            id: ROW_ID,
            description: LOREM_DESCRIPTION,
            kind: 'write',
            write: {
                storedDocument: 'lorem',
                columns: undefined,
                outcome: 'exact',
                written: LOREM_TREE,
                diagnostics: [],
            },
        });
    });

    it('should reject a census entry with the treatment normalised and no normalisation', () => {
        expect(() => parseCensusEntry('comments', 0, { ...CENSUS_RECORD, treatment: 'normalised' })).toThrow(
            '"normalisation" must be one of',
        );
    });

    it('should reject a reason on a census entry with the treatment identity', () => {
        expect(() => parseCensusEntry('comments', 0, { ...CENSUS_RECORD, reason: 'Lorem' })).toThrow(
            'unknown keys reason',
        );
    });
});
