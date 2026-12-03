/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { convertLegacyRichText } from './convertLegacyRichText';
import { LEGACY_FIXTURES } from './fixtures';
import { type LegacyRichTextTree, type MentionLookup, type ResolveMention } from './types';

const BYTES_PER_MEBIBYTE = 1024 * 1024;
const MAX_DOCUMENT_MEBIBYTES = 5;
const UNKNOWN_INLINE_COUNT = 20_000;
const SCANNED_STRING_KEYS = ['text', 'url', 'id', 'link'];
const MIN_SCANNED_LENGTH = 4;

const convertTree = (tree: LegacyRichTextTree, resolveMention?: ResolveMention) => {
    return convertLegacyRichText(JSON.stringify(tree), { resolveMention });
};

const collectSourceStrings = (value: unknown): string[] => {
    const strings: string[] = [];
    const pending: unknown[] = [value];

    while (pending.length > 0) {
        const current = pending.pop();
        if (typeof current !== 'object' || current === null) {
            continue;
        }

        for (const [key, child] of Object.entries(current)) {
            if (typeof child === 'string' && SCANNED_STRING_KEYS.includes(key) && child.length >= MIN_SCANNED_LENGTH) {
                strings.push(child);
            } else {
                pending.push(child);
            }
        }
    }

    return strings;
};

const readTextLeafMarks = (block: unknown, key: string): unknown[] => {
    const marks: unknown[] = [];
    const children: unknown = Reflect.get(Object(block), 'children');
    if (!Array.isArray(children)) {
        return marks;
    }

    for (const child of children) {
        if (Reflect.get(child, 'text') !== undefined) {
            marks.push(Reflect.get(child, key));
        }
    }

    return marks;
};

const readNested = (mark: unknown): unknown => Reflect.get(Object(mark), 'nested');

const treeFixtures = LEGACY_FIXTURES.filter((fixture) => fixture.legacy.startsWith('['));

describe('convertLegacyRichText fixtures', () => {
    it('should find the tree fixtures', () => {
        expect(treeFixtures.length).toBeGreaterThan(0);
    });
});

describe('convertLegacyRichText stored values', () => {
    it('should refuse a value over the byte limit before reading it', () => {
        const value = 'a'.repeat(MAX_DOCUMENT_MEBIBYTES * BYTES_PER_MEBIBYTE + 1);

        expect(convertLegacyRichText(value)).toEqual({
            outcome: 'unsupported',
            document: null,
            diagnostics: [{ code: 'limit-exceeded', path: [] }],
        });
    });

    it('should count bytes and not characters against the byte limit', () => {
        const value = '€'.repeat(Math.ceil((MAX_DOCUMENT_MEBIBYTES * BYTES_PER_MEBIBYTE) / 3) + 1);

        expect(convertLegacyRichText(value).outcome).toBe('unsupported');
    });
    it.todo('should return a value that is already a new-format document unchanged');
    it.todo('should validate the converted document against the plugins the editor can hold');
    it.todo('should keep a new-format document byte for byte');
});

describe('convertLegacyRichText mapping', () => {
    it('should map a resolved mention to a mention inline with its names', () => {
        const resolveMention: ResolveMention = (kind, id): MentionLookup => {
            return { status: 'resolved', username: `@${id}-${kind}`, name: 'Example Person' };
        };

        const result = convertTree(
            [
                {
                    type: 'p',
                    children: [
                        { type: 'mention', category: 'user', id: 7, children: [{ text: '' }] },
                        { type: 'mention', category: 'group', id: 'group-1', children: [{ text: '' }] },
                        { type: 'mention', category: 'all', id: 'all', children: [{ text: '' }] },
                    ],
                },
            ],
            resolveMention,
        );

        expect(result).toEqual({
            outcome: 'exact',
            document: {
                version: 1,
                blocks: [
                    {
                        type: 'paragraph',
                        children: [
                            { type: 'mention', id: '7', username: '@7-undefined', name: 'Example Person' },
                            {
                                type: 'mention',
                                id: 'group-1',
                                username: '@group-1-group',
                                name: 'Example Person',
                                kind: 'group',
                            },
                            { type: 'mention', id: 'all', username: '@all-all', name: 'Example Person', kind: 'all' },
                        ],
                    },
                ],
            },
            diagnostics: [],
        });
    });

    it('should keep a block with an extra property whole as an undeclared key', () => {
        const result = convertTree([{ type: 'p', lineHeight: 2, children: [{ text: 'Lorem' }] }]);

        expect(result.diagnostics).toEqual([{ code: 'unknown-property', path: [0] }]);
        expect(JSON.stringify(result.document?.blocks)).toBe(
            '[{"type":"paragraph","lineHeight":2,"children":[{"text":"Lorem"}]}]',
        );
    });

    it('should give every line part of a leaf its own copy of an unknown mark', () => {
        const result = convertTree([{ type: 'p', children: [{ text: 'a\nb\nc', x: { nested: [1] } }] }]);

        expect(result.outcome).toBe('requires-review');
        const marks = readTextLeafMarks(result.document?.blocks[0], 'x');

        expect(marks).toEqual([{ nested: [1] }, { nested: [1] }, { nested: [1] }]);
        expect(marks[0]).not.toBe(marks[1]);
        expect(readNested(marks[0])).not.toBe(readNested(marks[1]));
    });

    it('should keep a tree of many unknown inline elements with extra keys under the copy limit', () => {
        const children = Array.from({ length: UNKNOWN_INLINE_COUNT }, (_, index) => ({
            type: 'emoji',
            first: index,
            second: 'two',
            third: [3],
            children: [{ text: '' }],
        }));
        const result = convertTree([{ type: 'p', children }]);

        expect(result.outcome).toBe('requires-review');
        expect(result.diagnostics).toHaveLength(UNKNOWN_INLINE_COUNT);
    });

    it.each(['inactive', 'later'])(
        'should keep the break column value %j other than active as an undeclared key',
        (breakAfterColumn) => {
            const result = convertTree([{ type: 'p', breakAfterColumn, children: [{ text: 'Lorem' }] }]);

            expect(result.diagnostics).toEqual([{ code: 'unknown-property', path: [0] }]);
            expect(JSON.stringify(result.document?.blocks)).toBe(
                JSON.stringify([{ type: 'paragraph', breakAfterColumn, children: [{ text: 'Lorem' }] }]),
            );
        },
    );
});

