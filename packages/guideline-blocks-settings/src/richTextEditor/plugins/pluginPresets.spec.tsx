/* (c) Copyright Frontify Ltd., all rights reserved. */

import { getAppBridgeBlockStub } from '@frontify/app-bridge/testing';
import { type RtePlugin, findUncoveredContent } from '@frontify/fondue/rich-text-editor';
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type EditableDocument, readRichTextValue, writeRichTextValue } from '../helpers/richTextValue';
import { RichTextEditor } from '../RichTextEditor';

import { getDefaultPluginsWithLinkChooser, getTitlePlugins } from './pluginPresets';
import { AllTextStylePlugins, TextStylePluginsWithoutImage } from './textStylePlugins';

const RICH_TEXT_EDITOR_TEST_ID = 'rich-text-editor';
const EDITABLE_SELECTOR = '[contenteditable="true"]';

const stringify = (tree: unknown[]): string => JSON.stringify(tree);

const MARKED_HEADING = stringify([
    {
        type: 'heading1',
        align: 'center',
        children: [
            { text: 'Bold', bold: true },
            { text: 'Italic', italic: true },
            { text: 'Underline', underline: true },
            { text: 'Strikethrough', strikethrough: true },
        ],
    },
]);
const LINKED_PARAGRAPH = stringify([
    {
        type: 'p',
        children: [
            { text: 'Read ' },
            { type: 'a', url: 'https://example.com/docs', target: '_blank', children: [{ text: 'docs' }] },
            { text: '' },
        ],
    },
]);
const FULL_VALUE = stringify([
    { type: 'heading1', align: 'center', children: [{ text: 'Title', bold: true }] },
    {
        type: 'p',
        children: [
            { text: 'Italic', italic: true },
            { text: 'Underline', underline: true },
            { text: 'Strikethrough', strikethrough: true },
            { text: 'Code', code: true },
            { type: 'a', url: 'https://example.com/docs', target: '_blank', children: [{ text: 'docs' }] },
            {
                type: 'button',
                url: 'https://example.com/start',
                target: '_self',
                buttonStyle: 'primary',
                children: [{ text: 'start' }],
            },
            { text: '' },
        ],
    },
    {
        type: 'ul',
        children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'Bullet' }] }] }],
    },
    {
        type: 'ol',
        children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'Numbered' }] }] }],
    },
    { type: 'checkbox-item', checked: true, children: [{ text: 'Checked' }] },
]);

const PRESETS: [string, () => readonly RtePlugin[]][] = [
    ['getDefaultPluginsWithLinkChooser', () => getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub())],
    [
        'getDefaultPluginsWithLinkChooser with image styles',
        () => getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub(), AllTextStylePlugins),
    ],
    ['getTitlePlugins', () => getTitlePlugins()],
    ['getTitlePlugins without the image styles', () => getTitlePlugins(TextStylePluginsWithoutImage)],
];

const ALIGNMENTS = ['left', 'right'];

const readEditableDocument = (value: string, plugins: readonly RtePlugin[]): EditableDocument => {
    return readRichTextValue(value, plugins, undefined).document;
};

const writeLegacyValue = (document: EditableDocument): string => {
    const written = writeRichTextValue(document, undefined, undefined);
    if (written.outcome !== 'written') {
        throw new Error(`Expected a written value, got ${written.outcome}`);
    }

    return written.value;
};

class IntersectionObserverStub {
    static instances: IntersectionObserverStub[] = [];

    constructor(private readonly callback: IntersectionObserverCallback) {
        IntersectionObserverStub.instances.push(this);
    }

    observe() {}
    unobserve() {}
    disconnect() {}

    enterViewport() {
        this.callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    }
}

const enterViewport = async () => {
    await act(async () => {
        for (const instance of IntersectionObserverStub.instances) {
            instance.enterViewport();
        }
        await Promise.resolve();
    });
};

describe('plugin presets', () => {
    beforeEach(() => {
        IntersectionObserverStub.instances = [];
        vi.stubGlobal('IntersectionObserver', IntersectionObserverStub);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it.each(PRESETS)('should give %s plugins with unique ids', (_name, createPlugins) => {
        const ids = createPlugins().map(({ id }) => id);

        expect(new Set(ids).size).toBe(ids.length);
    });

    it.each(PRESETS)('should mount the editor with %s', async (_name, createPlugins) => {
        render(<RichTextEditor isEditing plugins={createPlugins()} />);

        await enterViewport();

        const editor = await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID);
        await waitFor(() => {
            expect(editor.querySelector(EDITABLE_SELECTOR)).toBeInTheDocument();
        });
    });

    it('should cover a value with every default style with getDefaultPluginsWithLinkChooser', () => {
        const plugins = getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub());
        const stored = readRichTextValue(FULL_VALUE, plugins, undefined);

        expect(findUncoveredContent(stored.document, { plugins })).toEqual([]);
    });

    it('should cover a heading with marks and alignment with getTitlePlugins', () => {
        const plugins = getTitlePlugins();
        const stored = readRichTextValue(MARKED_HEADING, plugins, undefined);

        expect(findUncoveredContent(stored.document, { plugins })).toEqual([]);
    });

    it('should not report the link of a value as uncovered with getTitlePlugins', () => {
        const plugins = getTitlePlugins();
        const stored = readRichTextValue(LINKED_PARAGRAPH, plugins, undefined);

        expect(findUncoveredContent(stored.document, { plugins })).toEqual([]);
    });

    it('should open the list of a value with getTitlePlugins as normalized paragraphs', () => {
        const plugins = getTitlePlugins();
        const stored = readRichTextValue(FULL_VALUE, plugins, undefined);

        expect(stored.read).toBe('normalized');
        expect(findUncoveredContent(stored.document, { plugins })).toEqual([]);
    });

    it('should include image style commands only when AllTextStylePlugins is passed to getDefaultPluginsWithLinkChooser', () => {
        const appBridge = getAppBridgeBlockStub();
        const withoutImage = getDefaultPluginsWithLinkChooser(appBridge).find(({ id }) => id === 'text-style');
        const withImage = getDefaultPluginsWithLinkChooser(appBridge, AllTextStylePlugins).find(
            ({ id }) => id === 'text-style',
        );

        const defaultCommandIds = withoutImage?.commands?.map(({ id }) => id) ?? [];
        const allCommandIds = withImage?.commands?.map(({ id }) => id) ?? [];

        expect(defaultCommandIds).not.toContain('imageTitle');
        expect(defaultCommandIds).not.toContain('imageCaption');
        expect(allCommandIds).toContain('imageTitle');
        expect(allCommandIds).toContain('imageCaption');
    });

    it('should contain the typography plugin with getDefaultPluginsWithLinkChooser', () => {
        const ids = getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub()).map(({ id }) => id);

        expect(ids).toContain('typography');
    });

    it('should register no typed-text rules with getTitlePlugins', () => {
        const textRules = getTitlePlugins()
            .flatMap((plugin) => plugin.inputRules ?? [])
            .filter((rule) => 'kind' in rule && rule.kind === 'text');

        expect(textRules).toEqual([]);
    });

    it.each(ALIGNMENTS)("should keep the legacy alignment value %s through the preset's align plugin", (align) => {
        const legacyParagraph = stringify([{ type: 'p', align, children: [{ text: 'a' }] }]);

        for (const plugins of [getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub()), getTitlePlugins()]) {
            const document = readEditableDocument(legacyParagraph, plugins);

            expect(document.blocks[0]).toMatchObject({ align });
            expect(JSON.parse(writeLegacyValue(document))).toMatchObject([{ align }]);
        }
    });
});
