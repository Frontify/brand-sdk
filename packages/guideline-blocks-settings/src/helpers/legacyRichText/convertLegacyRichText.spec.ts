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

const checkItem = (indent: number, text: string): LegacyRichTextTree[number] => ({
    type: 'checkbox-item',
    indent,
    children: [{ text }],
});

const treeFixtures = LEGACY_FIXTURES.filter((fixture) => fixture.legacy.startsWith('['));
const reviewFixtures = LEGACY_FIXTURES.filter((fixture) => fixture.expectedOutcome === 'requires-review');
const refusedFixtures = LEGACY_FIXTURES.filter(
    (fixture) => fixture.expectedOutcome === 'unsupported' || fixture.expectedOutcome === 'invalid',
);

describe('convertLegacyRichText fixtures', () => {
    it.each([
        { name: 'tree', fixtures: treeFixtures },
        { name: 'review', fixtures: reviewFixtures },
        { name: 'refused', fixtures: refusedFixtures },
    ])('should find the $name fixtures', ({ fixtures }) => {
        expect(fixtures.length).toBeGreaterThan(0);
    });
});

describe('convertLegacyRichText stored values', () => {
    it.each([
        { name: 'undefined', value: undefined },
        { name: 'null', value: null },
        { name: 'an empty string', value: '' },
        { name: 'the string null', value: 'null' },
        { name: 'a lone line break tag', value: '<br />' },
        { name: 'an empty list', value: '[]' },
    ])('should read $name as an empty document (MIG-12)', ({ value }) => {
        expect(convertLegacyRichText(value)).toEqual({
            outcome: 'exact',
            document: { version: 1, blocks: [] },
            diagnostics: [],
        });
    });

    it('should refuse a value over the byte limit before reading it (MIG-12)', () => {
        const value = 'a'.repeat(MAX_DOCUMENT_MEBIBYTES * BYTES_PER_MEBIBYTE + 1);

        expect(convertLegacyRichText(value)).toEqual({
            outcome: 'unsupported',
            document: null,
            diagnostics: [{ code: 'limit-exceeded', path: [] }],
        });
    });

    it('should count bytes and not characters against the byte limit (MIG-12)', () => {
        const value = '€'.repeat(Math.ceil((MAX_DOCUMENT_MEBIBYTES * BYTES_PER_MEBIBYTE) / 3) + 1);

        expect(convertLegacyRichText(value).outcome).toBe('unsupported');
    });

    it.todo('should return a value that is already a new-format document unchanged (MIG-12)');
    it.todo('should validate the converted document against the plugins the editor can hold (MIG-18)');
    it.todo('should keep a new-format document byte for byte (MIG-21)');
});

