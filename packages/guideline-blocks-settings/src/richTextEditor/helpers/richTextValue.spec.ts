/* (c) Copyright Frontify Ltd., all rights reserved. */

import { getAppBridgeBlockStub } from '@frontify/app-bridge/testing';
import { type RteDocument, toLegacyRichText, toPlainText } from '@frontify/fondue/rich-text-editor';
import { columnBreakPlugin, defaultPlugins, numberedListPlugin } from '@frontify/fondue/rich-text-editor/plugins';
import { describe, expect, it } from 'vitest';

import { getDefaultPluginsWithLinkChooser, getTitlePlugins } from '../plugins/pluginPresets';
import { AllTextStylePlugins, TextStylePluginsWithoutImage } from '../plugins/textStylePlugins';

import { type EditableDocument, UNCOVERED_BLOCK_CODE, readRichTextValue, writeRichTextValue } from './richTextValue';

const COLUMNS = 2;
const EDITOR_PLUGINS = [...defaultPlugins, columnBreakPlugin({ columns: COLUMNS })];
const HTML_VALUE = '<h3><strong>Title</strong></h3><p><em>Body</em></p><ul><li>One</li></ul>';
const NESTED_HTML_DEPTH = 5000;
const OVER_THE_TEXT_LIMIT = 1_000_001;
const DEEP_NESTING = 66;
const DEEP_LIST_LEVELS = 40;
const DEEP_LIST_LINK_LEVEL = 5;
const OVER_THE_BYTE_LIMIT_START = 'start';
const OVER_THE_BYTE_LIMIT_END = 'end';
const OVER_THE_BYTE_LIMIT_TEXT = `${OVER_THE_BYTE_LIMIT_START}${'a'.repeat(5_242_881)}${OVER_THE_BYTE_LIMIT_END}`;
const HTML_OVER_THE_BYTE_LIMIT = `<p>${OVER_THE_BYTE_LIMIT_TEXT}</p>`;

const stringify = (tree: unknown[]): string => JSON.stringify(tree);

// Each level's item carries its own text, and one item carries a link beside its text.
const deepLevelChildren = (level: number): unknown[] => {
    if (level !== DEEP_LIST_LINK_LEVEL) {
        return [{ text: `x${level}` }];
    }

    return [
        { text: `x${level} ` },
        { type: 'a', url: 'https://example.com', children: [{ text: 'docs' }] },
        { text: '' },
    ];
};

const deepBulletList = (levels: number): unknown => {
    let list: unknown = {
        type: 'ul',
        children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'leaf' }] }] }],
    };
    for (let level = levels - 1; level >= 1; level--) {
        list = {
            type: 'ul',
            children: [{ type: 'li', children: [{ type: 'lic', children: deepLevelChildren(level) }, list] }],
        };
    }

    return list;
};

const deepListLines = (): string[] => {
    const lines: string[] = [];
    for (let level = 1; level < DEEP_LIST_LEVELS; level++) {
        if (level === DEEP_LIST_LINK_LEVEL) {
            lines.push(`x${level} docs`);
            continue;
        }

        lines.push(`x${level}`);
    }
    lines.push('leaf');

    return lines;
};

const readEditableDocument = (value: string): EditableDocument => {
    return readRichTextValue(value, EDITOR_PLUGINS, COLUMNS).document;
};

const PARAGRAPH = stringify([{ type: 'p', children: [{ text: 'Lorem ipsum' }] }]);
const ALIGNED_PARAGRAPH = stringify([{ type: 'p', align: 'center', children: [{ text: 'Lorem ipsum' }] }]);
const MARKED_PARAGRAPH = stringify([{ type: 'p', children: [{ text: 'Lorem ipsum', bold: true }] }]);
const STYLED_LIST_ITEM_CONTENT = stringify([
    { type: 'heading2', children: [{ text: 'Brand voice', textStyle: 'heading2' }] },
    {
        type: 'ul',
        children: [
            {
                type: 'li',
                children: [{ type: 'lic', children: [{ text: 'Lead with the outcome' }], textStyle: 'p' }],
            },
            { type: 'li', children: [{ type: 'lic', children: [{ text: 'Use plain words' }] }] },
        ],
    },
]);
const BULLET_LIST = stringify([
    { type: 'ul', children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'Lorem ipsum' }] }] }] },
]);

