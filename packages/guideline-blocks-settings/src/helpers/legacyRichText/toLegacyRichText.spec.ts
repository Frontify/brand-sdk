/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { convertLegacyRichText } from './convertLegacyRichText';
import { toLegacyRichText } from './toLegacyRichText';

type StoredBlock = { type: string; [property: string]: unknown };

const DEEP_LIST_LEVELS = 70;
const DEEPEST_TEXT_PARAGRAPH = /"type":"lic","children":\[\{"text":"(?:a\\n)+deepest"\}\]/;

const paragraph = (...children: unknown[]): StoredBlock => ({ type: 'paragraph', children });

const toLegacy = (blocks: StoredBlock[]) => {
    return toLegacyRichText({ version: 1, blocks });
};

const expectExact = (blocks: StoredBlock[], expected: unknown): void => {
    expect(toLegacy(blocks)).toEqual({ outcome: 'exact', value: expected, diagnostics: [] });
};

describe('toLegacyRichText inline content', () => {
    it('should write marks as true in a fixed order, the colour as rgba and no text style (MIG-25)', () => {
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
        'should write a mention of kind $kind with the category $category and its name as value (MIG-13)',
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

    it('should write the name of a mention as its value ahead of category and id (MIG-13)', () => {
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
    it('should write unknown blocks and unknown inlines back whole in their stored key order (MIG-25)', () => {
        const unknownBlock = { type: 'emoji', name: 'smile', children: [{ text: '' }] };
        const unknownInline = { type: 'link', url: '/page', children: [{ text: 'Page' }] };
        const result = toLegacy([unknownBlock, paragraph(unknownInline)]);

        expect(result).toEqual({
            outcome: 'exact',
            value: [unknownBlock, { type: 'p', children: [unknownInline] }],
            diagnostics: [],
        });
        expect(JSON.stringify(result.value)).toBe(
            JSON.stringify([unknownBlock, { type: 'p', children: [unknownInline] }]),
        );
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

    it('should write undeclared keys of known blocks back after the declared keys and before children (MIG-25)', () => {
        const result = toLegacy([{ type: 'paragraph', lineHeight: 2, align: 'center', children: [{ text: 'a' }] }]);

        expect(JSON.stringify(result.value)).toBe(
            '[{"type":"p","align":"center","lineHeight":2,"children":[{"text":"a"}]}]',
        );
    });

    it('should keep a __proto__ key of a block as plain data (MIG-25)', () => {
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
});

describe('toLegacyRichText links', () => {
    it.each([
        { openInNewTab: true, target: '_blank' },
        { openInNewTab: undefined, target: '_self' },
    ])('should write the target $target for openInNewTab $openInNewTab (MIG-25)', ({ openInNewTab, target }) => {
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

    it('should keep a same-tab button same-tab through a round trip (MIG-60)', () => {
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

    it('should write a button without a target as a new-tab button (MIG-60)', () => {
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
    it('should give identical output for the same document on every run (MIG-26)', () => {
        const document = {
            version: 1 as const,
            blocks: [paragraph({ text: 'a', bold: true }, { type: 'break' }, { text: 'b' })],
        };

        expect(JSON.stringify(toLegacyRichText(document))).toBe(JSON.stringify(toLegacyRichText(document)));
    });
});