describe('convertLegacyRichText alignment', () => {
    it.todo('should write start and end back by the first strong character of the block');
    it.todo('should keep center and justify in either direction');

    it.each(['start', 'end', 'Left', ''])(
        'should keep the alignment %j outside the four unchanged and review it',
        (align) => {
            const result = convertTree([{ type: 'p', align, children: [{ text: 'Lorem' }] }]);

            expect(result.outcome).toBe('requires-review');
            expect(result.diagnostics).toEqual([{ code: 'unknown-property', path: [0] }]);
            expect(JSON.stringify(result.document?.blocks)).toBe(
                JSON.stringify([{ type: 'paragraph', align, children: [{ text: 'Lorem' }] }]),
            );
        },
    );
});

describe('convertLegacyRichText diagnostics', () => {
    it.each(treeFixtures)('should keep text, urls and ids of the fixture $id out of its diagnostics', (fixture) => {
        const result = convertLegacyRichText(fixture.legacy);
        const diagnostics = JSON.stringify(result.diagnostics);
        const parsed: unknown = JSON.parse(fixture.legacy);

        for (const source of collectSourceStrings(parsed)) {
            expect(diagnostics).not.toContain(source);
        }
    });
});

describe('convertLegacyRichText prototype keys', () => {
    it.each(['__proto__', 'constructor', 'prototype', 'toString'])(
        'should keep the key %s as plain data and leave prototypes untouched',
        (key) => {
            const value = `[{"type":"p","${key}":{"polluted":true},"children":[{"text":"Lorem","${key}":{"polluted":true}}]}]`;
            const result = convertLegacyRichText(value);
            const block = result.document?.blocks[0];

            expect(result.outcome).toBe('requires-review');
            expect(result.diagnostics).toEqual([
                { code: 'unknown-property', path: [0] },
                { code: 'unknown-property', path: [0, 0] },
            ]);
            expect(block).toBeDefined();
            expect(Object.getPrototypeOf(block)).toBe(Object.prototype);
            expect(Object.keys(block ?? {})).toContain(key);
            expect(Reflect.get({}, 'polluted')).toBeUndefined();
        },
    );

    it('should keep a __proto__ key inside an unknown element as plain data', () => {
        const value = '[{"type":"emoji","__proto__":{"polluted":true},"children":[{"text":""}]}]';
        const block = convertLegacyRichText(value).document?.blocks[0];

        expect(Object.getPrototypeOf(block)).toBe(Object.prototype);
        expect(Object.keys(block ?? {})).toEqual(['type', '__proto__', 'children']);
        expect(Reflect.get({}, 'polluted')).toBeUndefined();
    });
});

describe('convertLegacyRichText check items', () => {
    it.each([-1, 1.5, '2', null])(
        'should read the indent %j as the base level and keep it as an undeclared key',
        (indent) => {
            const result = convertTree([{ type: 'checkbox-item', indent, children: [{ text: 'Item' }] }]);

            expect(result.diagnostics).toEqual([{ code: 'unknown-property', path: [0] }]);
            expect(JSON.stringify(result.document?.blocks)).toBe(
                JSON.stringify([
                    {
                        type: 'checkList',
                        children: [
                            {
                                type: 'checkItem',
                                indent,
                                children: [{ type: 'paragraph', children: [{ text: 'Item' }] }],
                            },
                        ],
                    },
                ]),
            );
        },
    );
});

describe('convertLegacyRichText determinism', () => {
    it.each(LEGACY_FIXTURES)('should give identical output for the fixture $id on every run', (fixture) => {
        const first = JSON.stringify(convertLegacyRichText(fixture.legacy));
        const second = JSON.stringify(convertLegacyRichText(fixture.legacy));

        expect(second).toBe(first);
    });
});
