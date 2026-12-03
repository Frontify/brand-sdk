/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { convertLegacyRichText } from './convertLegacyRichText';
import { MAX_DEPTH } from './limits';
import { toLegacyRichText } from './toLegacyRichText';

type StoredBlock = { type: string; [property: string]: unknown };

const DEEP_LIST_LEVELS = 70;
const LIST_ITEM_CONTENT_DEPTH = 3;
// A list and its item add two path levels each, and the text of the deepest item needs room below it.
const DEEPEST_KEPT_LIST_LEVELS = Math.floor((MAX_DEPTH - LIST_ITEM_CONTENT_DEPTH) / 2);
const DEEPEST_INLINE_CHAIN = MAX_DEPTH - 2;
const DEEPEST_BLOCK_CHAIN_IN_LIST_ITEM = MAX_DEPTH - 3;
const DEEPEST_TEXT_PARAGRAPH = /"type":"lic","children":\[\{"text":"(?:a\\n)+deepest"\}\]/;

const paragraph = (...children: unknown[]): StoredBlock => ({ type: 'paragraph', children });

const toLegacy = (blocks: StoredBlock[]) => {
    return toLegacyRichText({ version: 1, blocks });
};

const expectExact = (blocks: StoredBlock[], expected: unknown): void => {
    expect(toLegacy(blocks)).toEqual({ outcome: 'exact', value: expected, diagnostics: [] });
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

        expect(written.value).toEqual([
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
