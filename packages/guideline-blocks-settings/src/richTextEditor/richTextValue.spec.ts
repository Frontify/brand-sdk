/* (c) Copyright Frontify Ltd., all rights reserved. */

import { getAppBridgeBlockStub } from '@frontify/app-bridge/testing';
import { type RteDocument, toLegacyRichText, toPlainText } from '@frontify/fondue/rich-text-editor';
import { columnBreakPlugin, defaultPlugins } from '@frontify/fondue/rich-text-editor/plugins';
import { describe, expect, it } from 'vitest';

import { getDefaultPluginsWithLinkChooser } from './pluginPresets';
import { type EditableDocument, readRichTextValue, writeRichTextValue } from './richTextValue';
import { AllTextStylePlugins, TextStylePluginsWithoutImage } from './textStylePlugins';

const COLUMNS = 2;
const EDITOR_PLUGINS = [...defaultPlugins, columnBreakPlugin({ columns: COLUMNS })];
const HTML_VALUE = '<h3><strong>Title</strong></h3><p><em>Body</em></p><ul><li>One</li></ul>';
const NESTED_HTML_DEPTH = 5000;
const OVER_THE_TEXT_LIMIT = 1_000_001;
const DEEP_NESTING = 66;

const stringify = (tree: unknown[]): string => JSON.stringify(tree);