const IN_PROGRESS_CHECK_LIST: RteDocument = {
    version: 1,
    blocks: [
        {
            type: 'checkList',
            children: [
                {
                    type: 'checkItem',
                    checked: 'inProgress',
                    children: [{ type: 'paragraph', children: [{ text: 'Task' }] }],
                },
            ],
        },
    ],
};
const BULLET_LIST_IN_CHECK_ITEM: RteDocument = {
    version: 1,
    blocks: [
        {
            type: 'checkList',
            children: [
                {
                    type: 'checkItem',
                    children: [
                        { type: 'paragraph', children: [{ text: 'A' }] },
                        {
                            type: 'bulletList',
                            children: [
                                { type: 'listItem', children: [{ type: 'paragraph', children: [{ text: 'B' }] }] },
                            ],
                        },
                    ],
                },
            ],
        },
    ],
};
const COLUMN_BREAK_DOCUMENT: RteDocument = {
    version: 1,
    blocks: [
        { type: 'paragraph', children: [{ text: 'First' }] },
        { type: 'columnBreak' },
        { type: 'paragraph', children: [{ text: 'Second' }] },
    ],
};

const ROUND_TRIP_VALUES = {
    'headings, marks and colour': stringify([
        { type: 'heading1', align: 'center', children: [{ text: 'Title', bold: true }] },
        { type: 'custom2', children: [{ text: 'Sub', italic: true, underline: true, color: 'rgba(255, 0, 0, 1)' }] },
        {
            type: 'p',
            children: [
                { text: 'Styled', strikethrough: true, code: true },
                { text: 'Low', subscript: true },
            ],
        },
    ]),
    'links and buttons': stringify([
        {
            type: 'p',
            children: [
                { text: 'Read ' },
                { type: 'a', url: 'https://example.com/docs', target: '_blank', children: [{ text: 'docs' }] },
                { text: ' or ' },
                {
                    type: 'button',
                    url: 'https://example.com/start',
                    target: '_self',
                    buttonStyle: 'secondary',
                    children: [{ text: 'start' }],
                },
                { text: '' },
            ],
        },
    ]),
    'nested lists': stringify([
        {
            type: 'ul',
            children: [
                {
                    type: 'li',
                    children: [
                        { type: 'lic', children: [{ text: 'First item' }] },
                        {
                            type: 'ol',
                            children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'Nested' }] }] }],
                        },
                    ],
                },
            ],
        },
    ]),
    'check lists': stringify([
        { type: 'checkbox-item', checked: true, children: [{ text: 'Level one' }] },
        { type: 'checkbox-item', indent: 1, align: 'center', children: [{ text: 'Level two' }] },
        { type: 'checkbox-item', children: [{ text: 'Back to one' }] },
    ]),
    'column breaks': stringify([
        { type: 'p', breakAfterColumn: 'active', children: [{ text: 'Left column' }] },
        { type: 'p', children: [{ text: 'Right column' }] },
    ]),
};

