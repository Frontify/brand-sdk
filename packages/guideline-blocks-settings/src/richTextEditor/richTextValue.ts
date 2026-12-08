/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type RteDocument, type RtePlugin, parseHtml } from '@frontify/fondue/rich-text-editor';

import {
    type DeclaredRichTextBlock,
    type DeclaredRichTextContent,
    type LegacyRichTextDiagnostic,
    type LegacyRichTextUnsupportedCode,
    type MentionText,
    type OpenRichTextDocument,
    type RichTextDocumentPath,
    type ToLegacyRichTextResult,
    type UncoveredContent,
    convertLegacyRichText,
    findUncoveredContent,
    toLegacyPlainText,
    toLegacyRichText,
} from '../helpers/legacyRichText';

type OpenBlock = OpenRichTextDocument['blocks'][number];
type OpenNode = OpenBlock | NonNullable<OpenBlock['children']>[number];
type NotReversibleResult = Extract<ToLegacyRichTextResult, { outcome: 'not-reversible' }>;

export type StoredRichText =
    | { access: 'editable'; document: RteDocument }
    | { access: 'readonly'; document: OpenRichTextDocument }
    | { access: 'unreadable' };

export type WrittenRichText =
    | { outcome: 'written'; value: string }
    | { outcome: 'unchanged' }
    | { outcome: 'not-reversible'; diagnostics: NotReversibleResult['diagnostics'] };

const PLAIN_TEXT_LINE_BREAK = '\n';
const PARAGRAPH_TYPE = 'paragraph';

// Block presets never offered mentions, and the legacy display showed no text for them.
const NO_MENTION_TEXT: MentionText = () => '';

const collectDeclaredContent = (plugins: readonly RtePlugin[]): DeclaredRichTextContent => {
    const blocks: Record<string, DeclaredRichTextBlock> = {};
    const marks = new Set<string>();
    const inlines = new Set<string>();
    const blockAttributes = new Set<string>();

    for (const plugin of plugins) {
        const { content } = plugin;
        if (content === undefined) {
            continue;
        }

        for (const [type, definition] of Object.entries(content.blocks ?? {})) {
            let holds: DeclaredRichTextBlock['holds'] = 'blocks';
            if (definition.content === 'text' || definition.content === 'code') {
                holds = 'text';
            }

            blocks[type] = {
                holds,
                attributes: Object.keys(definition.defaults ?? {}),
            };
        }

        for (const mark of Object.keys(content.marks ?? {})) {
            marks.add(mark);
        }

        for (const inline of Object.keys(content.inlines ?? {})) {
            inlines.add(inline);
        }

        for (const attribute of Object.keys(content.blockAttributes ?? {})) {
            blockAttributes.add(attribute);
        }
    }

    return {
        blocks,
        marks: [...marks],
        inlines: [...inlines],
        blockAttributes: [...blockAttributes],
    };
};

const isOpenBlock = (node: OpenNode): node is OpenBlock => 'type' in node && typeof node.type === 'string';

const hasChildrenAt = (document: OpenRichTextDocument, path: RichTextDocumentPath): boolean => {
    const [rootIndex, ...childIndexes] = path;
    if (rootIndex === undefined) {
        return false;
    }

    let current: OpenNode | undefined = document.blocks[rootIndex];
    for (const index of childIndexes) {
        if (current === undefined || !isOpenBlock(current) || current.children === undefined) {
            return false;
        }

        current = current.children[index];
    }

    return current !== undefined && isOpenBlock(current) && (current.children?.length ?? 0) > 0;
};

const hidesContent = (document: OpenRichTextDocument, item: UncoveredContent): boolean => {
    switch (item.kind) {
        case 'mark':
        case 'attribute':
            return false;
        case 'inline':
        case 'text':
            return true;
        case 'block':
            // The renderer skips an unregistered block; one without content (a column break) loses no text.
            return hasChildrenAt(document, item.path);
    }
};

// The renderer draws a node no plugin declares as nothing, so its text would vanish from the view.
const hasHiddenNode = (document: OpenRichTextDocument, uncovered: readonly UncoveredContent[]): boolean => {
    return uncovered.some((item) => hidesContent(document, item));
};

const readHtmlValue = (value: string, plugins: readonly RtePlugin[]): StoredRichText => {
    return { access: 'readonly', document: parseHtml(value, { plugins }) };
};

const readLegacyPlainText = (value: string): StoredRichText => {
    const plain = toLegacyPlainText(value, { mentionText: NO_MENTION_TEXT });
    if (plain.status === 'no-legacy-tree') {
        return { access: 'unreadable' };
    }

    const blocks: OpenRichTextDocument['blocks'] = [];
    for (const line of plain.text.split(PLAIN_TEXT_LINE_BREAK)) {
        blocks.push({ type: PARAGRAPH_TYPE, children: [{ text: line }] });
    }

    return { access: 'readonly', document: { version: 1, blocks } };
};

const readUnsupportedValue = (
    value: string | undefined,
    code: LegacyRichTextUnsupportedCode | undefined,
    plugins: readonly RtePlugin[],
): StoredRichText => {
    if (value === undefined || code === undefined) {
        return { access: 'unreadable' };
    }

    switch (code) {
        case 'html-value':
            return readHtmlValue(value, plugins);
        case 'reserved-type':
        case 'limit-exceeded':
            return readLegacyPlainText(value);
    }
};

const readConvertedDocument = (
    value: string | undefined,
    document: OpenRichTextDocument,
    uncovered: readonly UncoveredContent[],
): StoredRichText => {
    if (value !== undefined && hasHiddenNode(document, uncovered)) {
        return readLegacyPlainText(value);
    }

    return { access: 'readonly', document };
};

const readStoredValue = (value: string | undefined, plugins: readonly RtePlugin[]): StoredRichText => {
    const converted = convertLegacyRichText(value);

    switch (converted.outcome) {
        case 'exact': {
            const uncovered = findUncoveredContent(converted.document, collectDeclaredContent(plugins));
            if (uncovered.length === 0) {
                return { access: 'editable', document: converted.document };
            }

            return readConvertedDocument(value, converted.document, uncovered);
        }
        case 'requires-review': {
            const uncovered = findUncoveredContent(converted.document, collectDeclaredContent(plugins));

            return readConvertedDocument(value, converted.document, uncovered);
        }
        case 'unsupported': {
            const first: LegacyRichTextDiagnostic<LegacyRichTextUnsupportedCode> | undefined = converted.diagnostics[0];

            return readUnsupportedValue(value, first?.code, plugins);
        }
        case 'invalid':
            return { access: 'unreadable' };
    }
};

/**
 * Reads a stored legacy value for the editor: whether it can be edited without losing anything, only shown, or not read at all.
 */
export const readRichTextValue = (value: string | undefined, plugins: readonly RtePlugin[]): StoredRichText => {
    try {
        return readStoredValue(value, plugins);
    } catch (error) {
        // HTML nested deeper than the call stack allows; the legacy reader failed on it too and showed nothing.
        if (error instanceof RangeError) {
            return { access: 'unreadable' };
        }

        throw error;
    }
};

export const writeRichTextValue = (
    document: RteDocument,
    columns: number | undefined,
    previous: string | undefined,
): WrittenRichText => {
    const converted = toLegacyRichText(document, { columns });

    switch (converted.outcome) {
        case 'exact':
        case 'lossy': {
            const value = JSON.stringify(converted.value);
            if (value === previous) {
                return { outcome: 'unchanged' };
            }

            return { outcome: 'written', value };
        }
        case 'not-reversible':
            return { outcome: 'not-reversible', diagnostics: converted.diagnostics };
    }
};