const readEditableDocument = (value: string): EditableDocument => {
    return readRichTextValue(value, EDITOR_PLUGINS).document;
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
        );

        expect(stored.document.blocks.map(({ type }) => type)).toContain('bulletList');
        expect(stored.loss).toBeUndefined();
    });

    it('should keep the text of a top-level text run and of an unknown block when reading', () => {
        const stored = readRichTextValue(
            stringify([{ text: 'loose' }, { type: 'unknown', children: [{ text: 'kept' }] }]),
            EDITOR_PLUGINS,
        );

        expect(toPlainText(stored.document, { plugins: EDITOR_PLUGINS })).toContain('loose');
        expect(toPlainText(stored.document, { plugins: EDITOR_PLUGINS })).toContain('kept');
    });

    it('should read an exact value as its converted document', () => {
        const stored = readRichTextValue(PARAGRAPH, EDITOR_PLUGINS);

        expect(stored).toEqual({
            document: { version: 1, blocks: [{ type: 'paragraph', children: [{ text: 'Lorem ipsum' }] }] },
        });
    });

    it('should read an empty value as a document without blocks', () => {
        expect(readRichTextValue(undefined, EDITOR_PLUGINS)).toEqual({ document: { version: 1, blocks: [] } });
    });

    it.each([
        ['a list', BULLET_LIST],
        ['an alignment', ALIGNED_PARAGRAPH],
        ['a mark', MARKED_PARAGRAPH],
    ])('should read an exact value with %s as its converted document when no plugin covers it', (_name, value) => {
        const stored = readRichTextValue(value, TextStylePluginsWithoutImage);

        expect(stored).toEqual({ document: readEditableDocument(value) });
    });

    it('should read a value that requires review as its converted document without a loss', () => {
        const value = stringify([{ type: 'emoji', name: 'smile', children: [{ text: '' }] }]);

        const stored = readRichTextValue(value, EDITOR_PLUGINS);

        expect(stored).toEqual({
            document: { version: 1, blocks: [{ type: 'emoji', name: 'smile', children: [{ text: '' }] }] },
        });
    });

    it('should read a value with content the plugins do not cover as its converted document without a loss', () => {
        const stored = readRichTextValue(BULLET_LIST, []);

        expect(stored.document.blocks.map(({ type }) => type)).toEqual(['bulletList']);
        expect(stored.loss).toBeUndefined();
    });

    it('should read HTML through the plugins', () => {
        const stored = readRichTextValue(HTML_VALUE, EDITOR_PLUGINS);

        expect(toPlainText(stored.document, { plugins: EDITOR_PLUGINS })).toContain('Title');
        expect(toPlainText(stored.document, { plugins: EDITOR_PLUGINS })).toContain('Body');
        expect(stored.loss).toBeUndefined();
    });

    it('should read plain text as the document holding that text', () => {
        const stored = readRichTextValue('Lorem ipsum', EDITOR_PLUGINS);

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

        const stored = readRichTextValue(value, plugins);

        expect(toPlainText(stored.document, { plugins })).toContain(text);
    });

    it('should read deeply nested HTML without throwing', () => {
        const value = `${'<div>'.repeat(NESTED_HTML_DEPTH)}x`;

        expect(() => readRichTextValue(value, EDITOR_PLUGINS)).not.toThrow();
    });

    it.each([
        ['an unparsable string', '{not json'],
        ['a JSON object root', '{"a":1}'],
        ['a JSON number root', '42'],
        ['a JSON number root of three digits', '100'],
    ])('should read %s as one paragraph holding the raw text', (_name, value) => {
        const stored = readRichTextValue(value, EDITOR_PLUGINS);

        expect(stored.document).toEqual({
            version: 1,
            blocks: [{ type: 'paragraph', children: [{ text: value }] }],
        });
    });

    it.each([
        ['a node that is not a text or an element', stringify([{ type: 'p', children: [{ text: 5 }] }])],
        ['a list with a number in it', '[1]'],
    ])('should read %s as a paragraph without the nodes it cannot read', (_name, value) => {
        expect(readRichTextValue(value, EDITOR_PLUGINS)).toEqual({
            document: { version: 1, blocks: [{ type: 'paragraph', children: [{ text: '' }] }] },
        });
    });

    it('should read an element named like a new format block as its text with a reserved-type loss', () => {
        const value = stringify([{ type: 'textStyle', children: [{ text: 'Lorem' }] }]);

        expect(readRichTextValue(value, EDITOR_PLUGINS)).toEqual({
            document: { version: 1, blocks: [{ type: 'paragraph', children: [{ text: 'Lorem' }] }] },
            loss: { code: 'reserved-type' },
        });
    });

    it('should read the text around a reserved element with a reserved-type loss', () => {
        const value = stringify([
            {
                type: 'p',
                children: [
                    { text: 'before ' },
                    { type: 'mention', id: { value: 1 }, category: 'user', children: [{ text: '' }] },
                    { text: ' after' },
                ],
            },
        ]);

        expect(readRichTextValue(value, EDITOR_PLUGINS)).toEqual({
            document: { version: 1, blocks: [{ type: 'paragraph', children: [{ text: 'before  after' }] }] },
            loss: { code: 'reserved-type' },
        });
    });

    it('should read one paragraph per item of a list with a nested list item and a reserved-type loss', () => {
        const value = stringify([
            {
                type: 'ul',
                children: [
                    {
                        type: 'li',
                        children: [
                            { type: 'lic', children: [{ text: 'First' }] },
                            {
                                type: 'ul',
                                children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'Nested' }] }] }],
                            },
                        ],
                    },
                    { type: 'li', children: [{ type: 'lic', children: [{ text: 'Second' }] }] },
                    { type: 'textStyle', children: [{ text: '' }] },
                ],
            },
        ]);

        expect(readRichTextValue(value, EDITOR_PLUGINS)).toEqual({
            document: {
                version: 1,
                blocks: [
                    { type: 'paragraph', children: [{ text: 'First' }] },
                    { type: 'paragraph', children: [{ text: 'Nested' }] },
                    { type: 'paragraph', children: [{ text: 'Second' }] },
                    { type: 'paragraph', children: [{ text: '' }] },
                ],
            },
            loss: { code: 'reserved-type' },
        });
    });

    it('should read a value nested past the limit as its raw text with a limit-exceeded loss', () => {
        let node: Record<string, unknown> = { text: 'Deep text' };
        for (let depth = 0; depth < DEEP_NESTING; depth++) {
            node = { type: 'p', children: [node] };
        }
        const value = stringify([node]);

        expect(readRichTextValue(value, EDITOR_PLUGINS)).toEqual({
            document: { version: 1, blocks: [{ type: 'paragraph', children: [{ text: value }] }] },
            loss: { code: 'limit-exceeded' },
        });
    });

    it.each([
        ['imageTitle', stringify([{ type: 'imageTitle', children: [{ text: 'Figure 1' }] }])],
        ['imageCaption', stringify([{ type: 'imageCaption', children: [{ text: 'Caption text' }] }])],
    ])('should read %s as the same document with and without a text style plugin mounted', (_name, value) => {
        const withoutPlugins = readRichTextValue(value, []);
        const withPlugins = readRichTextValue(value, AllTextStylePlugins);

        expect(withoutPlugins).toEqual(withPlugins);
        expect(withPlugins.loss).toBeUndefined();
    });

    it('should read a text over the size limit as its text with a limit-exceeded loss', () => {
        const text = 'a'.repeat(OVER_THE_TEXT_LIMIT);
        const value = stringify([{ type: 'p', children: [{ text }] }]);

        expect(readRichTextValue(value, EDITOR_PLUGINS)).toEqual({
            document: { version: 1, blocks: [{ type: 'paragraph', children: [{ text }] }] },
            loss: { code: 'limit-exceeded' },
        });
    });
});

describe('writeRichTextValue', () => {
    it('should write a document as legacy JSON', () => {
        const written = writeRichTextValue(readEditableDocument(PARAGRAPH), COLUMNS, undefined);

        expect(written).toEqual({ outcome: 'written', value: PARAGRAPH });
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

    // Fails until Fondue's legacy writer keeps a text leaf's textStyle that repeats its block's style.
    it.fails('should write a heading text style on its text back', () => {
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