describe('readRichTextValue', () => {
    it('should read a value whose column break the plugins do not register as a document that keeps its list', () => {
        const plugins = getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub());
        const stored = readRichTextValue(
            stringify([
                { type: 'p', breakAfterColumn: 'active', children: [{ text: 'first' }] },
                { type: 'ul', children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'item' }] }] }] },
            ]),
            plugins,
            undefined,
        );

        expect(stored.document.blocks.map(({ type }) => type)).toContain('bulletList');
        expect(stored.read).toBe('exact');
    });

    it('should keep the text of a top-level text run and of an unknown block when reading', () => {
        const stored = readRichTextValue(
            stringify([{ text: 'loose' }, { type: 'unknown', children: [{ text: 'kept' }] }]),
            EDITOR_PLUGINS,
            undefined,
        );

        expect(toPlainText(stored.document, { plugins: EDITOR_PLUGINS })).toContain('loose');
        expect(toPlainText(stored.document, { plugins: EDITOR_PLUGINS })).toContain('kept');
    });

    it('should read an exact value as its converted document', () => {
        const stored = readRichTextValue(PARAGRAPH, EDITOR_PLUGINS, undefined);

        expect(stored).toEqual({
            read: 'exact',
            document: { version: 1, blocks: [{ type: 'paragraph', children: [{ text: 'Lorem ipsum' }] }] },
        });
    });

    it('should read an empty value as a document without blocks', () => {
        expect(readRichTextValue(undefined, EDITOR_PLUGINS, undefined)).toEqual({
            read: 'exact',
            document: { version: 1, blocks: [] },
        });
    });

    it.each([
        ['a number', 42],
        ['an object', { a: 1 }],
        ['null', null],
    ])('should read %s as a document without blocks when the host sends it instead of text', (_name, value) => {
        expect(readRichTextValue(value as unknown as string, EDITOR_PLUGINS, undefined)).toEqual({
            read: 'exact',
            document: { version: 1, blocks: [] },
        });
    });

    it.each([
        ['an alignment', ALIGNED_PARAGRAPH],
        ['a mark', MARKED_PARAGRAPH],
    ])('should read an exact value with %s as its converted document when no plugin covers it', (_name, value) => {
        const stored = readRichTextValue(value, TextStylePluginsWithoutImage, undefined);

        expect(stored).toEqual({ read: 'exact', document: readEditableDocument(value) });
    });

    it('should read a value that requires review as its converted document without a loss', () => {
        const value = stringify([
            {
                type: 'ul',
                children: [
                    { type: 'li', children: [{ type: 'lic', children: [{ text: 'L', textStyle: 'heading2' }] }] },
                ],
            },
        ]);

        const stored = readRichTextValue(value, EDITOR_PLUGINS, undefined);

        expect(stored).toEqual({
            read: 'exact',
            document: {
                version: 1,
                blocks: [
                    {
                        type: 'bulletList',
                        children: [
                            {
                                type: 'listItem',
                                children: [{ type: 'paragraph', children: [{ text: 'L', textStyle: 'heading2' }] }],
                            },
                        ],
                    },
                ],
            },
        });
    });

    it('should read a list the plugins do not cover as normalized paragraphs without a loss', () => {
        const stored = readRichTextValue(BULLET_LIST, [], undefined);

        expect(stored.document.blocks.map(({ type }) => type)).toEqual(['paragraph']);
        expect(stored.read).toBe('normalized');
    });

    it('should read HTML through the plugins', () => {
        const stored = readRichTextValue(HTML_VALUE, EDITOR_PLUGINS, undefined);

        expect(toPlainText(stored.document, { plugins: EDITOR_PLUGINS })).toContain('Title');
        expect(toPlainText(stored.document, { plugins: EDITOR_PLUGINS })).toContain('Body');
        expect(stored.read).toBe('exact');
    });

    it('should give an HTML link without a target the new tab target and leave a link with an explicit _self target without it', () => {
        const plugins = getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub());
        const value =
            '<p><a href="https://example.com">docs</a> <a href="https://example.org" target="_self">self</a></p>';
        const { document } = readRichTextValue(value, plugins, undefined);

        expect(writeRichTextValue(document, undefined, undefined)).toEqual({
            outcome: 'written',
            value: stringify([
                {
                    type: 'p',
                    children: [
                        { text: '' },
                        { type: 'a', url: 'https://example.com', target: '_blank', children: [{ text: 'docs' }] },
                        { text: ' ' },
                        { type: 'a', url: 'https://example.org', children: [{ text: 'self' }] },
                        { text: '' },
                    ],
                },
            ]),
        });
    });

    it('should read plain text as the document holding that text', () => {
        const stored = readRichTextValue('Lorem ipsum', EDITOR_PLUGINS, undefined);

        expect(toPlainText(stored.document, { plugins: EDITOR_PLUGINS })).toBe('Lorem ipsum');
    });

    it.each([
        [
            'a link with an extra key',
            { type: 'a', url: 'https://example.com', extra: 1, children: [{ text: 'linked' }] },
            'linked',
        ],
        [
            'a link around a mention',
            {
                type: 'a',
                url: 'https://example.com',
                children: [{ type: 'mention', category: 'user', id: '1', children: [{ text: '' }] }, { text: 'after' }],
            },
            'after',
        ],
        ['an unknown inline type', { type: 'sparkle', children: [{ text: 'shiny' }] }, 'shiny'],
    ])('should keep the text of %s when reading', (_name, inline, text) => {
        const plugins = getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub());
        const value = stringify([{ type: 'p', children: [{ text: '' }, inline, { text: '' }] }]);

        const stored = readRichTextValue(value, plugins, undefined);

        expect(toPlainText(stored.document, { plugins })).toContain(text);
    });

    it('should read deeply nested HTML without throwing', () => {
        const value = `${'<div>'.repeat(NESTED_HTML_DEPTH)}x`;

        expect(() => readRichTextValue(value, EDITOR_PLUGINS, undefined)).not.toThrow();
    });

    it.each([
        ['an unparsable string', '{not json'],
        ['a JSON object root', '{"a":1}'],
        ['a JSON number root', '42'],
        ['a JSON number root of three digits', '100'],
    ])('should read %s as one paragraph holding the raw text', (_name, value) => {
        const stored = readRichTextValue(value, EDITOR_PLUGINS, undefined);

        expect(stored.document).toEqual({
            version: 1,
            blocks: [{ type: 'paragraph', children: [{ text: value }] }],
        });
    });

    it('should read a text that is not a string as its coerced text with the normalized code', () => {
        const value = stringify([{ type: 'p', children: [{ text: 5 }] }]);

        expect(readRichTextValue(value, EDITOR_PLUGINS, undefined)).toEqual({
            read: 'normalized',
            document: { version: 1, blocks: [{ type: 'paragraph', children: [{ text: '5' }] }] },
            normalized: ['text-coerced'],
        });
    });

    it('should read a list with a number in it as a document without blocks and the normalized code', () => {
        expect(readRichTextValue('[1]', EDITOR_PLUGINS, undefined)).toEqual({
            read: 'normalized',
            document: { version: 1, blocks: [] },
            normalized: ['node-dropped'],
        });
    });

    it('should read a value with an unknown element as its document with the normalized codes', () => {
        const value = stringify([{ type: 'marquee', children: [{ text: 'Lorem' }] }]);

        const stored = readRichTextValue(value, EDITOR_PLUGINS, undefined);

        if (stored.read !== 'normalized') {
            throw new Error(`expected a normalized read, got ${stored.read}`);
        }

        expect(stored.normalized).toContain('unknown-element');
        expect(toPlainText(stored.document, { plugins: EDITOR_PLUGINS })).toContain('Lorem');
    });

    it('should read a value nested past the limit as its text with a limit-exceeded loss', () => {
        let node: Record<string, unknown> = { text: 'Deep text' };
        for (let depth = 0; depth < DEEP_NESTING; depth++) {
            node = { type: 'p', children: [node] };
        }
        const value = stringify([node]);

        expect(readRichTextValue(value, EDITOR_PLUGINS, undefined)).toEqual({
            read: 'lossy',
            document: { version: 1, blocks: [{ type: 'paragraph', children: [{ text: 'Deep text' }] }] },
            loss: { code: 'limit-exceeded' },
        });
    });

    it('should read a list nested past the legacy depth as one paragraph per item with its link text on the item line', () => {
        const value = stringify([deepBulletList(DEEP_LIST_LEVELS)]);

        expect(readRichTextValue(value, EDITOR_PLUGINS, undefined)).toEqual({
            read: 'lossy',
            document: {
                version: 1,
                blocks: deepListLines().map((line) => ({ type: 'paragraph', children: [{ text: line }] })),
            },
            loss: { code: 'limit-exceeded' },
        });
    });

    it('should read an HTML value over the size limit through the plugins instead of showing its markup', () => {
        const stored = readRichTextValue(HTML_OVER_THE_BYTE_LIMIT, EDITOR_PLUGINS, undefined);
        const text = toPlainText(stored.document, { plugins: EDITOR_PLUGINS });

        expect(text).toHaveLength(OVER_THE_BYTE_LIMIT_TEXT.length);
        expect(text.startsWith(OVER_THE_BYTE_LIMIT_START)).toBe(true);
        expect(text.endsWith(OVER_THE_BYTE_LIMIT_END)).toBe(true);
    });

    it.each([
        ['imageTitle', stringify([{ type: 'imageTitle', children: [{ text: 'Figure 1' }] }])],
        ['imageCaption', stringify([{ type: 'imageCaption', children: [{ text: 'Caption text' }] }])],
    ])('should read %s as a paragraph without a text style plugin and as a text style with one', (_name, value) => {
        const withoutPlugins = readRichTextValue(value, [], undefined);
        const withPlugins = readRichTextValue(value, AllTextStylePlugins, undefined);

        expect(withoutPlugins.read).toBe('normalized');
        expect(withoutPlugins.document.blocks.map(({ type }) => type)).toEqual(['paragraph']);
        expect(withPlugins.read).toBe('exact');
        expect(withPlugins.document.blocks.map(({ type }) => type)).toEqual(['textStyle']);
    });

    it('should read a text over the size limit as its text with a limit-exceeded loss', () => {
        const text = 'a'.repeat(OVER_THE_TEXT_LIMIT);
        const value = stringify([{ type: 'p', children: [{ text }] }]);

        expect(readRichTextValue(value, EDITOR_PLUGINS, undefined)).toEqual({
            read: 'lossy',
            document: { version: 1, blocks: [{ type: 'paragraph', children: [{ text }] }] },
            loss: { code: 'limit-exceeded' },
        });
    });
});

