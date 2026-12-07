/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { convertLegacyRichText } from './convertLegacyRichText';
import { MAX_DEPTH } from './limits';
import { toLegacyRichText } from './toLegacyRichText';
import {
    type LegacyRichTextLostCode,
    type LegacyRichTextLostDiagnostic,
    type ToLegacyRichTextOptions,
    type ToLegacyRichTextResult,
} from './types';

type StoredBlock = { type: string; [property: string]: unknown };
type InlineCase = { name: string; node: object; children: object[]; code: LegacyRichTextLostCode };
type BlockCase = { name: string; block: StoredBlock; legacy: object; code: LegacyRichTextLostCode };
type PropertyCase = { name: string; blocks: StoredBlock[]; legacy: object[]; path: number[] };
type LostCase = PropertyCase & { code: LegacyRichTextLostCode };

const DEEP_LIST_LEVELS = 70;
const LIST_ITEM_CONTENT_DEPTH = 3;
// A list and its item add two path levels each, and the text of the deepest item needs room below it.
const DEEPEST_KEPT_LIST_LEVELS = Math.floor((MAX_DEPTH - LIST_ITEM_CONTENT_DEPTH) / 2);
const DEEPEST_TEXT_PARAGRAPH = /"type":"lic","children":\[\{"text":"(?:a\\n)+deepest"\}\]/;

const paragraph = (...children: unknown[]): StoredBlock => ({ type: 'paragraph', children });

const legacyParagraph = (...children: unknown[]) => ({ type: 'p', children });

const EMPTY_PARAGRAPH = legacyParagraph({ text: '' });
const EMPTY_LIST_ITEM = { type: 'li', children: [{ type: 'lic', children: [{ text: '' }] }] };
const EMPTY_CHECKBOX_ITEM = { type: 'checkbox-item', children: [{ text: '' }] };

const VALID_DOCUMENT_REFUSED = 'A document with version 1 and a list of blocks was not reversible.';

type WrittenResult = Exclude<ToLegacyRichTextResult, { outcome: 'not-reversible' }>;

/** Writes the blocks as a valid document, which always gives a tree. */
const toLegacy = (blocks: StoredBlock[], options?: ToLegacyRichTextOptions): WrittenResult => {
    const result = toLegacyRichText({ version: 1, blocks }, options);
    if (result.outcome === 'not-reversible') {
        throw new Error(VALID_DOCUMENT_REFUSED);
    }

    return result;
};

const expectExact = (blocks: StoredBlock[], expected: unknown, options?: ToLegacyRichTextOptions): void => {
    expect(toLegacy(blocks, options)).toEqual({ outcome: 'exact', value: expected, diagnostics: [] });
};

const expectLossy = (
    blocks: StoredBlock[],
    expected: unknown,
    diagnostics: LegacyRichTextLostDiagnostic[],
    options?: ToLegacyRichTextOptions,
): void => {
    expect(toLegacy(blocks, options)).toEqual({ outcome: 'lossy', value: expected, diagnostics });
};

const checkItem = (text: string, ...nested: StoredBlock[]): StoredBlock => ({
    type: 'checkItem',
    children: [paragraph({ text }), ...nested],
});

const checkList = (...items: StoredBlock[]): StoredBlock => ({ type: 'checkList', children: items });

const nestedBulletList = (levels: number): StoredBlock => {
    let list: StoredBlock = {
        type: 'bulletList',
        children: [{ type: 'listItem', children: [paragraph({ text: 'deepest' })] }],
    };
    for (let level = 1; level < levels; level++) {
        list = { type: 'bulletList', children: [{ type: 'listItem', children: [paragraph({ text: 'a' }), list] }] };
    }

    return list;
};

const unknownChain = (length: number): StoredBlock => {
    let node: StoredBlock = { type: 'x', children: [{ text: 'a' }] };
    for (let level = 1; level < length; level++) {
        node = { type: 'x', children: [node] };
    }

    return node;
};

const nestedCheckList = (levels: number): StoredBlock => {
    let list = checkList(checkItem('deepest'));
    for (let level = 1; level < levels; level++) {
        list = checkList(checkItem('a', list));
    }

    return list;
};

describe('toLegacyRichText blocks', () => {
    it('should write an empty document as an empty tree', () => {
        expectExact([], []);
    });

    it('should write a paragraph, a text style and a quote with their legacy types', () => {
        expectExact(
            [
                paragraph({ text: 'Lorem' }),
                { type: 'textStyle', style: 'heading2', children: [{ text: 'Title' }] },
                { type: 'quote', children: [{ text: 'Said' }] },
            ],
            [
                { type: 'p', children: [{ text: 'Lorem' }] },
                { type: 'heading2', children: [{ text: 'Title' }] },
                { type: 'quote', children: [{ text: 'Said' }] },
            ],
        );
    });

    it.each(['left', 'center', 'right', 'justify'])(
        'should write the alignment %s through the reverse lookup',
        (align) => {
            expectExact(
                [{ type: 'paragraph', align, children: [{ text: 'Lorem' }] }],
                [{ type: 'p', align, children: [{ text: 'Lorem' }] }],
            );
        },
    );

    it.each([
        {
            name: 'a paragraph',
            blocks: [{ type: 'paragraph', align: { url: 'javascript:alert(1)' }, children: [] }],
            legacy: [EMPTY_PARAGRAPH],
            path: [0],
        },
        {
            name: 'a text style',
            blocks: [{ type: 'textStyle', style: 'heading1', align: 1, children: [] }],
            legacy: [{ type: 'heading1', children: [{ text: '' }] }],
            path: [0],
        },
        {
            name: 'a quote',
            blocks: [{ type: 'quote', align: ['left'], children: [] }],
            legacy: [{ type: 'quote', children: [{ text: '' }] }],
            path: [0],
        },
        {
            name: 'a list item paragraph',
            blocks: [
                {
                    type: 'bulletList',
                    children: [{ type: 'listItem', children: [{ type: 'paragraph', align: null, children: [] }] }],
                },
            ],
            legacy: [{ type: 'ul', children: [EMPTY_LIST_ITEM] }],
            path: [0, 0, 0],
        },
        {
            name: 'a check item paragraph',
            blocks: [checkList({ type: 'checkItem', children: [{ type: 'paragraph', align: true, children: [] }] })],
            legacy: [EMPTY_CHECKBOX_ITEM],
            path: [0, 0, 0],
        },
    ])('should drop an alignment that is not a string on $name', ({ blocks, legacy, path }) => {
        expectLossy(blocks, legacy, [{ code: 'lost-alignment', path }]);
    });

    it.each(['start', 'end'])('should write the alignment %s unchanged', (align) => {
        expectExact(
            [{ type: 'paragraph', align, children: [{ text: 'Lorem' }] }],
            [{ type: 'p', align, children: [{ text: 'Lorem' }] }],
        );
    });

    it('should write an alignment outside the table unchanged', () => {
        expectExact(
            [{ type: 'paragraph', align: 'other', children: [{ text: 'Lorem' }] }],
            [{ type: 'p', align: 'other', children: [{ text: 'Lorem' }] }],
        );
    });

    it('should write bullet and numbered lists with li and lic and nested lists after the paragraph', () => {
        expectExact(
            [
                {
                    type: 'bulletList',
                    children: [
                        {
                            type: 'listItem',
                            children: [
                                { type: 'paragraph', align: 'center', children: [{ text: 'One' }] },
                                {
                                    type: 'numberedList',
                                    children: [{ type: 'listItem', children: [paragraph({ text: 'Nested' })] }],
                                },
                            ],
                        },
                    ],
                },
            ],
            [
                {
                    type: 'ul',
                    children: [
                        {
                            type: 'li',
                            children: [
                                { type: 'lic', align: 'center', children: [{ text: 'One' }] },
                                {
                                    type: 'ol',
                                    children: [
                                        { type: 'li', children: [{ type: 'lic', children: [{ text: 'Nested' }] }] },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            ],
        );
    });

    it('should flatten a check list depth first into checkbox items with indent, checked and align', () => {
        const nested = checkList({
            type: 'checkItem',
            checked: true,
            children: [{ type: 'paragraph', align: 'right', children: [{ text: 'Two' }] }],
        });

        expectExact(
            [checkList(checkItem('One', nested, ...[]), checkItem('Three'))],
            [
                { type: 'checkbox-item', children: [{ text: 'One' }] },
                { type: 'checkbox-item', align: 'right', indent: 1, checked: true, children: [{ text: 'Two' }] },
                { type: 'checkbox-item', children: [{ text: 'Three' }] },
            ],
        );
    });

    it('should write a deeper check item indent from its nesting level', () => {
        const deepest = checkList(checkItem('Three'));
        const middle = checkList(checkItem('Two', deepest));

        expectExact(
            [checkList(checkItem('One', middle))],
            [
                { type: 'checkbox-item', children: [{ text: 'One' }] },
                { type: 'checkbox-item', indent: 1, children: [{ text: 'Two' }] },
                { type: 'checkbox-item', indent: 2, children: [{ text: 'Three' }] },
            ],
        );
    });

    it('should write two check lists apart when another block sits between them', () => {
        expectExact(
            [checkList(checkItem('One')), paragraph({ text: 'Between' }), checkList(checkItem('Two'))],
            [
                { type: 'checkbox-item', children: [{ text: 'One' }] },
                { type: 'p', children: [{ text: 'Between' }] },
                { type: 'checkbox-item', children: [{ text: 'Two' }] },
            ],
        );
    });
});

describe('toLegacyRichText column breaks', () => {
    const blocks = [
        paragraph({ text: 'One' }),
        { type: 'columnBreak' },
        paragraph({ text: 'Two' }),
        { type: 'columnBreak' },
        paragraph({ text: 'Three' }),
        { type: 'columnBreak' },
        paragraph({ text: 'Four' }),
    ];

    it.each([
        { columns: undefined, values: ['inactive', 'inactive', 'inactive'], lostPaths: [[1], [3], [5]] },
        { columns: 1, values: ['inactive', 'inactive', 'inactive'], lostPaths: [[1], [3], [5]] },
        { columns: 2, values: ['active', 'inactive', 'inactive'], lostPaths: [[3], [5]] },
        { columns: 3, values: ['active', 'active', 'inactive'], lostPaths: [[5]] },
    ])('should write the column breaks for columns $columns as $values', ({ columns, values, lostPaths }) => {
        const diagnostics: LegacyRichTextLostDiagnostic[] = lostPaths.map((path) => ({ code: 'lost-block', path }));
        expectLossy(
            blocks,
            [
                { type: 'p', breakAfterColumn: values[0], children: [{ text: 'One' }] },
                { type: 'p', breakAfterColumn: values[1], children: [{ text: 'Two' }] },
                { type: 'p', breakAfterColumn: values[2], children: [{ text: 'Three' }] },
                { type: 'p', children: [{ text: 'Four' }] },
            ],
            diagnostics,
            { columns },
        );
    });

    it('should put the column break on the last checkbox item of a check list', () => {
        expectExact(
            [
                checkList(checkItem('One', checkList(checkItem('Two')))),
                { type: 'columnBreak' },
                paragraph({ text: 'Next' }),
            ],
            [
                { type: 'checkbox-item', children: [{ text: 'One' }] },
                { type: 'checkbox-item', indent: 1, breakAfterColumn: 'active', children: [{ text: 'Two' }] },
                { type: 'p', children: [{ text: 'Next' }] },
            ],
            { columns: 2 },
        );
    });

    it('should allow two check lists next to each other when a column break separates them', () => {
        expectExact(
            [checkList(checkItem('One')), { type: 'columnBreak' }, checkList(checkItem('Two'))],
            [
                { type: 'checkbox-item', breakAfterColumn: 'active', children: [{ text: 'One' }] },
                { type: 'checkbox-item', children: [{ text: 'Two' }] },
            ],
            { columns: 2 },
        );
    });

    it('should report two check lists as joined when the column break between them is past the column count', () => {
        expectLossy(
            [checkList(checkItem('One')), { type: 'columnBreak' }, checkList(checkItem('Two'))],
            [
                { type: 'checkbox-item', breakAfterColumn: 'inactive', children: [{ text: 'One' }] },
                { type: 'checkbox-item', children: [{ text: 'Two' }] },
            ],
            [
                { code: 'lost-block', path: [1] },
                { code: 'lost-block', path: [2] },
            ],
        );
    });

    it('should write a column break after a list as a property of the list', () => {
        expectExact(
            [
                { type: 'bulletList', children: [{ type: 'listItem', children: [paragraph({ text: 'One' })] }] },
                { type: 'columnBreak' },
            ],
            [
                {
                    type: 'ul',
                    breakAfterColumn: 'active',
                    children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'One' }] }] }],
                },
            ],
            { columns: 2 },
        );
    });
});

