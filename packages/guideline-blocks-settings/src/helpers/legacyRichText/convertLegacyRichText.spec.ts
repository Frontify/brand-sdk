/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { convertLegacyRichText } from './convertLegacyRichText';
import { LEGACY_FIXTURES } from './fixtures';
import { type LegacyRichTextTree } from './types';

const BYTES_PER_MEBIBYTE = 1024 * 1024;
const MAX_DOCUMENT_MEBIBYTES = 5;
const INDENTED_CHECK_ITEM_INDENTS = [undefined, 1, 2, 1, undefined];
const CHECK_ITEM_NAMES = ['A', 'B', 'C'];
const UNKNOWN_INLINE_COUNT = 20_000;
const SCANNED_STRING_KEYS = ['text', 'url', 'id', 'link'];
const MIN_SCANNED_LENGTH = 4;

const convertTree = (tree: LegacyRichTextTree) => {
    return convertLegacyRichText(JSON.stringify(tree));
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

const checkItem = (indent: number | undefined, text: string): LegacyRichTextTree[number] => ({
    type: 'checkbox-item',
    indent,
    children: [{ text }],
});

const checkParagraph = (text: string) => ({ type: 'paragraph', children: [{ text }] });

const checkItemBlock = (text: string, nestedLists: unknown[] = []) => ({
    type: 'checkItem',
    children: [checkParagraph(text), ...nestedLists],
});

const checkListBlock = (items: unknown[]) => ({ type: 'checkList', children: items });

const CHECK_B_AND_C_UNDER_A = checkListBlock([
    checkItemBlock('A', [checkListBlock([checkItemBlock('B'), checkItemBlock('C')])]),
]);

const treeFixtures = LEGACY_FIXTURES.filter((fixture) => fixture.legacy.startsWith('['));
const reviewFixtures = LEGACY_FIXTURES.filter((fixture) => fixture.expectedOutcome === 'requires-review');
const refusedFixtures = LEGACY_FIXTURES.filter(
    (fixture) => fixture.expectedOutcome === 'unsupported' || fixture.expectedOutcome === 'invalid',
);

describe('convertLegacyRichText stored values', () => {
    it.each([
        { name: 'undefined', value: undefined },
        { name: 'null', value: null },
        { name: 'an empty string', value: '' },
        { name: 'the string null', value: 'null' },
        { name: 'a lone line break tag', value: '<br />' },
        { name: 'an empty list', value: '[]' },
    ])('should read $name as an empty document', ({ value }) => {
        expect(convertLegacyRichText(value)).toEqual({
            outcome: 'exact',
            document: { version: 1, blocks: [] },
            diagnostics: [],
        });
    });

    it.each(['42', '"text"', '{"version":1,"blocks":[]}', 'true'])(
        'should refuse the JSON value %s that is not a list',
        (value) => {
            expect(convertLegacyRichText(value)).toEqual({
                outcome: 'invalid',
                document: null,
                diagnostics: [{ code: 'invalid-value', path: [] }],
            });
        },
    );

    it.each(['Lorem ipsum', '<p>Lorem <strong>ipsum</strong></p>', '[{"type":'])(
        'should not read the string %s as JSON and report it as an html value',
        (value) => {
            expect(convertLegacyRichText(value)).toEqual({
                outcome: 'unsupported',
                document: null,
                diagnostics: [{ code: 'html-value', path: [] }],
            });
        },
    );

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
});

describe('convertLegacyRichText mapping', () => {
    it.each(LEGACY_FIXTURES.filter((fixture) => fixture.expectedDocument !== undefined))(
        'should convert the fixture $id to its expected document',
        ({ legacy, expectedOutcome, expectedDocument }) => {
            const result = convertLegacyRichText(legacy);

            expect(result.outcome).toBe(expectedOutcome);
            expect(result.document).toEqual(expectedDocument);
        },
    );

    it.each([
        {
            name: 'a quote inside a paragraph',
            tree: [{ type: 'p', children: [{ type: 'quote', children: [{ text: 'x' }] }] }],
            path: [0, 0],
        },
        { name: 'a table element', tree: [{ type: 'table', children: [] }], path: [0] },
        { name: 'a horizontal rule element', tree: [{ type: 'horizontalRule', children: [] }], path: [0] },
        { name: 'a break element', tree: [{ type: 'p', children: [{ type: 'break', children: [] }] }], path: [0, 0] },
        {
            name: 'a list item type outside a list',
            tree: [{ type: 'ul', children: [{ type: 'li', children: [{ type: 'listItem', children: [] }] }] }],
            path: [0, 0, 0],
        },
    ])('should refuse $name kept whole under a type the new format declares', ({ tree, path }) => {
        expect(convertTree(tree)).toEqual({
            outcome: 'unsupported',
            document: null,
            diagnostics: [{ code: 'reserved-type', path }],
        });
    });

    it('should keep a block with an extra property whole as an undeclared key', () => {
        const result = convertTree([{ type: 'p', lineHeight: 2, children: [{ text: 'Lorem' }] }]);

        expect(result.diagnostics).toEqual([{ code: 'unknown-property', path: [0] }]);
        expect(JSON.stringify(result.document?.blocks)).toBe(
            '[{"type":"paragraph","lineHeight":2,"children":[{"text":"Lorem"}]}]',
        );
    });

    it('should not let a legacy style key replace the style of a text style block', () => {
        const result = convertTree([{ type: 'heading2', style: 'heading4', children: [{ text: 'Lorem' }] }]);

        expect(result.diagnostics).toEqual([{ code: 'unknown-property', path: [0] }]);
        expect(result.document?.blocks).toEqual([
            { type: 'textStyle', style: 'heading2', children: [{ text: 'Lorem' }] },
        ]);
    });

    it('should report a children key on a leaf and not copy it as a mark', () => {
        const result = convertTree([{ type: 'p', children: [{ text: 'hi', children: [{ text: 'x' }] }] }]);

        expect(result.diagnostics).toEqual([{ code: 'unknown-property', path: [0, 0] }]);
        expect(result.document?.blocks).toEqual([{ type: 'paragraph', children: [{ text: 'hi' }] }]);
    });

    it('should not let a legacy link key become a link mark', () => {
        const result = convertTree([
            { type: 'p', children: [{ text: 'Lorem', link: { href: 'javascript:alert(1)' } }] },
        ]);

        expect(result.diagnostics).toEqual([{ code: 'unknown-property', path: [0, 0] }]);
        expect(result.document?.blocks).toEqual([{ type: 'paragraph', children: [{ text: 'Lorem' }] }]);
    });

    it('should drop a text style equal to its block and keep any other as an undeclared key', () => {
        const result = convertTree([
            { type: 'heading1', children: [{ text: 'Same', textStyle: 'heading1' }] },
            { type: 'p', children: [{ text: 'Other', textStyle: 'heading1' }] },
        ]);

        expect(result.diagnostics).toEqual([{ code: 'unknown-property', path: [1, 0] }]);
        expect(result.document?.blocks).toEqual([
            { type: 'textStyle', style: 'heading1', children: [{ text: 'Same' }] },
            { type: 'paragraph', children: [{ text: 'Other', textStyle: 'heading1' }] },
        ]);
    });

    it('should keep a block in a position it does not belong to whole', () => {
        const nested = { type: 'p', children: [{ text: 'Inner' }] };
        const result = convertTree([
            { type: 'p', children: [nested] },
            { type: 'li', children: [{ type: 'lic', children: [{ text: 'Loose' }] }] },
            { type: 'lic', children: [{ text: 'Loose' }] },
        ]);

        expect(result.diagnostics).toEqual([
            { code: 'unknown-element', path: [0, 0] },
            { code: 'unknown-element', path: [1] },
            { code: 'unknown-element', path: [2] },
        ]);
        expect(result.document?.blocks).toEqual([
            { type: 'paragraph', children: [nested] },
            { type: 'li', children: [{ type: 'lic', children: [{ text: 'Loose' }] }] },
            { type: 'lic', children: [{ text: 'Loose' }] },
        ]);
    });

    it.each(['ul', 'ol'])('should keep an empty %s whole, review it and keep its column break', (type) => {
        const result = convertTree([{ type, breakAfterColumn: 'active', children: [] }]);

        expect(result.diagnostics).toEqual([{ code: 'unknown-element', path: [0] }]);
        expect(result.document?.blocks).toEqual([
            { type, breakAfterColumn: 'active', children: [] },
            { type: 'columnBreak' },
        ]);
    });

    it('should keep an empty list inside a list item whole and review it', () => {
        const result = convertTree([
            { type: 'ul', children: [{ type: 'li', children: [{ type: 'ol', children: [] }] }] },
        ]);

        expect(result.diagnostics).toEqual([{ code: 'unknown-element', path: [0, 0, 0] }]);
        expect(result.document?.blocks).toEqual([
            {
                type: 'bulletList',
                children: [{ type: 'listItem', children: [{ type: 'ol', children: [] }] }],
            },
        ]);
    });

    it('should keep an emoji between text leaves of a list item in one paragraph and review it', () => {
        const emoji = { type: 'emoji', children: [{ text: '' }] };
        const result = convertTree([
            { type: 'ul', children: [{ type: 'li', children: [{ text: 'a' }, emoji, { text: 'b' }] }] },
        ]);

        expect(result.diagnostics).toEqual([{ code: 'unknown-element', path: [0, 0, 1] }]);
        expect(result.document?.blocks).toEqual([
            {
                type: 'bulletList',
                children: [
                    {
                        type: 'listItem',
                        children: [{ type: 'paragraph', children: [{ text: 'a' }, emoji, { text: 'b' }] }],
                    },
                ],
            },
        ]);
    });

    it('should map a list item without children to a list item with an empty paragraph', () => {
        const result = convertTree([{ type: 'ul', children: [{ type: 'li', children: [] }] }]);

        expect(result).toEqual({
            outcome: 'exact',
            document: {
                version: 1,
                blocks: [
                    {
                        type: 'bulletList',
                        children: [{ type: 'listItem', children: [{ type: 'paragraph', children: [] }] }],
                    },
                ],
            },
            diagnostics: [],
        });
    });

    it('should wrap a text leaf outside a text block in a paragraph and review it', () => {
        const result = convertTree([{ text: 'Stray' }]);

        expect(result.diagnostics).toEqual([{ code: 'unknown-element', path: [0] }]);
        expect(result.document?.blocks).toEqual([{ type: 'paragraph', children: [{ text: 'Stray' }] }]);
    });

    it('should drop empty text leaves and keep the breaks between line parts', () => {
        const result = convertTree([{ type: 'p', children: [{ text: '' }, { text: 'a\n\nb\n' }] }]);

        expect(result.document?.blocks).toEqual([
            {
                type: 'paragraph',
                children: [{ text: 'a' }, { type: 'break' }, { type: 'break' }, { text: 'b' }, { type: 'break' }],
            },
        ]);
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

    it('should never merge text leaves with different marks or across a break', () => {
        const result = convertTree([
            { type: 'p', children: [{ text: 'a', bold: true }, { text: 'b' }, { text: 'c\nd' }] },
        ]);

        expect(result.document?.blocks).toEqual([
            {
                type: 'paragraph',
                children: [{ text: 'a', bold: true }, { text: 'bc' }, { type: 'break' }, { text: 'd' }],
            },
        ]);
    });

    it.each(['yes', null, 1, {}])(
        'should report the mark value %j other than a boolean and not copy it under the declared key',
        (bold) => {
            const result = convertTree([{ type: 'p', children: [{ text: 'Lorem', bold }] }]);

            expect(result.diagnostics).toEqual([{ code: 'unknown-property', path: [0, 0] }]);
            expect(result.document?.blocks).toEqual([{ type: 'paragraph', children: [{ text: 'Lorem' }] }]);
        },
    );

    it('should wrap a text leaf directly inside a list in a list item and review it', () => {
        const result = convertTree([{ type: 'ol', children: [{ text: 'Stray' }] }]);

        expect(result.diagnostics).toEqual([{ code: 'unknown-element', path: [0, 0] }]);
        expect(result.document?.blocks).toEqual([
            {
                type: 'numberedList',
                children: [{ type: 'listItem', children: [{ type: 'paragraph', children: [{ text: 'Stray' }] }] }],
            },
        ]);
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

    it('should keep the break column value inactive on a list and a check item without a column break', () => {
        const result = convertTree([
            {
                type: 'ul',
                breakAfterColumn: 'inactive',
                children: [{ type: 'li', children: [{ text: 'One' }] }],
            },
            { type: 'checkbox-item', breakAfterColumn: 'inactive', children: [{ text: 'Two' }] },
        ]);

        expect(result.outcome).toBe('requires-review');
        expect(result.diagnostics).toEqual([
            { code: 'unknown-property', path: [0] },
            { code: 'unknown-property', path: [1] },
        ]);
        expect(result.document?.blocks).toEqual([
            {
                type: 'bulletList',
                breakAfterColumn: 'inactive',
                children: [{ type: 'listItem', children: [checkParagraph('One')] }],
            },
            {
                type: 'checkList',
                children: [
                    {
                        type: 'checkItem',
                        breakAfterColumn: 'inactive',
                        children: [checkParagraph('Two')],
                    },
                ],
            },
        ]);
    });

    it('should keep a column break on a nested block as an undeclared key', () => {
        const result = convertTree([
            {
                type: 'ul',
                children: [
                    {
                        type: 'li',
                        children: [{ type: 'lic', breakAfterColumn: 'active', children: [{ text: 'Lorem' }] }],
                    },
                ],
            },
        ]);

        expect(result.diagnostics).toEqual([{ code: 'unknown-property', path: [0, 0, 0] }]);
        expect(result.document?.blocks).toEqual([
            {
                type: 'bulletList',
                children: [
                    {
                        type: 'listItem',
                        children: [{ type: 'paragraph', breakAfterColumn: 'active', children: [{ text: 'Lorem' }] }],
                    },
                ],
            },
        ]);
    });

    it('should end a check list at an item that breaks the column', () => {
        const result = convertTree([
            { type: 'checkbox-item', breakAfterColumn: 'active', children: [{ text: 'One' }] },
            { type: 'checkbox-item', children: [{ text: 'Two' }] },
        ]);

        expect(result.outcome).toBe('exact');
        expect(result.document?.blocks).toEqual([
            {
                type: 'checkList',
                children: [{ type: 'checkItem', children: [{ type: 'paragraph', children: [{ text: 'One' }] }] }],
            },
            { type: 'columnBreak' },
            {
                type: 'checkList',
                children: [{ type: 'checkItem', children: [{ type: 'paragraph', children: [{ text: 'Two' }] }] }],
            },
        ]);
    });
});

describe('convertLegacyRichText alignment', () => {
    it.each(['left', 'center', 'right', 'justify', 'start', 'end'])('should map the legacy alignment %s', (align) => {
        const result = convertTree([{ type: 'p', align, children: [{ text: 'Lorem' }] }]);

        expect(result).toEqual({
            outcome: 'exact',
            document: { version: 1, blocks: [{ type: 'paragraph', align, children: [{ text: 'Lorem' }] }] },
            diagnostics: [],
        });
    });

    it.each([1, null, {}, ['left']])('should report the alignment %j that is not a string and not copy it', (align) => {
        const result = convertTree([
            { type: 'p', align, children: [{ text: 'Lorem' }] },
            { type: 'ul', children: [{ type: 'li', children: [{ type: 'lic', align, children: [] }] }] },
            { type: 'checkbox-item', align, children: [{ text: 'Item' }] },
        ]);

        expect(result.diagnostics).toEqual([
            { code: 'unknown-property', path: [0] },
            { code: 'unknown-property', path: [1, 0, 0] },
            { code: 'unknown-property', path: [2] },
        ]);
        expect(JSON.stringify(result.document)).not.toContain('align');
    });

    it.each(['middle', 'Left', ''])(
        'should keep the alignment %j outside the known values unchanged and review it',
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
    it.each(reviewFixtures)('should report the review code of the fixture $id', (fixture) => {
        const result = convertLegacyRichText(fixture.legacy);

        expect(result.outcome).toBe('requires-review');
        expect(result.diagnostics).toEqual(fixture.expectedDiagnostics);
    });

    it.each(refusedFixtures)('should report the code of the refused fixture $id without a document', (fixture) => {
        const result = convertLegacyRichText(fixture.legacy);

        expect(result.outcome).toBe(fixture.expectedOutcome);
        expect(result.document).toBeNull();
        expect(result.diagnostics).toEqual(fixture.expectedDiagnostics);
    });

    it.each(treeFixtures)('should keep text, urls and ids of the fixture $id out of its diagnostics', (fixture) => {
        const result = convertLegacyRichText(fixture.legacy);
        const diagnostics = JSON.stringify(result.diagnostics);
        const parsed: unknown = JSON.parse(fixture.legacy);

        for (const source of collectSourceStrings(parsed)) {
            expect(diagnostics).not.toContain(source);
        }
    });
});

describe('convertLegacyRichText check items', () => {
    it('should nest check items by the zero-based indent none, 1, 2, 1, none', () => {
        const tree = INDENTED_CHECK_ITEM_INDENTS.map((indent, index) => checkItem(indent, `Item ${index}`));
        const result = convertTree(tree);

        expect(result).toEqual({
            outcome: 'exact',
            document: {
                version: 1,
                blocks: [
                    checkListBlock([
                        checkItemBlock('Item 0', [
                            checkListBlock([
                                checkItemBlock('Item 1', [checkListBlock([checkItemBlock('Item 2')])]),
                                checkItemBlock('Item 3'),
                            ]),
                        ]),
                        checkItemBlock('Item 4'),
                    ]),
                ],
            },
            diagnostics: [],
        });
    });

    it.each([
        {
            name: 'none, 2, 2',
            indents: [undefined, 2, 2],
            jumps: [[1]],
            expected: [CHECK_B_AND_C_UNDER_A],
        },
        {
            name: '1, 3, 3',
            indents: [1, 3, 3],
            jumps: [[0], [1]],
            expected: [CHECK_B_AND_C_UNDER_A],
        },
        {
            name: 'none, 3, 1',
            indents: [undefined, 3, 1],
            jumps: [[1]],
            expected: [CHECK_B_AND_C_UNDER_A],
        },
        {
            name: '2, none',
            indents: [2, undefined],
            jumps: [[0]],
            expected: [checkListBlock([checkItemBlock('A'), checkItemBlock('B')])],
        },
        {
            name: '2, none, 1',
            indents: [2, undefined, 1],
            jumps: [[0]],
            expected: [
                checkListBlock([checkItemBlock('A'), checkItemBlock('B', [checkListBlock([checkItemBlock('C')])])]),
            ],
        },
    ])('should nest the indents $name by their order and review each jump', ({ indents, jumps, expected }) => {
        const tree = indents.map((indent, index) => checkItem(indent, CHECK_ITEM_NAMES[index]));
        const result = convertTree(tree);

        expect(result.diagnostics).toEqual(jumps.map((path) => ({ code: 'indent-jump', path })));
        expect(result.document?.blocks).toEqual(expected);
    });

    it('should count a first item indented deeper than the base as a jump', () => {
        const result = convertTree([checkItem(3, 'Deep first')]);

        expect(result.diagnostics).toEqual([{ code: 'indent-jump', path: [0] }]);
        expect(result.document?.blocks).toEqual([checkListBlock([checkItemBlock('Deep first')])]);
    });

    it('should read the indent 0 as the base level and not keep it', () => {
        const result = convertTree([checkItem(0, 'Item')]);

        expect(result).toEqual({
            outcome: 'exact',
            document: { version: 1, blocks: [checkListBlock([checkItemBlock('Item')])] },
            diagnostics: [],
        });
    });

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

    it.each(['maybe', null, 1])(
        'should report the checked value %j other than a boolean and not copy it under the declared key',
        (checked) => {
            const result = convertTree([{ type: 'checkbox-item', checked, children: [{ text: 'Item' }] }]);

            expect(result.diagnostics).toEqual([{ code: 'unknown-property', path: [0] }]);
            expect(JSON.stringify(result.document?.blocks)).not.toContain('checked');
        },
    );

    it('should start a new check list after another block', () => {
        const result = convertTree([
            checkItem(0, 'One'),
            { type: 'p', children: [{ text: 'Between' }] },
            checkItem(0, 'Two'),
        ]);

        expect(result.document?.blocks.map((block) => block.type)).toEqual(['checkList', 'paragraph', 'checkList']);
    });
});

describe('convertLegacyRichText inline elements', () => {
    it('should read an anchor as a link on its text', () => {
        const anchor = { type: 'a', url: 'https://example.com', children: [{ text: 'Docs' }] };
        const result = convertTree([{ type: 'p', children: [anchor] }]);

        expect(result).toEqual({
            outcome: 'exact',
            document: {
                version: 1,
                blocks: [{ type: 'paragraph', children: [{ text: 'Docs', link: { href: 'https://example.com' } }] }],
            },
            diagnostics: [],
        });
    });

    it('should drop a link whose address holds a delete character and review it', () => {
        const anchor = { type: 'a', url: 'https://example.com/\u007F', children: [{ text: 'Docs' }] };
        const result = convertTree([{ type: 'p', children: [anchor] }]);

        expect(result.outcome).toBe('requires-review');
        expect(result.diagnostics).toEqual([{ code: 'link-unsafe', path: [0, 0] }]);
        expect(result.document?.blocks).toEqual([{ type: 'paragraph', children: [{ text: 'Docs' }] }]);
    });

    it('should read a button as a primary link that opens a new tab', () => {
        const button = { type: 'button', url: 'https://example.com', children: [{ text: 'Docs' }] };
        const result = convertTree([{ type: 'p', children: [button] }]);

        expect(result.outcome).toBe('exact');
        expect(result.document?.blocks).toEqual([
            {
                type: 'paragraph',
                children: [
                    { text: 'Docs', link: { href: 'https://example.com', appearance: 'primary', openInNewTab: true } },
                ],
            },
        ]);
    });

    it('should keep the value of a mention it cannot resolve as its name and review it', () => {
        const mention = { type: 'mention', id: '7', category: 'user', value: 'Ada', children: [{ text: '' }] };
        const result = convertTree([{ type: 'p', children: [mention] }]);

        expect(result.outcome).toBe('requires-review');
        expect(result.diagnostics).toEqual([{ code: 'mention-unresolved', path: [0, 0] }]);
        expect(result.document?.blocks).toEqual([
            { type: 'paragraph', children: [{ type: 'mention', id: '7', username: '', name: 'Ada' }] },
        ]);
    });
});

describe('convertLegacyRichText determinism', () => {
    it.each(LEGACY_FIXTURES)('should give identical output for the fixture $id on every run', (fixture) => {
        const first = JSON.stringify(convertLegacyRichText(fixture.legacy));
        const second = JSON.stringify(convertLegacyRichText(fixture.legacy));

        expect(second).toBe(first);
    });
});