describe('readRichTextValue with a plugin set that has no lists', () => {
    const TITLE_PLUGINS = getTitlePlugins();
    const HEADING = stringify([{ type: 'heading1', children: [{ text: 'Title' }] }]);
    const BULLETED_LIST = stringify([
        {
            type: 'ul',
            children: [
                { type: 'li', children: [{ type: 'lic', children: [{ text: 'alpha' }] }] },
                { type: 'li', children: [{ type: 'lic', children: [{ text: 'beta' }] }] },
            ],
        },
    ]);

    const paragraph = (text: string) => ({ type: 'paragraph', children: [{ text }] });

    it('should read a bulleted list as one paragraph per item and normalize it', () => {
        expect(readRichTextValue(BULLETED_LIST, TITLE_PLUGINS, undefined)).toEqual({
            read: 'normalized',
            document: { version: 1, blocks: [paragraph('alpha'), paragraph('beta')] },
            normalized: [UNCOVERED_BLOCK_CODE],
        });
    });

    it('should read a to-do item as one paragraph with its text and marks', () => {
        const value = stringify([{ type: 'checkbox-item', checked: true, children: [{ text: 'done', bold: true }] }]);

        expect(readRichTextValue(value, TITLE_PLUGINS, undefined)).toEqual({
            read: 'normalized',
            document: { version: 1, blocks: [{ type: 'paragraph', children: [{ text: 'done', bold: true }] }] },
            normalized: [UNCOVERED_BLOCK_CODE],
        });
    });

    it('should keep a heading before a numbered list and read each item as its own paragraph', () => {
        const value = stringify([
            { type: 'heading1', children: [{ text: 'Title' }] },
            {
                type: 'ol',
                children: [
                    { type: 'li', children: [{ type: 'lic', children: [{ text: 'one' }] }] },
                    { type: 'li', children: [{ type: 'lic', children: [{ text: 'two' }] }] },
                ],
            },
        ]);
        const stored = readRichTextValue(value, TITLE_PLUGINS, undefined);

        expect(stored.document.blocks).toEqual([
            readRichTextValue(HEADING, TITLE_PLUGINS, undefined).document.blocks[0],
            paragraph('one'),
            paragraph('two'),
        ]);
    });

    it('should read every item of a nested list as its own paragraph in document order', () => {
        const value = stringify([
            {
                type: 'ul',
                children: [
                    {
                        type: 'li',
                        children: [
                            { type: 'lic', children: [{ text: 'alpha' }] },
                            {
                                type: 'ol',
                                children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'nested' }] }] }],
                            },
                        ],
                    },
                    { type: 'li', children: [{ type: 'lic', children: [{ text: 'beta' }] }] },
                ],
            },
        ]);

        expect(readRichTextValue(value, TITLE_PLUGINS, undefined)).toEqual({
            read: 'normalized',
            document: { version: 1, blocks: [paragraph('alpha'), paragraph('nested'), paragraph('beta')] },
            normalized: [UNCOVERED_BLOCK_CODE],
        });
    });

    it('should read a bulleted list nested in a numbered item as paragraphs inside that item, keeping the numbered list', () => {
        const value = stringify([
            {
                type: 'ol',
                children: [
                    {
                        type: 'li',
                        children: [
                            { type: 'lic', children: [{ text: 'outer' }] },
                            {
                                type: 'ul',
                                children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'inner' }] }] }],
                            },
                            { type: 'li', children: [{ type: 'lic', children: [{ text: 'after' }] }] },
                        ],
                    },
                ],
            },
        ]);

        expect(readRichTextValue(value, [...TITLE_PLUGINS, numberedListPlugin()], undefined)).toEqual({
            read: 'normalized',
            document: {
                version: 1,
                blocks: [
                    {
                        type: 'numberedList',
                        children: [
                            {
                                type: 'listItem',
                                children: [paragraph('outer'), paragraph('inner'), paragraph('after')],
                            },
                        ],
                    },
                ],
            },
            normalized: ['unknown-element', UNCOVERED_BLOCK_CODE],
        });
    });

    it('should write a normalized list as legacy paragraphs with all text and marks', () => {
        const value = stringify([
            {
                type: 'ul',
                children: [
                    { type: 'li', children: [{ type: 'lic', children: [{ text: 'alpha', bold: true }] }] },
                    { type: 'li', children: [{ type: 'lic', children: [{ text: 'beta' }] }] },
                ],
            },
        ]);
        const { document } = readRichTextValue(value, TITLE_PLUGINS, undefined);

        expect(writeRichTextValue(document, undefined, undefined)).toEqual({
            outcome: 'written',
            value: stringify([
                { type: 'p', children: [{ text: 'alpha', bold: true }] },
                { type: 'p', children: [{ text: 'beta' }] },
            ]),
        });
    });

    it('should write a list item with a leftover text style as a legacy paragraph without the style', () => {
        const value = stringify([
            {
                type: 'ul',
                children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'alpha' }], textStyle: 'p' }] }],
            },
        ]);
        const { document } = readRichTextValue(value, TITLE_PLUGINS, undefined);

        expect(writeRichTextValue(document, undefined, undefined)).toEqual({
            outcome: 'written',
            value: stringify([{ type: 'p', children: [{ text: 'alpha' }] }]),
        });
    });

    it('should keep the alignment of a centred list item when a save writes it as a legacy paragraph', () => {
        const value = stringify([
            {
                type: 'ul',
                children: [
                    { type: 'li', children: [{ type: 'lic', align: 'center', children: [{ text: 'alpha' }] }] },
                    { type: 'li', children: [{ type: 'lic', children: [{ text: 'beta' }] }] },
                ],
            },
        ]);
        const { document } = readRichTextValue(value, TITLE_PLUGINS, undefined);

        expect(writeRichTextValue(document, undefined, undefined)).toEqual({
            outcome: 'written',
            value: '[{"type":"p","align":"center","children":[{"text":"alpha"}]},{"type":"p","children":[{"text":"beta"}]}]',
        });
    });

    it('should read a bulleted list exactly with a plugin set that has lists', () => {
        const plugins = getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub());

        expect(readRichTextValue(BULLETED_LIST, plugins, undefined).read).toBe('exact');
    });
});