describe('toLegacyRichText inline content', () => {
    it('should write marks as true in a fixed order, the colour as rgba and no text style', () => {
        const result = toLegacy([
            paragraph({
                text: 'Lorem',
                superscript: true,
                code: true,
                bold: true,
                fontColor: { color: '#ff000080' },
            }),
        ]);

        expect(result).toEqual({
            outcome: 'exact',
            value: [
                {
                    type: 'p',
                    children: [
                        { text: 'Lorem', bold: true, code: true, superscript: true, color: 'rgba(255, 0, 0, 0.50)' },
                    ],
                },
            ],
            diagnostics: [],
        });
        expect(Object.keys((result.value as { children: object[] }[])[0].children[0])).toEqual([
            'text',
            'bold',
            'code',
            'superscript',
            'color',
        ]);
    });

    it('should write marks the new format does not declare back as leaf keys', () => {
        expectExact(
            [paragraph({ text: 'Lorem', highlight: 'yellow', textStyle: 'heading9' })],
            [{ type: 'p', children: [{ text: 'Lorem', highlight: 'yellow', textStyle: 'heading9' }] }],
        );
    });

    it('should wrap consecutive leaves with the same link in one anchor with a target', () => {
        const link = { href: 'https://example.com/a', openInNewTab: true };

        expectExact(
            [
                paragraph(
                    { text: 'Plain ' },
                    { text: 'one ', link },
                    { text: 'two', link, bold: true },
                    { text: ' other', link: { href: '/b' } },
                ),
            ],
            [
                {
                    type: 'p',
                    children: [
                        { text: 'Plain ' },
                        {
                            type: 'a',
                            url: 'https://example.com/a',
                            target: '_blank',
                            children: [{ text: 'one ' }, { text: 'two', bold: true }],
                        },
                        { text: '' },
                        { type: 'a', url: '/b', target: '_self', children: [{ text: ' other' }] },
                        { text: '' },
                    ],
                },
            ],
        );
    });

    it('should write a link with an appearance as a button with its style', () => {
        expectExact(
            [paragraph({ text: 'Go', link: { href: '/go', appearance: 'tertiary', openInNewTab: true } })],
            [
                {
                    type: 'p',
                    children: [
                        { text: '' },
                        {
                            type: 'button',
                            url: '/go',
                            target: '_blank',
                            buttonStyle: 'tertiary',
                            children: [{ text: 'Go' }],
                        },
                        { text: '' },
                    ],
                },
            ],
        );
    });

    it('should end a link run at a mention and keep the mention outside the link', () => {
        const link = { href: '/page' };

        expectExact(
            [
                paragraph(
                    { text: 'a', link },
                    { type: 'mention', id: 'user-1', username: '@one', name: 'One' },
                    { text: 'b', link },
                ),
            ],
            [
                {
                    type: 'p',
                    children: [
                        { text: '' },
                        { type: 'a', url: '/page', target: '_self', children: [{ text: 'a' }] },
                        { text: '' },
                        { type: 'mention', value: 'One', category: 'user', id: 'user-1', children: [{ text: '' }] },
                        { text: '' },
                        { type: 'a', url: '/page', target: '_self', children: [{ text: 'b' }] },
                        { text: '' },
                    ],
                },
            ],
        );
    });

    it('should append a break as a line feed to the preceding leaf that has no link and keep its marks', () => {
        expectExact(
            [paragraph({ text: 'a', bold: true }, { type: 'break' }, { text: 'b' })],
            [{ type: 'p', children: [{ text: 'a\n', bold: true }, { text: 'b' }] }],
        );
    });

    it('should write a break after a linked leaf as a mark-less leaf outside the link', () => {
        expectExact(
            [
                paragraph(
                    { text: 'a', link: { href: '/page' } },
                    { type: 'break' },
                    { text: 'Go', link: { href: '/go', appearance: 'primary' } },
                    { type: 'break' },
                    { text: 'b' },
                ),
            ],
            [
                {
                    type: 'p',
                    children: [
                        { text: '' },
                        { type: 'a', url: '/page', target: '_self', children: [{ text: 'a' }] },
                        { text: '\n' },
                        {
                            type: 'button',
                            url: '/go',
                            target: '_self',
                            buttonStyle: 'primary',
                            children: [{ text: 'Go' }],
                        },
                        { text: '\nb' },
                    ],
                },
            ],
        );
    });

    it('should write a break at the start of a block or after a mention as a mark-less leaf', () => {
        expectExact(
            [
                paragraph({ type: 'break' }, { text: 'a', bold: true }),
                paragraph({ type: 'mention', id: 'user-1', username: '', name: '' }, { type: 'break' }, { text: 'b' }),
            ],
            [
                { type: 'p', children: [{ text: '\n' }, { text: 'a', bold: true }] },
                {
                    type: 'p',
                    children: [
                        { text: '' },
                        { type: 'mention', value: '', category: 'user', id: 'user-1', children: [{ text: '' }] },
                        { text: '\nb' },
                    ],
                },
            ],
        );
    });

    it('should join adjacent leaves with the same marks around a break', () => {
        expectExact(
            [paragraph({ text: 'a' }, { type: 'break' }, { type: 'break' }, { text: 'b' })],
            [{ type: 'p', children: [{ text: 'a\n\nb' }] }],
        );
    });

    it('should drop empty leaves and give an element without children an empty leaf', () => {
        expectExact(
            [paragraph({ text: '' }), paragraph(), paragraph({ text: 'a' }, { text: '' })],
            [
                { type: 'p', children: [{ text: '' }] },
                { type: 'p', children: [{ text: '' }] },
                { type: 'p', children: [{ text: 'a' }] },
            ],
        );
    });

    it('should report an undeclared key of an empty leaf that it drops', () => {
        expectLossy(
            [paragraph({ text: 'a' }, { text: '', x: 'meta' }), paragraph({ text: '', x: 'meta' })],
            [legacyParagraph({ text: 'a' }), EMPTY_PARAGRAPH],
            [
                { code: 'lost-property', path: [0, 1] },
                { code: 'lost-property', path: [1, 0] },
            ],
        );
    });

    it('should drop an empty leaf that has only marks, a colour or a link without a diagnostic', () => {
        expectExact(
            [
                paragraph(
                    { text: 'a' },
                    { text: '', bold: true },
                    { text: '', fontColor: { color: '#ff0000' } },
                    { text: '', link: { href: 'https://example.com' } },
                ),
            ],
            [legacyParagraph({ text: 'a' })],
        );
    });

    it('should merge an empty leaf into the leaf before it when both carry the same undeclared key', () => {
        expectExact([paragraph({ text: 'a', x: 1 }, { text: '', x: 1 })], [legacyParagraph({ text: 'a', x: 1 })]);
    });

    it.each([
        { kind: undefined, category: 'user' },
        { kind: 'user', category: 'user' },
        { kind: 'group', category: 'group' },
        { kind: 'all', category: 'all' },
    ])(
        'should write a mention of kind $kind with the category $category and its name as value',
        ({ kind, category }) => {
            expectExact(
                [paragraph({ type: 'mention', id: 'user-1', username: '@one', name: 'One', kind })],
                [
                    {
                        type: 'p',
                        children: [
                            { text: '' },
                            { type: 'mention', value: 'One', category, id: 'user-1', children: [{ text: '' }] },
                            { text: '' },
                        ],
                    },
                ],
            );
        },
    );

    it('should write the name of a mention as its value ahead of category and id', () => {
        const mention = {
            type: 'mention',
            value: 'Ada Lovelace',
            category: 'user',
            id: 'user-1',
            children: [{ text: '' }],
        };
        const result = toLegacy([paragraph({ type: 'mention', id: 'user-1', username: '@ada', name: 'Ada Lovelace' })]);

        expect(result).toEqual({
            outcome: 'exact',
            value: [{ type: 'p', children: [{ text: '' }, mention, { text: '' }] }],
            diagnostics: [],
        });
        expect(JSON.stringify(result.value)).toBe(
            JSON.stringify([{ type: 'p', children: [{ text: '' }, mention, { text: '' }] }]),
        );
    });

    it('should write an empty name as an empty value', () => {
        expectExact(
            [paragraph({ type: 'mention', id: 'user-1', username: '', name: '' })],
            [
                {
                    type: 'p',
                    children: [
                        { text: '' },
                        { type: 'mention', value: '', category: 'user', id: 'user-1', children: [{ text: '' }] },
                        { text: '' },
                    ],
                },
            ],
        );
    });

    it('should write an empty leaf before an inline element that starts a block', () => {
        expectExact(
            [paragraph({ text: 'a', link: { href: '/page' } }, { text: ' b' })],
            [
                {
                    type: 'p',
                    children: [
                        { text: '' },
                        { type: 'a', url: '/page', target: '_self', children: [{ text: 'a' }] },
                        { text: ' b' },
                    ],
                },
            ],
        );
    });

    it('should write an empty leaf after an inline element that ends a block', () => {
        expectExact(
            [paragraph({ text: 'a ' }, { type: 'mention', id: 'user-1', username: '@one', name: 'One' })],
            [
                {
                    type: 'p',
                    children: [
                        { text: 'a ' },
                        { type: 'mention', value: 'One', category: 'user', id: 'user-1', children: [{ text: '' }] },
                        { text: '' },
                    ],
                },
            ],
        );
    });

    it('should write an empty leaf between two adjacent inline elements', () => {
        expectExact(
            [
                paragraph(
                    { text: 'a ' },
                    { type: 'mention', id: 'user-1', username: '@one', name: 'One' },
                    { type: 'mention', id: 'user-2', username: '@two', name: 'Two' },
                    { text: ' b' },
                ),
            ],
            [
                {
                    type: 'p',
                    children: [
                        { text: 'a ' },
                        { type: 'mention', value: 'One', category: 'user', id: 'user-1', children: [{ text: '' }] },
                        { text: '' },
                        { type: 'mention', value: 'Two', category: 'user', id: 'user-2', children: [{ text: '' }] },
                        { text: ' b' },
                    ],
                },
            ],
        );
    });

    const linkedRun = [{ text: 'a', link: { href: '/a' } }, { text: ' mid ' }, { text: 'b', link: { href: '/b' } }];
    const paddedLinkedRun = [
        { text: '' },
        { type: 'a', url: '/a', target: '_self', children: [{ text: 'a' }] },
        { text: ' mid ' },
        { type: 'a', url: '/b', target: '_self', children: [{ text: 'b' }] },
        { text: '' },
    ];

    it.each([
        { name: 'a paragraph', blocks: [paragraph(...linkedRun)], legacy: [{ type: 'p', children: paddedLinkedRun }] },
        {
            name: 'a quote',
            blocks: [{ type: 'quote', children: linkedRun }],
            legacy: [{ type: 'quote', children: paddedLinkedRun }],
        },
        {
            name: 'a text style',
            blocks: [{ type: 'textStyle', style: 'heading2', children: linkedRun }],
            legacy: [{ type: 'heading2', children: paddedLinkedRun }],
        },
        {
            name: 'a list item paragraph',
            blocks: [{ type: 'bulletList', children: [{ type: 'listItem', children: [paragraph(...linkedRun)] }] }],
            legacy: [
                { type: 'ul', children: [{ type: 'li', children: [{ type: 'lic', children: paddedLinkedRun }] }] },
            ],
        },
        {
            name: 'a check item',
            blocks: [checkList({ type: 'checkItem', children: [paragraph(...linkedRun)] })],
            legacy: [{ type: 'checkbox-item', children: paddedLinkedRun }],
        },
    ])('should write empty leaves around the links that start and end $name', ({ blocks, legacy }) => {
        expectExact(blocks, legacy);
    });
});

