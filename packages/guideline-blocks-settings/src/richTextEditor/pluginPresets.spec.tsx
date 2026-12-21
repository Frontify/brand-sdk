/* (c) Copyright Frontify Ltd., all rights reserved. */

import { getAppBridgeBlockStub } from '@frontify/app-bridge/testing';
import { type RtePlugin, findUncoveredContent } from '@frontify/fondue/rich-text-editor';
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getDefaultPluginsWithLinkChooser, getTitlePlugins } from './pluginPresets';
import { RichTextEditor } from './RichTextEditor';
import { type EditableDocument, readRichTextValue, writeRichTextValue } from './richTextValue';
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

// The legacy editor's autoformat table, written out independently of the preset to prove parity.
const LEGACY_AUTOFORMAT_REPLACEMENTS: readonly [string, string][] = [
    ['--', '—'],
    ['...', '…'],
    ['>>', '»'],
    ['<<', '«'],
    ['->', '→'],
    ['<-', '←'],
    ['=>', '⇒'],
    ['<=', '⇐'],
    ['(tm)', '™'],
    ['(TM)', '™'],
    ['(r)', '®'],
    ['(R)', '®'],
    ['(c)', '©'],
    ['(C)', '©'],
    ['~0', '₀'],
    ['~1', '₁'],
    ['~2', '₂'],
    ['~3', '₃'],
    ['~4', '₄'],
    ['~5', '₅'],
    ['~6', '₆'],
    ['~7', '₇'],
    ['~8', '₈'],
    ['~9', '₉'],
    ['~+', '₊'],
    ['~-', '₋'],
    ['^0', '⁰'],
    ['^1', '¹'],
    ['^2', '²'],
    ['^3', '³'],
    ['^4', '⁴'],
    ['^5', '⁵'],
    ['^6', '⁶'],
    ['^7', '⁷'],
    ['^8', '⁸'],
    ['^9', '⁹'],
    ['^o', '°'],
    ['^+', '⁺'],
    ['^-', '⁻'],
    ['1/2', '½'],
    ['1/3', '⅓'],
    ['1/4', '¼'],
    ['1/5', '⅕'],
    ['1/6', '⅙'],
    ['1/7', '⅐'],
    ['1/8', '⅛'],
    ['1/9', '⅑'],
    ['1/10', '⅒'],
    ['2/3', '⅔'],
    ['2/5', '⅖'],
    ['3/4', '¾'],
    ['3/5', '⅗'],
    ['3/8', '⅜'],
    ['4/5', '⅘'],
    ['5/6', '⅚'],
    ['5/8', '⅝'],
    ['7/8', '⅞'],
];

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

    it('should leave the list of a value uncovered with getTitlePlugins', () => {
        const plugins = getTitlePlugins();
        const stored = readRichTextValue(FULL_VALUE, plugins, undefined);

        expect(findUncoveredContent(stored.document, { plugins })).toContainEqual(
            expect.objectContaining({ kind: 'block', name: 'bulletList' }),
        );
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

    it('should not offer a typing rule for an in-progress to-do item with getDefaultPluginsWithLinkChooser', () => {
        const checkList = getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub()).find(
            ({ id }) => id === 'check-list',
        );

        const matches = checkList?.inputRules?.map((rule) => ('match' in rule ? rule.match : '')) ?? [];

        expect(matches).toContain('[x] ');
        expect(matches).not.toContain('[~] ');
    });

    it.each(LEGACY_AUTOFORMAT_REPLACEMENTS)(
        'should register the typed-text rule %s to %s with getDefaultPluginsWithLinkChooser',
        (match, replace) => {
            const autoformat = getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub()).find(
                ({ id }) => id === 'legacy-autoformat',
            );

            expect(autoformat?.inputRules).toContainEqual({ kind: 'text', match, replace });
        },
    );

    it('should register exactly the legacy autoformat typed-text rules with getDefaultPluginsWithLinkChooser', () => {
        const textRules = getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub())
            .flatMap((plugin) => plugin.inputRules ?? [])
            .filter((rule) => 'kind' in rule && rule.kind === 'text');

        expect(textRules).toEqual(
            LEGACY_AUTOFORMAT_REPLACEMENTS.map(([match, replace]) => ({ kind: 'text', match, replace })),
        );
    });

    it('should not add the typography plugin with getDefaultPluginsWithLinkChooser', () => {
        const ids = getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub()).map(({ id }) => id);

        expect(ids).not.toContain('typography');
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