describe('writeRichTextValue', () => {
    it('should write a document as legacy JSON', () => {
        const written = writeRichTextValue(readEditableDocument(PARAGRAPH), COLUMNS, undefined);

        expect(written).toEqual({ outcome: 'written', value: PARAGRAPH });
    });

    it('should write a deeply nested list read back as plain paragraphs without JSON inside', () => {
        const stored = readRichTextValue(stringify([deepBulletList(DEEP_LIST_LEVELS)]), EDITOR_PLUGINS, undefined);

        const written = writeRichTextValue(stored.document, COLUMNS, undefined);

        expect(written).toEqual({
            outcome: 'written',
            value: stringify(deepListLines().map((line) => ({ type: 'p', children: [{ text: line }] }))),
        });
    });

    it('should write a list item content text style back', () => {
        const written = writeRichTextValue(readEditableDocument(STYLED_LIST_ITEM_CONTENT), undefined, undefined);
        if (written.outcome !== 'written') {
            throw new Error(`Expected a written value, got ${written.outcome}`);
        }

        const saved: unknown = JSON.parse(written.value);

        expect(saved).toMatchObject([
            { type: 'heading2' },
            { type: 'ul', children: [{ type: 'li', children: [{ type: 'lic', textStyle: 'p' }] }, { type: 'li' }] },
        ]);
    });

    it('should write a heading text style on its text back', () => {
        const written = writeRichTextValue(readEditableDocument(STYLED_LIST_ITEM_CONTENT), undefined, undefined);
        if (written.outcome !== 'written') {
            throw new Error(`Expected a written value, got ${written.outcome}`);
        }

        const saved: unknown = JSON.parse(written.value);

        expect(saved).toMatchObject([
            { type: 'heading2', children: [{ text: 'Brand voice', textStyle: 'heading2' }] },
            {},
        ]);
    });

    it('should report a document that writes the value it was read from as unchanged', () => {
        const written = writeRichTextValue(readEditableDocument(PARAGRAPH), COLUMNS, PARAGRAPH);

        expect(written).toEqual({ outcome: 'unchanged' });
    });

    it('should write a document that differs from the previous value', () => {
        const written = writeRichTextValue(readEditableDocument(PARAGRAPH), COLUMNS, MARKED_PARAGRAPH);

        expect(written).toEqual({ outcome: 'written', value: PARAGRAPH });
    });

    it('should refuse an in-progress to-do item', () => {
        const written = writeRichTextValue(IN_PROGRESS_CHECK_LIST, COLUMNS, undefined);

        expect(written).toEqual({
            outcome: 'not-reversible',
            diagnostics: [{ code: 'lost-property', path: [0, 0] }],
        });
    });

    it('should refuse a bulleted list nested in a to-do item', () => {
        const written = writeRichTextValue(BULLET_LIST_IN_CHECK_ITEM, COLUMNS, undefined);

        expect(written).toEqual({
            outcome: 'not-reversible',
            diagnostics: [{ code: 'lost-block', path: [0, 0] }],
        });
    });

    it('should write a column break beyond the column count as inactive', () => {
        const written = writeRichTextValue(COLUMN_BREAK_DOCUMENT, 1, undefined);

        expect(written).toEqual({
            outcome: 'written',
            value: stringify([
                { type: 'p', breakAfterColumn: 'inactive', children: [{ text: 'First' }] },
                { type: 'p', children: [{ text: 'Second' }] },
            ]),
        });
    });

    it('should write a nested to-do list with its indent', () => {
        const nestedCheckList: RteDocument = {
            version: 1,
            blocks: [
                {
                    type: 'checkList',
                    children: [
                        {
                            type: 'checkItem',
                            children: [
                                { type: 'paragraph', children: [{ text: 'A' }] },
                                {
                                    type: 'checkList',
                                    children: [
                                        {
                                            type: 'checkItem',
                                            children: [{ type: 'paragraph', children: [{ text: 'B' }] }],
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            ],
        };

        const written = writeRichTextValue(nestedCheckList, COLUMNS, undefined);

        expect(written).toEqual({
            outcome: 'written',
            value: stringify([
                { type: 'checkbox-item', children: [{ text: 'A' }] },
                { type: 'checkbox-item', indent: 1, children: [{ text: 'B' }] },
            ]),
        });
    });

    it('should write a heading3 as a top-level legacy array with readable first child text', () => {
        const heading: RteDocument = {
            version: 1,
            blocks: [{ type: 'textStyle', style: 'heading3', children: [{ text: 'Ease In Out' }] }],
        };

        const converted = toLegacyRichText(heading);
        const written = writeRichTextValue(heading, undefined, undefined);

        expect(converted.outcome).toBe('exact');
        if (converted.outcome === 'exact') {
            expect(converted.value).toEqual([{ type: 'heading3', children: [{ text: 'Ease In Out' }] }]);
            const serialized = JSON.stringify(converted.value);
            const parsed = JSON.parse(serialized) as Array<{ children: Array<{ text: string }> }>;
            expect(parsed[0]?.children[0]?.text).toBe('Ease In Out');
        }

        expect(written.outcome).toBe('written');
        if (written.outcome === 'written') {
            const parsed = JSON.parse(written.value) as Array<{ children: Array<{ text: string }> }>;
            expect(parsed[0]?.children[0]?.text).toBe('Ease In Out');
        }
    });

    it('should report limit-exceeded and not write when the document exceeds legacy limits', () => {
        const oversized: RteDocument = {
            version: 1,
            blocks: [{ type: 'paragraph', children: [{ text: 'a'.repeat(OVER_THE_TEXT_LIMIT) }] }],
        };

        const written = writeRichTextValue(oversized, COLUMNS, undefined);

        expect(written).toEqual({
            outcome: 'not-reversible',
            diagnostics: [{ code: 'limit-exceeded', path: [] }],
        });
    });

    it('should report lost-document and not write when the value is not a version 1 document', () => {
        const invalidDocument = { version: 2, blocks: [] } as unknown as RteDocument;

        const written = writeRichTextValue(invalidDocument, COLUMNS, undefined);

        expect(written).toEqual({
            outcome: 'not-reversible',
            diagnostics: [{ code: 'lost-document', path: [] }],
        });
    });

    it.each(Object.entries(ROUND_TRIP_VALUES))('should read back what it wrote for %s', (_name, value) => {
        const document = readEditableDocument(value);

        const written = writeRichTextValue(document, COLUMNS, undefined);

        expect(written.outcome).toBe('written');
        if (written.outcome === 'written') {
            expect(readEditableDocument(written.value)).toEqual(document);
        }
    });
});