describe('toLegacyRichText content kept as stored', () => {
    it('should write unknown blocks and unknown inlines back whole in their stored key order', () => {
        const unknownBlock = { type: 'emoji', name: 'smile', children: [{ text: '' }] };
        const unknownInline = { type: 'link', url: '/page', children: [{ text: 'Page' }] };
        const result = toLegacy([unknownBlock, paragraph(unknownInline)]);
        const written = [unknownBlock, { type: 'p', children: [{ text: '' }, unknownInline, { text: '' }] }];

        expect(result).toEqual({ outcome: 'exact', value: written, diagnostics: [] });
        expect(JSON.stringify(result.value)).toBe(JSON.stringify(written));
    });

    it.each([
        {
            name: 'without a username',
            mention: { type: 'mention', id: 'u1', kind: 'group', children: [{ text: '' }] },
            text: '',
        },
        {
            name: 'in the legacy shape',
            mention: { type: 'mention', category: 'group', id: 7, children: [{ text: '' }] },
            text: '',
        },
        { name: 'with a numeric id', mention: { type: 'mention', id: 7, username: 'a', name: 'b' }, text: 'b' },
    ])('should write a mention $name as the text of its name', ({ mention, text }) => {
        expectLossy([paragraph(mention)], [legacyParagraph({ text })], [{ code: 'lost-inline', path: [0, 0] }]);
    });

    it.each([
        {
            name: 'a mention as a block',
            blocks: [{ type: 'mention', id: 'x', category: 'all', children: [{ text: '' }] }],
            legacy: [EMPTY_PARAGRAPH],
            path: [0],
        },
        {
            name: 'a break as a block',
            blocks: [{ type: 'break', children: [] }],
            legacy: [legacyParagraph({ text: '\n' })],
            path: [0],
        },
        {
            name: 'a mention as a list item',
            blocks: [
                {
                    type: 'bulletList',
                    children: [{ type: 'mention', id: 'x', category: 'all', children: [{ text: '' }] }],
                },
            ],
            legacy: [{ type: 'ul', children: [EMPTY_LIST_ITEM] }],
            path: [0, 0],
        },
        {
            name: 'a break inside a list item',
            blocks: [
                { type: 'bulletList', children: [{ type: 'listItem', children: [{ type: 'break', children: [] }] }] },
            ],
            legacy: [
                {
                    type: 'ul',
                    children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: '\n' }] }] }],
                },
            ],
            path: [0, 0, 0],
        },
    ])(
        'should write $name as the closest legacy block holding its text, since the new format reads that type as its own',
        ({ blocks, legacy, path }) => {
            expectLossy(blocks, legacy, [{ code: 'lost-block', path }]);
        },
    );

    it.each([
        { name: 'children that are not nodes', node: { type: 'foo', children: [null, 5] } },
        {
            name: 'a nested child without type and children',
            node: { type: 'foo', children: [{ type: 'bar', children: [{}] }] },
        },
        { name: 'a nested child whose text is not a string', node: { type: 'foo', children: [{ text: 5 }] } },
    ])('should write a node with $name as its text, which it has none of', ({ node }) => {
        expectLossy(
            [node, paragraph(node)],
            [EMPTY_PARAGRAPH, EMPTY_PARAGRAPH],
            [
                { code: 'lost-block', path: [0] },
                { code: 'lost-inline', path: [1, 0] },
            ],
        );
    });

    it('should write a nested legacy-shaped node whole back as stored', () => {
        const node = { type: 'foo', children: [{ type: 'bar', children: [{ text: 'x' }, { text: '' }] }] };

        expectExact([node, paragraph(node)], [node, { type: 'p', children: [node] }]);
    });

    it('should write an unknown legacy block that convert keeps whole back verbatim and exact', () => {
        const legacy = [
            { type: 'callout', note: 'kept', children: [{ text: 'Lorem', bold: true }] },
            { type: 'p', children: [{ text: 'Ipsum' }] },
        ];
        const converted = convertLegacyRichText(JSON.stringify(legacy));

        expect(converted.outcome).toBe('requires-review');
        expect(toLegacyRichText(converted.document ?? { version: 1, blocks: [] })).toEqual({
            outcome: 'exact',
            value: legacy,
            diagnostics: [],
        });
    });

    it('should write a whole unknown block with a stored column break back exact', () => {
        const node = { type: 'emoji', breakAfterColumn: 'active', children: [] };

        expectExact([node], [node]);
    });

    it('should write the column break that follows a whole unknown block over its stored one', () => {
        expectExact(
            [{ type: 'emoji', breakAfterColumn: 'active', children: [] }, { type: 'columnBreak' }],
            [{ type: 'emoji', breakAfterColumn: 'active', children: [] }],
            { columns: 2 },
        );
    });

    it('should write an inactive column break stored on a paragraph back exact when no column break follows', () => {
        expectExact(
            [{ type: 'paragraph', breakAfterColumn: 'inactive', children: [] }],
            [{ type: 'p', breakAfterColumn: 'inactive', children: [{ text: '' }] }],
        );
    });

    it('should write an empty list that convert keeps with its active column break back exact', () => {
        const legacy = [
            { type: 'ul', breakAfterColumn: 'active', children: [] },
            { type: 'p', children: [{ text: 'Ipsum' }] },
        ];
        const converted = convertLegacyRichText(JSON.stringify(legacy));

        expect(toLegacyRichText(converted.document ?? { version: 1, blocks: [] }, { columns: 2 })).toEqual({
            outcome: 'exact',
            value: legacy,
            diagnostics: [],
        });
    });

    it('should write undeclared keys of known blocks back after the declared keys and before children', () => {
        const result = toLegacy([{ type: 'paragraph', lineHeight: 2, align: 'center', children: [{ text: 'a' }] }]);

        expect(JSON.stringify(result.value)).toBe(
            '[{"type":"p","align":"center","lineHeight":2,"children":[{"text":"a"}]}]',
        );
    });

    it('should keep a __proto__ key of a block as plain data', () => {
        const block: StoredBlock = { type: 'paragraph' };
        Object.defineProperty(block, '__proto__', { value: { polluted: true }, enumerable: true });
        block.children = [{ text: 'a' }];
        const result = toLegacy([block]);

        expect(result.outcome).toBe('exact');
        expect(Object.keys(result.value?.[0] ?? {})).toEqual(['type', '__proto__', 'children']);
        expect(Reflect.get({}, 'polluted')).toBeUndefined();
    });
});

