/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    type LegacyRichTextNormalizedCode,
    type LegacyRichTextTree,
    type LegacyRichTextUnsupportedCode,
    type MentionText,
    type RtePlugin,
    type ToLegacyRichTextResult,
    convertLegacyRichText,
    parseHtml,
    toLegacyPlainText,
    toLegacyRichText,
} from '@frontify/fondue/rich-text-editor';

export type EditableDocument = ReturnType<typeof parseHtml>;
type NotReversibleResult = Extract<ToLegacyRichTextResult, { outcome: 'not-reversible' }>;
type LossyResult = Extract<ToLegacyRichTextResult, { outcome: 'lossy' }>;

/** What the read dropped from the stored value, so a save can report it. */
export type ReadLoss = { code: LegacyRichTextUnsupportedCode };

export type StoredRichText =
    | { read: 'exact'; document: EditableDocument }
    | { read: 'normalized'; document: EditableDocument; normalized: readonly LegacyRichTextNormalizedCode[] }
    | { read: 'lossy'; document: EditableDocument; loss: ReadLoss };

export type WrittenRichText =
    | { outcome: 'written'; value: string }
    | { outcome: 'unchanged' }
    | { outcome: 'not-reversible'; diagnostics: NotReversibleResult['diagnostics'] | LossyResult['diagnostics'] };

const PLAIN_TEXT_LINE_BREAK = '\n';
const PARAGRAPH_TYPE = 'paragraph';
const HTML_VALUE_CODE: LegacyRichTextUnsupportedCode = 'html-value';

// Block presets never offered mentions, and the legacy display showed no text for them.
const NO_MENTION_TEXT: MentionText = () => '';

const readText = (text: string, code: ReadLoss['code'] | undefined): StoredRichText => {
    const blocks: EditableDocument['blocks'] = [];
    for (const line of text.split(PLAIN_TEXT_LINE_BREAK)) {
        blocks.push({ type: PARAGRAPH_TYPE, children: [{ text: line }] });
    }

    const document: EditableDocument = { version: 1, blocks };
    if (code === undefined) {
        return { read: 'exact', document };
    }

    return { read: 'lossy', document, loss: { code } };
};

const readStoredText = (value: string, code: ReadLoss['code'] | undefined): StoredRichText => {
    const plain = toLegacyPlainText(value, { mentionText: NO_MENTION_TEXT });
    if (plain.status === 'no-legacy-tree') {
        return readText(value, code);
    }

    return readText(plain.text, code);
};

const readHtml = (value: string, plugins: readonly RtePlugin[]): StoredRichText => {
    try {
        return { read: 'exact', document: parseHtml(value, { plugins }) };
    } catch (error) {
        // HTML nested deeper than the call stack allows opens as its raw text.
        if (error instanceof RangeError) {
            return readText(value, undefined);
        }

        throw error;
    }
};

const readStoredValue = (value: string, plugins: readonly RtePlugin[], columns: number | undefined): StoredRichText => {
    const converted = convertLegacyRichText(value, { columns });

    switch (converted.outcome) {
        case 'exact':
        case 'requires-review':
            return { read: 'exact', document: converted.document };
        case 'normalized':
            return {
                read: 'normalized',
                document: converted.document,
                normalized: converted.diagnostics.map(({ code }) => code),
            };
        case 'unsupported': {
            if (converted.diagnostics.some(({ code }) => code === HTML_VALUE_CODE)) {
                return readHtml(value, plugins);
            }

            const first = converted.diagnostics.find(({ code }) => code !== HTML_VALUE_CODE);

            return readStoredText(value, first?.code);
        }
        case 'invalid':
            return readText(value, undefined);
    }
};

/**
 * Reads a stored legacy value as an editable document, whatever it holds.
 * A value that is not a legacy tree opens as its plain text, one paragraph per line, and `loss` names the code when the read dropped formatting.
 */
export const readRichTextValue = (
    value: string | undefined,
    plugins: readonly RtePlugin[],
    columns: number | undefined,
): StoredRichText => {
    if (value === undefined) {
        return { read: 'exact', document: { version: 1, blocks: [] } };
    }

    return readStoredValue(value, plugins, columns);
};

const writeLegacyTree = (tree: LegacyRichTextTree, previous: string | undefined): WrittenRichText => {
    const value = JSON.stringify(tree);
    if (value === previous) {
        return { outcome: 'unchanged' };
    }

    return { outcome: 'written', value };
};

export const writeRichTextValue = (
    document: EditableDocument,
    columns: number | undefined,
    previous: string | undefined,
): WrittenRichText => {
    const converted = toLegacyRichText(document, { columns });

    switch (converted.outcome) {
        case 'exact':
            return writeLegacyTree(converted.value, previous);
        case 'lossy':
        case 'not-reversible':
            return { outcome: 'not-reversible', diagnostics: converted.diagnostics };
    }
};