describe('convertLegacyRichText mapping', () => {
    it('should map a resolved mention to a mention inline with its names (MIG-13)', () => {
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

    it('should accept the stored value of a mention without reporting it or copying it (MIG-13)', () => {
        const resolveMention: ResolveMention = (): MentionLookup => {
            return { status: 'resolved', username: '@ada', name: 'Ada' };
        };

        const result = convertTree(
            [
                {
                    type: 'p',
                    children: [
                        {
                            type: 'mention',
                            value: 'Old Label',
                            category: 'user',
                            id: 'user-1',
                            children: [{ text: '' }],
                        },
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
                    { type: 'paragraph', children: [{ type: 'mention', id: 'user-1', username: '@ada', name: 'Ada' }] },
                ],
            },
            diagnostics: [],
        });
        expect(JSON.stringify(result.document)).not.toContain('Old Label');
    });

    it.each([{ value: { a: 1 } }, { value: 5 }, { value: null }, { value: ['x'] }])(
        'should report a mention value of $value that is not text (MIG-13)',
        ({ value }) => {
            const resolveMention: ResolveMention = (): MentionLookup => {
                return { status: 'resolved', username: '@ada', name: 'Ada' };
            };

            const result = convertTree(
                [
                    {
                        type: 'p',
                        children: [
                            { type: 'mention', value, category: 'user', id: 'user-1', children: [{ text: '' }] },
                        ],
                    },
                ],
                resolveMention,
            );

            expect(result.diagnostics).toEqual([{ code: 'unknown-property', path: [0, 0] }]);
        },
    );

    it('should accept a mention without a value (MIG-13)', () => {
        const resolveMention: ResolveMention = (): MentionLookup => {
            return { status: 'resolved', username: '@ada', name: 'Ada' };
        };

        const result = convertTree(
            [{ type: 'p', children: [{ type: 'mention', category: 'user', id: 'user-1', children: [{ text: '' }] }] }],
            resolveMention,
        );

        expect(result.outcome).toBe('exact');
        expect(result.diagnostics).toEqual([]);
    });

    it('should review a mention the resolver does not know (MIG-13)', () => {
        const result = convertTree(
            [
                {
                    type: 'p',
                    children: [{ type: 'mention', category: 'group', id: 'group-9', children: [{ text: '' }] }],
                },
            ],
            () => ({ status: 'unknown' }),
        );

        expect(result.diagnostics).toEqual([{ code: 'mention-unresolved', path: [0, 0] }]);
        expect(result.document?.blocks).toEqual([
            {
                type: 'paragraph',
                children: [{ type: 'mention', id: 'group-9', username: '', name: '', kind: 'group' }],
            },
        ]);
    });

    it('should use the stored value as the name when the resolver does not know the mention (Q6, MIG-13)', () => {
        const result = convertTree(
            [
                {
                    type: 'p',
                    children: [
                        {
                            type: 'mention',
                            value: 'Old Label',
                            category: 'user',
                            id: 'user-1',
                            children: [{ text: '' }],
                        },
                    ],
                },
            ],
            () => ({ status: 'unknown' }),
        );

        expect(result.diagnostics).toEqual([{ code: 'mention-unresolved', path: [0, 0] }]);
        expect(result.document?.blocks).toEqual([
            { type: 'paragraph', children: [{ type: 'mention', id: 'user-1', username: '', name: 'Old Label' }] },
        ]);
    });

    it('should keep the resolver names over the stored value for a resolved mention (Q6, MIG-13)', () => {
        const result = convertTree(
            [
                {
                    type: 'p',
                    children: [
                        {
                            type: 'mention',
                            value: 'Old Label',
                            category: 'user',
                            id: 'user-1',
                            children: [{ text: '' }],
                        },
                    ],
                },
            ],
            () => ({ status: 'resolved', username: '@ada', name: 'Ada' }),
        );

        expect(result.diagnostics).toEqual([]);
        expect(result.document?.blocks).toEqual([
            { type: 'paragraph', children: [{ type: 'mention', id: 'user-1', username: '@ada', name: 'Ada' }] },
        ]);
    });

    it('should leave the name empty when an unresolved mention has a value that is not text (Q6, MIG-13)', () => {
        const result = convertTree(
            [
                {
                    type: 'p',
                    children: [{ type: 'mention', value: 5, category: 'user', id: 'user-1', children: [{ text: '' }] }],
                },
            ],
            () => ({ status: 'unknown' }),
        );

        expect(result.diagnostics).toEqual([
            { code: 'unknown-property', path: [0, 0] },
            { code: 'mention-unresolved', path: [0, 0] },
        ]);
        expect(result.document?.blocks).toEqual([
            { type: 'paragraph', children: [{ type: 'mention', id: 'user-1', username: '', name: '' }] },
        ]);
    });

    it('should keep a block with an extra property whole as an undeclared key (MIG-13)', () => {
        const result = convertTree([{ type: 'p', lineHeight: 2, children: [{ text: 'Lorem' }] }]);

        expect(result.diagnostics).toEqual([{ code: 'unknown-property', path: [0] }]);
        expect(JSON.stringify(result.document?.blocks)).toBe(
            '[{"type":"paragraph","lineHeight":2,"children":[{"text":"Lorem"}]}]',
        );
    });

    it('should give every line part of a leaf its own copy of an unknown mark (MIG-13)', () => {
        const result = convertTree([{ type: 'p', children: [{ text: 'a\nb\nc', x: { nested: [1] } }] }]);

        expect(result.outcome).toBe('requires-review');
        const marks = readTextLeafMarks(result.document?.blocks[0], 'x');

        expect(marks).toEqual([{ nested: [1] }, { nested: [1] }, { nested: [1] }]);
        expect(marks[0]).not.toBe(marks[1]);
        expect(readNested(marks[0])).not.toBe(readNested(marks[1]));
    });

    it('should keep a tree of many unknown inline elements with extra keys under the copy limit (MIG-13)', () => {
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

    it('should keep a break column value other than active or inactive as an undeclared key (MIG-13)', () => {
        const result = convertTree([{ type: 'p', breakAfterColumn: 'later', children: [{ text: 'Lorem' }] }]);

        expect(result.diagnostics).toEqual([{ code: 'unknown-property', path: [0] }]);
        expect(JSON.stringify(result.document?.blocks)).toBe(
            '[{"type":"paragraph","breakAfterColumn":"later","children":[{"text":"Lorem"}]}]',
        );
    });
});

describe('convertLegacyRichText alignment', () => {
    it.todo('should write start and end back by the first strong character of the block (MIG-14)');
    it.todo('should keep center and justify in either direction (MIG-14)');

    it.each(['start', 'end', 'Left', ''])(
        'should keep the alignment %j outside the four unchanged and review it (MIG-14)',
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
    it.each(reviewFixtures)('should report the review code of the fixture $id (MIG-19)', (fixture) => {
        const result = convertLegacyRichText(fixture.legacy);

        expect(result.outcome).toBe('requires-review');
        expect(result.diagnostics).toEqual(fixture.expectedDiagnostics);
    });

    it.each(refusedFixtures)(
        'should report the code of the refused fixture $id without a document (MIG-20)',
        (fixture) => {
            const result = convertLegacyRichText(fixture.legacy);

            expect(result.outcome).toBe(fixture.expectedOutcome);
            expect(result.document).toBeNull();
            expect(result.diagnostics).toEqual(fixture.expectedDiagnostics);
        },
    );

    it.each(treeFixtures)(
        'should keep text, urls and ids of the fixture $id out of its diagnostics (MIG-22)',
        (fixture) => {
            const result = convertLegacyRichText(fixture.legacy);
            const diagnostics = JSON.stringify(result.diagnostics);
            const parsed: unknown = JSON.parse(fixture.legacy);

            for (const source of collectSourceStrings(parsed)) {
                expect(diagnostics).not.toContain(source);
            }
        },
    );
});

describe('convertLegacyRichText check items', () => {
    it('should nest an item more than one level deeper exactly one level and review the jump (MIG-24)', () => {
        const result = convertTree([checkItem(1, 'One'), checkItem(4, 'Jumped'), checkItem(2, 'Back')]);

        expect(result.diagnostics).toEqual([{ code: 'indent-jump', path: [1] }]);
        expect(JSON.stringify(result.document)).toBe(
            JSON.stringify({
                version: 1,
                blocks: [
                    {
                        type: 'checkList',
                        children: [
                            {
                                type: 'checkItem',
                                children: [
                                    { type: 'paragraph', children: [{ text: 'One' }] },
                                    {
                                        type: 'checkList',
                                        children: [
                                            {
                                                type: 'checkItem',
                                                children: [{ type: 'paragraph', children: [{ text: 'Jumped' }] }],
                                            },
                                            {
                                                type: 'checkItem',
                                                children: [{ type: 'paragraph', children: [{ text: 'Back' }] }],
                                            },
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                ],
            }),
        );
    });

    it.each([0, -1, 1.5, '2', null])(
        'should read the indent %j as level one and keep it as an undeclared key (MIG-24)',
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
    it.each(LEGACY_FIXTURES)('should give identical output for the fixture $id on every run (MIG-21)', (fixture) => {
        const first = JSON.stringify(convertLegacyRichText(fixture.legacy));
        const second = JSON.stringify(convertLegacyRichText(fixture.legacy));

        expect(second).toBe(first);
    });
});