describe('toLegacyRichText closest legacy forms', () => {
    it.each(['table', 'tableRow', 'tableCell', 'tableHeader'])(
        'should write an empty %s block as an empty paragraph',
        (type) => {
            expectLossy([{ type, children: [] }], [EMPTY_PARAGRAPH], [{ code: 'lost-block', path: [0] }]);
        },
    );

    it('should write a code block as a paragraph that keeps its text', () => {
        expectLossy(
            [{ type: 'codeBlock', language: 'ts', children: [{ text: 'const a = 1;\nconst b = 2;' }] }],
            [{ type: 'p', children: [{ text: 'const a = 1;\nconst b = 2;' }] }],
            [{ code: 'lost-block', path: [0] }],
        );
    });

    it('should write a horizontal rule as an empty paragraph', () => {
        expectLossy([{ type: 'horizontalRule' }], [EMPTY_PARAGRAPH], [{ code: 'lost-block', path: [0] }]);
    });

    it('should write a table as a paragraph holding the text of each cell on its own line', () => {
        const table = {
            type: 'table',
            children: [
                {
                    type: 'tableRow',
                    children: [
                        { type: 'tableHeader', children: [paragraph({ text: 'Name' })] },
                        {
                            type: 'tableCell',
                            children: [
                                paragraph(
                                    { text: 'Ada ', bold: true },
                                    { type: 'mention', id: 'user-1', username: '@ada', name: 'Lovelace' },
                                ),
                            ],
                        },
                    ],
                },
            ],
        };

        expectLossy(
            [table, { type: 'columnBreak' }],
            [{ type: 'p', breakAfterColumn: 'active', children: [{ text: 'Name\nAda Lovelace' }] }],
            [{ code: 'lost-block', path: [0] }],
            { columns: 2 },
        );
    });

    it('should drop the start of a numbered list and still collect its other findings', () => {
        expectLossy(
            [
                {
                    type: 'numberedList',
                    start: 3,
                    children: [{ type: 'listItem', children: [{ type: 'table', children: [] }] }],
                },
            ],
            [{ type: 'ol', children: [EMPTY_LIST_ITEM] }],
            [
                { code: 'lost-property', path: [0] },
                { code: 'lost-block', path: [0, 0, 0] },
            ],
        );
    });

    it.each([
        {
            name: 'an empty bullet list',
            block: { type: 'bulletList', children: [] },
            legacy: [{ type: 'ul', children: [EMPTY_LIST_ITEM] }],
            path: [0],
        },
        {
            name: 'an empty numbered list',
            block: { type: 'numberedList', children: [] },
            legacy: [{ type: 'ol', children: [EMPTY_LIST_ITEM] }],
            path: [0],
        },
        {
            name: 'an empty list item',
            block: { type: 'bulletList', children: [{ type: 'listItem', children: [] }] },
            legacy: [{ type: 'ul', children: [EMPTY_LIST_ITEM] }],
            path: [0, 0],
        },
        { name: 'an empty check list', block: checkList(), legacy: [EMPTY_CHECKBOX_ITEM], path: [0] },
    ])('should write $name with one empty item', ({ block, legacy, path }) => {
        expectLossy([block], legacy, [{ code: 'lost-block', path }]);
    });

    it('should write a check item without a paragraph first or with extra children as a checkbox item holding its text', () => {
        expectLossy(
            [
                checkList(
                    { type: 'checkItem', children: [] },
                    { type: 'checkItem', children: [{ type: 'quote', children: [] }] },
                    { type: 'checkItem', children: [paragraph({ text: 'One' }), paragraph({ text: 'Two' })] },
                    { type: 'checkItem', children: [paragraph(), paragraph()], checked: true },
                ),
            ],
            [
                EMPTY_CHECKBOX_ITEM,
                EMPTY_CHECKBOX_ITEM,
                { type: 'checkbox-item', children: [{ text: 'One\nTwo' }] },
                { type: 'checkbox-item', checked: true, children: [{ text: '' }] },
            ],
            [
                { code: 'lost-block', path: [0, 0] },
                { code: 'lost-block', path: [0, 1] },
                { code: 'lost-block', path: [0, 2] },
                { code: 'lost-block', path: [0, 3] },
            ],
        );
    });

    it.each(['inProgress', 'maybe', null])('should write a check item checked as %j unchecked', (checked) => {
        expectLossy(
            [checkList({ type: 'checkItem', checked, children: [paragraph()] })],
            [EMPTY_CHECKBOX_ITEM],
            [{ code: 'lost-property', path: [0, 0] }],
        );
    });

    it('should write a check list inside a list item or a text block as its text', () => {
        expectLossy(
            [
                { type: 'bulletList', children: [{ type: 'listItem', children: [checkList(checkItem('One'))] }] },
                { type: 'paragraph', children: [checkList(checkItem('One'))] },
            ],
            [
                { type: 'ul', children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'One' }] }] }] },
                legacyParagraph({ text: 'One' }),
            ],
            [
                { code: 'lost-block', path: [0, 0, 0] },
                { code: 'lost-inline', path: [1, 0] },
            ],
        );
    });

    it('should join a check list that follows another check list directly to it', () => {
        expectLossy(
            [checkList(checkItem('One')), checkList(checkItem('Two'))],
            [
                { type: 'checkbox-item', children: [{ text: 'One' }] },
                { type: 'checkbox-item', children: [{ text: 'Two' }] },
            ],
            [{ code: 'lost-block', path: [1] }],
        );
    });

    it('should write a text style or a quote inside a list item as a list item paragraph with its marks', () => {
        expectLossy(
            [
                {
                    type: 'bulletList',
                    children: [
                        {
                            type: 'listItem',
                            children: [
                                { type: 'quote', align: 'center', children: [{ text: 'Said', italic: true }] },
                                { type: 'textStyle', style: 'heading1', children: [{ text: 'Title' }] },
                            ],
                        },
                    ],
                },
            ],
            [
                {
                    type: 'ul',
                    children: [
                        {
                            type: 'li',
                            children: [
                                { type: 'lic', align: 'center', children: [{ text: 'Said', italic: true }] },
                                { type: 'lic', children: [{ text: 'Title' }] },
                            ],
                        },
                    ],
                },
            ],
            [
                { code: 'lost-block', path: [0, 0, 0] },
                { code: 'lost-block', path: [0, 0, 1] },
            ],
        );
    });

    it.each([
        { name: 'first', blocks: [{ type: 'columnBreak' }, paragraph()], legacy: [EMPTY_PARAGRAPH], path: [0] },
        {
            name: 'after another column break',
            blocks: [paragraph(), { type: 'columnBreak' }, { type: 'columnBreak' }],
            legacy: [{ type: 'p', breakAfterColumn: 'active', children: [{ text: '' }] }],
            path: [2],
        },
        {
            name: 'inside a list item',
            blocks: [{ type: 'bulletList', children: [{ type: 'listItem', children: [{ type: 'columnBreak' }] }] }],
            legacy: [{ type: 'ul', children: [EMPTY_LIST_ITEM] }],
            path: [0, 0, 0],
        },
    ])('should drop a column break that is $name', ({ blocks, legacy, path }) => {
        expectLossy(blocks, legacy, [{ code: 'lost-block', path }], { columns: 2 });
    });

    it('should drop the keys of a column break of its own', () => {
        expectLossy(
            [paragraph(), { type: 'columnBreak', note: 'x' }],
            [{ type: 'p', breakAfterColumn: 'active', children: [{ text: '' }] }],
            [{ code: 'lost-property', path: [1] }],
            { columns: 2 },
        );
    });

    const linkedA = [{ text: '' }, { type: 'a', url: '/a', target: '_self', children: [{ text: 'a' }] }, { text: '' }];

    it.each<InlineCase>([
        {
            name: 'a colour tinycolor cannot read',
            node: { text: 'a', fontColor: { color: 'not a colour' } },
            children: [{ text: 'a' }],
            code: 'lost-mark',
        },
        {
            name: 'a font colour without a colour',
            node: { text: 'a', fontColor: {} },
            children: [{ text: 'a' }],
            code: 'lost-mark',
        },
        {
            name: 'both subscript and superscript',
            node: { text: 'a', subscript: true, superscript: true },
            children: [{ text: 'a', subscript: true }],
            code: 'lost-mark',
        },
        {
            name: 'a mark with a value other than true',
            node: { text: 'a', bold: false },
            children: [{ text: 'a' }],
            code: 'lost-mark',
        },
        { name: 'a link without an href', node: { text: 'a', link: {} }, children: [{ text: 'a' }], code: 'lost-mark' },
        {
            name: 'a link with a key of its own',
            node: { text: 'a', link: { href: '/a', rel: 'x' } },
            children: linkedA,
            code: 'lost-mark',
        },
        {
            name: 'a link with an unknown appearance',
            node: { text: 'a', link: { href: '/a', appearance: 'ghost' } },
            children: linkedA,
            code: 'lost-mark',
        },
        {
            name: 'a link opened in a new tab by a value other than true',
            node: { text: 'a', link: { href: '/a', openInNewTab: 'yes' } },
            children: linkedA,
            code: 'lost-mark',
        },
        { name: 'text that is not a string', node: { text: 5 }, children: [{ text: '' }], code: 'lost-inline' },
        { name: 'a leaf without text', node: {}, children: [{ text: '' }], code: 'lost-inline' },
    ])('should write the closest leaf for a leaf with $name', ({ node, children, code }) => {
        expectLossy([paragraph(node)], [legacyParagraph(...children)], [{ code, path: [0, 0] }]);
    });

    it('should report a leaf that lost several marks once', () => {
        expectLossy(
            [paragraph({ text: 'a', bold: false, italic: 'x', link: {} })],
            [legacyParagraph({ text: 'a' })],
            [{ code: 'lost-mark', path: [0, 0] }],
        );
    });

    const unnamedMention = { type: 'mention', value: '', category: 'user', id: 'user-1', children: [{ text: '' }] };

    it.each<InlineCase>([
        {
            name: 'an unknown kind',
            node: { type: 'mention', id: 'user-1', username: '', name: 'One', kind: 'team' },
            children: [{ text: 'One' }],
            code: 'lost-inline',
        },
        {
            name: 'a key of its own',
            node: { type: 'mention', id: 'user-1', username: '', name: '', extra: 1 },
            children: [{ text: '' }, unnamedMention, { text: '' }],
            code: 'lost-property',
        },
        {
            name: 'a value key',
            node: { type: 'mention', id: 'user-1', username: '', name: '', value: 'x' },
            children: [{ text: '' }, unnamedMention, { text: '' }],
            code: 'lost-property',
        },
        {
            name: 'a key on a break',
            node: { type: 'break', extra: 1 },
            children: [{ text: '\n' }],
            code: 'lost-property',
        },
        {
            name: 'a known block type in an inline position',
            node: { type: 'paragraph', children: [{ text: 'Lorem' }] },
            children: [{ text: 'Lorem' }],
            code: 'lost-inline',
        },
        {
            name: 'an unknown inline without children',
            node: { type: 'emoji' },
            children: [{ text: '' }],
            code: 'lost-inline',
        },
    ])('should write the closest inline for an inline with $name', ({ node, children, code }) => {
        expectLossy([paragraph(node)], [legacyParagraph(...children)], [{ code, path: [0, 0] }]);
    });

    it.each<BlockCase>([
        {
            name: 'a style the format does not have',
            block: { type: 'textStyle', style: 'heading9', children: [{ text: 'a', bold: true }] },
            legacy: legacyParagraph({ text: 'a', bold: true }),
            code: 'lost-block',
        },
        {
            name: 'a style that is not text',
            block: { type: 'textStyle', style: 1, children: [] },
            legacy: EMPTY_PARAGRAPH,
            code: 'lost-block',
        },
        {
            name: 'children that are not a list',
            block: { type: 'paragraph', children: 'text' },
            legacy: EMPTY_PARAGRAPH,
            code: 'lost-inline',
        },
        { name: 'no children', block: { type: 'paragraph' }, legacy: EMPTY_PARAGRAPH, code: 'lost-inline' },
        {
            name: 'an unknown type without children',
            block: { type: 'emoji' },
            legacy: EMPTY_PARAGRAPH,
            code: 'lost-block',
        },
    ])('should write the closest block for a block with $name', ({ block, legacy, code }) => {
        expectLossy([block], [legacy], [{ code, path: [0] }]);
    });

    it('should report the document keys other than version and blocks once at the root', () => {
        const document = { version: 1 as const, blocks: [paragraph({ text: 'a' })], title: 'Lorem', locale: 'en' };

        expect(toLegacyRichText(document)).toEqual({
            outcome: 'lossy',
            value: [legacyParagraph({ text: 'a' })],
            diagnostics: [{ code: 'lost-property', path: [] }],
        });
    });

    it.each([{ blocks: [] }, { version: 2, blocks: [] }, { version: '1', blocks: [] }, { version: null, blocks: [] }])(
        'should write the document %j whose version is not 1 as not reversible',
        (document) => {
            const result: unknown = Reflect.apply(toLegacyRichText, undefined, [document]);

            expect(result).toEqual({ outcome: 'not-reversible', diagnostics: [{ code: 'lost-document', path: [] }] });
        },
    );

    it.each([{ version: 1 }, { version: 1, blocks: 'text' }, { version: 1, blocks: { type: 'paragraph' } }])(
        'should write the document %j whose blocks are not a list as not reversible',
        (document) => {
            const result: unknown = Reflect.apply(toLegacyRichText, undefined, [document]);

            expect(result).toEqual({ outcome: 'not-reversible', diagnostics: [{ code: 'lost-document', path: [] }] });
        },
    );

    it('should skip a block that is not a node and keep its siblings', () => {
        const document = { version: 1, blocks: [paragraph({ text: 'a' }), null, { type: 'columnBreak' }] };
        const result: unknown = Reflect.apply(toLegacyRichText, undefined, [document, { columns: 2 }]);

        expect(result).toEqual({
            outcome: 'lossy',
            value: [{ type: 'p', breakAfterColumn: 'active', children: [{ text: 'a' }] }],
            diagnostics: [{ code: 'lost-block', path: [1] }],
        });
    });

    it('should write a leaf without type and text as the text of its children', () => {
        expectLossy(
            [paragraph({ children: [{ text: 'x' }] })],
            [legacyParagraph({ text: 'x' })],
            [{ code: 'lost-inline', path: [0, 0] }],
        );
    });

    it('should report each code once on a path that lost several things', () => {
        expectLossy(
            [paragraph({ text: 'a\nb', bold: false })],
            [legacyParagraph({ text: 'a\nb' })],
            [
                { code: 'lost-inline', path: [0, 0] },
                { code: 'lost-mark', path: [0, 0] },
            ],
        );
    });

    it('should write a list item with an empty paragraph as a list item with an empty paragraph leaf', () => {
        expectExact(
            [{ type: 'bulletList', children: [{ type: 'listItem', children: [paragraph()] }] }],
            [{ type: 'ul', children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: '' }] }] }] }],
        );
    });

    it.each([
        { name: 'an anchor with an unsafe url', node: { type: 'a', url: 'javascript:alert(1)', children: [] } },
        { name: 'a button without a url', node: { type: 'button', children: [] } },
        {
            name: 'an anchor whose chosen link has an unsafe address',
            node: {
                type: 'a',
                url: '/page',
                chosenLink: { searchResult: { link: 'javascript:alert(1)' } },
                children: [],
            },
        },
    ])('should write $name as its text instead of a legacy link', ({ node }) => {
        expectLossy(
            [paragraph(node), node],
            [EMPTY_PARAGRAPH, EMPTY_PARAGRAPH],
            [
                { code: 'lost-inline', path: [0, 0] },
                { code: 'lost-block', path: [1] },
            ],
        );
    });

    it.each([
        {
            name: 'an unknown block holding an anchor with an unsafe url',
            node: { type: 'callout', children: [{ type: 'a', url: 'javascript:alert(1)', children: [] }] },
            text: '',
        },
        {
            name: 'a safe anchor holding a nested button with an unsafe url',
            node: {
                type: 'a',
                url: '/page',
                children: [{ text: 'x' }, { type: 'button', url: 'data:text/html,x', children: [] }],
            },
            text: 'x',
        },
        {
            name: 'an unknown block whose property holds a link with an unsafe chosen link',
            node: {
                type: 'callout',
                children: [],
                extra: [
                    { type: 'a', url: '/page', chosenLink: { searchResult: { link: 'vbscript:x' } }, children: [] },
                ],
            },
            text: '',
        },
    ])('should write $name as its text', ({ node, text }) => {
        expectLossy(
            [paragraph(node), node],
            [legacyParagraph({ text }), legacyParagraph({ text })],
            [
                { code: 'lost-inline', path: [0, 0] },
                { code: 'lost-block', path: [1] },
            ],
        );
    });

    it.each([['javascript:alert(1)'], 5, {}, null, true])(
        'should write an anchor whose chosen link address %j is not a string as its text',
        (link) => {
            const node = {
                type: 'a',
                url: '/page',
                chosenLink: { searchResult: { link } },
                children: [{ text: 'Page' }],
            };

            expectLossy(
                [paragraph(node)],
                [legacyParagraph({ text: 'Page' })],
                [{ code: 'lost-inline', path: [0, 0] }],
            );
        },
    );

    it.each<LostCase>([
        {
            name: 'a text leaf link in an unknown block',
            blocks: [{ type: 'callout', children: [{ text: 'x', link: { href: 'javascript:alert(1)' } }] }],
            legacy: [legacyParagraph({ text: 'x' })],
            code: 'lost-block',
            path: [0],
        },
        {
            name: 'an undeclared value on a paragraph',
            blocks: [{ type: 'paragraph', extra: { type: 'a', url: 'javascript:alert(1)' }, children: [] }],
            legacy: [EMPTY_PARAGRAPH],
            code: 'lost-property',
            path: [0],
        },
        {
            name: 'an undeclared value holding an href on a list',
            blocks: [
                {
                    type: 'bulletList',
                    extra: [{ href: 'vbscript:x' }],
                    children: [{ type: 'listItem', children: [paragraph()] }],
                },
            ],
            legacy: [{ type: 'ul', children: [EMPTY_LIST_ITEM] }],
            code: 'lost-property',
            path: [0],
        },
        {
            name: 'an undeclared value on a list item',
            blocks: [
                {
                    type: 'bulletList',
                    children: [{ type: 'listItem', extra: { url: 'data:text/html,x' }, children: [paragraph()] }],
                },
            ],
            legacy: [{ type: 'ul', children: [EMPTY_LIST_ITEM] }],
            code: 'lost-property',
            path: [0, 0],
        },
        {
            name: 'an undeclared value on a check item',
            blocks: [checkList({ type: 'checkItem', extra: { href: 'javascript:x' }, children: [paragraph()] })],
            legacy: [EMPTY_CHECKBOX_ITEM],
            code: 'lost-property',
            path: [0, 0],
        },
        {
            name: 'an unknown mark value on a leaf',
            blocks: [paragraph({ text: 'a', extra: { href: 'javascript:x' } })],
            legacy: [legacyParagraph({ text: 'a' })],
            code: 'lost-property',
            path: [0, 0],
        },
        {
            name: 'a chosen link that is not a string in an undeclared value',
            blocks: [{ type: 'paragraph', extra: { chosenLink: { searchResult: { link: ['x'] } } }, children: [] }],
            legacy: [EMPTY_PARAGRAPH],
            code: 'lost-property',
            path: [0],
        },
    ])('should drop $name that holds an unsafe address', ({ blocks, legacy, code, path }) => {
        expectLossy(blocks, legacy, [{ code, path }]);
    });

    it.each([
        {
            name: 'a paragraph',
            build: (entry: object): StoredBlock[] => [{ type: 'paragraph', ...entry, children: [] }],
            legacy: [EMPTY_PARAGRAPH],
            path: [0],
        },
        {
            name: 'a leaf',
            build: (entry: object): StoredBlock[] => [paragraph({ text: 'a', ...entry })],
            legacy: [legacyParagraph({ text: 'a' })],
            path: [0, 0],
        },
        {
            name: 'a list',
            build: (entry: object): StoredBlock[] => [
                { type: 'bulletList', ...entry, children: [{ type: 'listItem', children: [paragraph()] }] },
            ],
            legacy: [{ type: 'ul', children: [EMPTY_LIST_ITEM] }],
            path: [0],
        },
        {
            name: 'a list item',
            build: (entry: object): StoredBlock[] => [
                { type: 'bulletList', children: [{ type: 'listItem', ...entry, children: [paragraph()] }] },
            ],
            legacy: [{ type: 'ul', children: [EMPTY_LIST_ITEM] }],
            path: [0, 0],
        },
        {
            name: 'a check item',
            build: (entry: object): StoredBlock[] => [
                checkList({ type: 'checkItem', ...entry, children: [paragraph()] }),
            ],
            legacy: [EMPTY_CHECKBOX_ITEM],
            path: [0, 0],
        },
    ])('should drop the undeclared address of $name when it is unsafe', ({ build, legacy, path }) => {
        for (const entry of [
            { url: 'javascript:alert(1)' },
            { href: 'javascript:alert(1)' },
            { chosenLink: { searchResult: { link: 'javascript:alert(1)' } } },
        ]) {
            expectLossy(build(entry), legacy, [{ code: 'lost-property', path }]);
        }
    });

    it('should write undeclared values with safe addresses back as stored', () => {
        const extra = {
            href: 'https://example.com',
            url: '/page',
            empty: '',
            chosenLink: { searchResult: { link: '/a' } },
        };

        expectExact(
            [{ type: 'paragraph', extra, children: [{ text: 'a', other: extra }] }],
            [{ type: 'p', extra, children: [{ text: 'a', other: extra }] }],
        );
    });

    it('should write an unknown block holding safe links and other nested objects back as stored', () => {
        const node = {
            type: 'callout',
            children: [{ type: 'a', url: 'https://example.com', children: [{ text: 'x' }] }],
            meta: { type: 'note', items: [1, { type: 'a', url: '/page' }] },
        };

        expectExact([node], [node]);
    });

    it('should write a whole anchor with safe addresses back as stored', () => {
        const node = {
            type: 'a',
            url: '/page',
            rel: 'nofollow',
            chosenLink: { searchResult: { link: 'https://example.com/a' }, other: 1 },
            children: [{ text: 'Page' }],
        };

        expectExact([paragraph(node)], [{ type: 'p', children: [{ text: '' }, node, { text: '' }] }]);
    });

    it.each(['_blank', '_self'])('should write a whole anchor with the target %s back as stored', (target) => {
        const node = { type: 'a', url: '/page', target, children: [{ text: 'Page' }] };

        expectExact([paragraph(node)], [{ type: 'p', children: [{ text: '' }, node, { text: '' }] }]);
    });

    it.each(['_new', '_top', 'javascript:alert(1)', 1])(
        'should drop the target %s of a whole anchor or button',
        (target) => {
            const anchor = { type: 'a', url: '/page', target, children: [{ text: 'Page' }] };
            const button = { type: 'button', url: '/page', buttonStyle: 'primary', target, children: [{ text: 'Go' }] };
            const callout = { type: 'callout', children: [{ type: 'p', children: [button] }] };

            expectLossy(
                [paragraph(anchor), callout],
                [
                    {
                        type: 'p',
                        children: [
                            { text: '' },
                            { type: 'a', url: '/page', children: [{ text: 'Page' }] },
                            { text: '' },
                        ],
                    },
                    {
                        type: 'callout',
                        children: [
                            {
                                type: 'p',
                                children: [
                                    {
                                        type: 'button',
                                        url: '/page',
                                        buttonStyle: 'primary',
                                        children: [{ text: 'Go' }],
                                    },
                                ],
                            },
                        ],
                    },
                ],
                [
                    { code: 'lost-property', path: [0, 0] },
                    { code: 'lost-property', path: [1, 0, 0] },
                ],
            );
        },
    );

    it('should keep the line feed of a leaf, which legacy reads as a break', () => {
        expectLossy(
            [paragraph({ text: 'a\nb' })],
            [legacyParagraph({ text: 'a\nb' })],
            [{ code: 'lost-inline', path: [0, 0] }],
        );
    });

    it('should keep a font colour and drop its key other than color', () => {
        expectLossy(
            [paragraph({ text: 'a', fontColor: { color: '#ff0000', opacity: 0.5 } })],
            [legacyParagraph({ text: 'a', color: 'rgba(255, 0, 0, 1.00)' })],
            [{ code: 'lost-mark', path: [0, 0] }],
        );
    });

    it.each<PropertyCase>([
        {
            name: 'an undeclared indent on a check item nested a level down',
            blocks: [checkList(checkItem('One', checkList({ type: 'checkItem', indent: 5, children: [paragraph()] })))],
            legacy: [
                { type: 'checkbox-item', children: [{ text: 'One' }] },
                { type: 'checkbox-item', indent: 1, children: [{ text: '' }] },
            ],
            path: [0, 0, 1, 0],
        },
        {
            name: 'an undeclared breakAfterColumn on a block followed by a column break',
            blocks: [{ type: 'paragraph', breakAfterColumn: 'active', children: [] }, { type: 'columnBreak' }],
            legacy: [{ type: 'p', breakAfterColumn: 'active', children: [{ text: '' }] }],
            path: [0],
        },
        {
            name: 'an undeclared text on a block',
            blocks: [{ type: 'paragraph', text: 'x', children: [] }],
            legacy: [EMPTY_PARAGRAPH],
            path: [0],
        },
        {
            name: 'an undeclared color beside a font colour',
            blocks: [paragraph({ text: 'a', fontColor: { color: '#ff0000' }, color: 'blue' })],
            legacy: [legacyParagraph({ text: 'a', color: 'rgba(255, 0, 0, 1.00)' })],
            path: [0, 0],
        },
        {
            name: 'an undeclared children on a leaf',
            blocks: [paragraph({ text: 'a', children: [] })],
            legacy: [legacyParagraph({ text: 'a' })],
            path: [0, 0],
        },
        {
            name: 'an undeclared breakAfterColumn on a list followed by a column break',
            blocks: [
                {
                    type: 'bulletList',
                    breakAfterColumn: 'x',
                    children: [{ type: 'listItem', children: [paragraph()] }],
                },
                { type: 'columnBreak' },
            ],
            legacy: [{ type: 'ul', breakAfterColumn: 'active', children: [EMPTY_LIST_ITEM] }],
            path: [0],
        },
    ])('should drop $name that clashes with a key the writer sets', ({ blocks, legacy, path }) => {
        expectLossy(blocks, legacy, [{ code: 'lost-property', path }], { columns: 2 });
    });

    it.each<PropertyCase>([
        {
            name: 'an undeclared indent on a check item at level one',
            blocks: [checkList({ type: 'checkItem', indent: 3, children: [paragraph()] })],
            legacy: [EMPTY_CHECKBOX_ITEM],
            path: [0, 0],
        },
        {
            name: 'an undeclared breakAfterColumn on a block with no column break after it',
            blocks: [{ type: 'paragraph', breakAfterColumn: 'active', children: [] }],
            legacy: [EMPTY_PARAGRAPH],
            path: [0],
        },
        {
            name: 'an undeclared color on a leaf without a font colour',
            blocks: [paragraph({ text: 'a', color: 'blue' })],
            legacy: [legacyParagraph({ text: 'a' })],
            path: [0, 0],
        },
        {
            name: 'an undeclared align on a check item',
            blocks: [checkList({ type: 'checkItem', align: 'center', children: [paragraph()] })],
            legacy: [EMPTY_CHECKBOX_ITEM],
            path: [0, 0],
        },
    ])('should drop $name because the legacy editor gives that key a meaning', ({ blocks, legacy, path }) => {
        expectLossy(blocks, legacy, [{ code: 'lost-property', path }]);
    });

    it.each([
        { name: 'one that the check item also has', paragraph: { type: 'paragraph', note: 'x', children: [] } },
        { name: 'one that only the paragraph has', paragraph: { type: 'paragraph', checked: true, children: [] } },
    ])('should drop an undeclared key of the paragraph of a check item, $name', ({ paragraph }) => {
        expectLossy(
            [checkList({ type: 'checkItem', note: 'y', checked: true, children: [paragraph] })],
            [{ type: 'checkbox-item', checked: true, note: 'y', children: [{ text: '' }] }],
            [{ code: 'lost-property', path: [0, 0, 0] }],
        );
    });

    it('should still write the undeclared keys of the check item itself', () => {
        expectExact(
            [checkList({ type: 'checkItem', note: 'y', children: [paragraph()] })],
            [{ type: 'checkbox-item', note: 'y', children: [{ text: '' }] }],
        );
    });

    it.each(['emoji', 'mention'])('should write an unknown %s node with a text key as its text', (type) => {
        expectLossy(
            [{ type: 'unknownBlock', text: 'x', children: [] }, paragraph({ type, text: 'x', children: [] })],
            [legacyParagraph({ text: 'x' }), legacyParagraph({ text: 'x' })],
            [
                { code: 'lost-block', path: [0] },
                { code: 'lost-inline', path: [1, 0] },
            ],
        );
    });

    it('should still write undeclared keys the legacy editor gives no meaning on that node', () => {
        expectExact(
            [
                {
                    type: 'bulletList',
                    align: 'center',
                    children: [{ type: 'listItem', children: [paragraph({ text: 'a', textStyle: 'heading9' })] }],
                },
                { type: 'paragraph', indent: 5, children: [] },
            ],
            [
                {
                    type: 'ul',
                    align: 'center',
                    children: [
                        {
                            type: 'li',
                            children: [{ type: 'lic', children: [{ text: 'a', textStyle: 'heading9' }] }],
                        },
                    ],
                },
                { type: 'p', indent: 5, children: [{ text: '' }] },
            ],
        );
    });

    it('should write every block it can and report each path that lost something', () => {
        expectLossy(
            [
                paragraph({ text: 'fine' }),
                { type: 'table', children: [paragraph({ text: 'cell' })] },
                { type: 'columnBreak' },
                { type: 'columnBreak' },
            ],
            [
                legacyParagraph({ text: 'fine' }),
                { type: 'p', breakAfterColumn: 'active', children: [{ text: 'cell' }] },
            ],
            [
                { code: 'lost-block', path: [1] },
                { code: 'lost-block', path: [3] },
            ],
            { columns: 2 },
        );
    });

    it('should write a list nested deeper than the writer follows as a list item paragraph holding its text', () => {
        let list: StoredBlock = {
            type: 'bulletList',
            children: [{ type: 'listItem', children: [paragraph({ text: 'deepest' })] }],
        };
        for (let level = 0; level < DEEP_LIST_LEVELS; level++) {
            list = { type: 'bulletList', children: [{ type: 'listItem', children: [paragraph({ text: 'a' }), list] }] };
        }

        const result = toLegacy([list]);

        expect(result.outcome).toBe('lossy');
        expect(result.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(['lost-block']);
        expect(JSON.stringify(result.value)).toMatch(DEEPEST_TEXT_PARAGRAPH);
    });

    it.each([
        { name: 'the deepest the writer keeps', levels: DEEPEST_KEPT_LIST_LEVELS, outcome: 'exact', codes: [] },
        { name: 'one level deeper', levels: DEEPEST_KEPT_LIST_LEVELS + 1, outcome: 'lossy', codes: ['lost-block'] },
    ])('should write a bullet list nested $name so that the reader accepts it', ({ levels, outcome, codes }) => {
        const result = toLegacy([nestedBulletList(levels)]);

        expect(result.outcome).toBe(outcome);
        expect(result.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(codes);
        expect(convertLegacyRichText(JSON.stringify(result.value)).outcome).not.toBe('unsupported');
    });

    it.each([
        { name: 'at the deepest level the reader accepts', levels: MAX_DEPTH, outcome: 'exact', codes: [] },
        { name: 'one level deeper', levels: MAX_DEPTH + 1, outcome: 'lossy', codes: ['lost-block'] },
    ])('should write a check list nested $name so that the reader accepts it', ({ levels, outcome, codes }) => {
        const result = toLegacy([nestedCheckList(levels)]);

        expect(result.outcome).toBe(outcome);
        expect(result.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(codes);
        expect(convertLegacyRichText(JSON.stringify(result.value)).outcome).not.toBe('unsupported');
    });
});

const DEEPEST_INLINE_CHAIN = MAX_DEPTH - 2;
const DEEPEST_BLOCK_CHAIN_IN_LIST_ITEM = MAX_DEPTH - 3;

describe('toLegacyRichText unknown content deep where it is written', () => {
    it.each([
        { name: 'fits exactly', length: DEEPEST_INLINE_CHAIN, outcome: 'exact', codes: [] },
        { name: 'is one level too deep', length: DEEPEST_INLINE_CHAIN + 1, outcome: 'lossy', codes: ['lost-inline'] },
    ])('should write an unknown inline chain that $name below a paragraph', ({ length, outcome, codes }) => {
        const result = toLegacy([paragraph(unknownChain(length))]);

        expect(result.outcome).toBe(outcome);
        expect(result.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(codes);
        expect(convertLegacyRichText(JSON.stringify(result.value)).outcome).not.toBe('unsupported');
    });

    it('should measure a text leaf with element keys inside an unknown inline as a leaf, as the reader does', () => {
        let chain: StoredBlock = { type: 'x', children: [{ text: 'a', type: 'y', children: [{ text: 'b' }] }] };
        for (let level = 1; level < DEEPEST_INLINE_CHAIN; level++) {
            chain = { type: 'x', children: [chain] };
        }

        const result = toLegacy([paragraph(chain)]);

        expect(result.outcome).toBe('exact');
        expect(convertLegacyRichText(JSON.stringify(result.value)).outcome).not.toBe('unsupported');
    });

    it('should write an unknown inline chain that fits at the legacy depth of a check item nested deeper than a list allows', () => {
        const deepest = checkList({
            type: 'checkItem',
            children: [paragraph(unknownChain(DEEPEST_INLINE_CHAIN))],
        });
        const result = toLegacy([checkList(checkItem('a', checkList(checkItem('b', deepest))))]);

        expect(result.outcome).toBe('exact');
        expect(convertLegacyRichText(JSON.stringify(result.value)).outcome).not.toBe('unsupported');
    });

    it.each([
        { name: 'fits exactly', length: DEEPEST_BLOCK_CHAIN_IN_LIST_ITEM, outcome: 'exact', codes: [] },
        {
            name: 'is one level too deep',
            length: DEEPEST_BLOCK_CHAIN_IN_LIST_ITEM + 1,
            outcome: 'lossy',
            codes: ['lost-block'],
        },
    ])('should write an unknown block chain that $name inside a list item', ({ length, outcome, codes }) => {
        const item: StoredBlock = { type: 'listItem', children: [unknownChain(length)] };
        const list: StoredBlock = { type: 'bulletList', children: [item] };

        const result = toLegacy([list]);

        expect(result.outcome).toBe(outcome);
        expect(result.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(codes);
        expect(convertLegacyRichText(JSON.stringify(result.value)).outcome).not.toBe('unsupported');
    });
});

describe('toLegacyRichText links', () => {
    it.each([
        { openInNewTab: true, target: '_blank' },
        { openInNewTab: undefined, target: '_self' },
    ])('should write the target $target for openInNewTab $openInNewTab', ({ openInNewTab, target }) => {
        expectExact(
            [paragraph({ text: 'a', link: { href: '/page', openInNewTab } })],
            [
                {
                    type: 'p',
                    children: [
                        { text: '' },
                        { type: 'a', url: '/page', target, children: [{ text: 'a' }] },
                        { text: '' },
                    ],
                },
            ],
        );
    });

    it('should keep a same-tab button same-tab through a round trip', () => {
        const legacy = JSON.stringify([
            {
                type: 'p',
                children: [
                    { text: '' },
                    {
                        type: 'button',
                        url: '/page',
                        target: '_self',
                        buttonStyle: 'secondary',
                        children: [{ text: 'Go' }],
                    },
                    { text: '' },
                ],
            },
        ]);
        const converted = convertLegacyRichText(legacy);

        expect(converted.outcome).toBe('exact');
        const written = toLegacyRichText(converted.document ?? { version: 1, blocks: [] });

        const expected: unknown = JSON.parse(legacy);
        expect(written).toEqual({ outcome: 'exact', value: expected, diagnostics: [] });
    });

    it('should write a button without a target as a new-tab button', () => {
        const converted = convertLegacyRichText(
            JSON.stringify([{ type: 'p', children: [{ type: 'button', url: '/page', children: [{ text: 'Go' }] }] }]),
        );
        const written = toLegacyRichText(converted.document ?? { version: 1, blocks: [] });

        expect(written).toHaveProperty('value', [
            {
                type: 'p',
                children: [
                    { text: '' },
                    {
                        type: 'button',
                        url: '/page',
                        target: '_blank',
                        buttonStyle: 'primary',
                        children: [{ text: 'Go' }],
                    },
                    { text: '' },
                ],
            },
        ]);
    });
});

describe('toLegacyRichText determinism', () => {
    it('should give identical output for the same document on every run', () => {
        const document = {
            version: 1 as const,
            blocks: [paragraph({ text: 'a', bold: true }, { type: 'break' }, { text: 'b' })],
        };

        expect(JSON.stringify(toLegacyRichText(document))).toBe(JSON.stringify(toLegacyRichText(document)));
    });
});
