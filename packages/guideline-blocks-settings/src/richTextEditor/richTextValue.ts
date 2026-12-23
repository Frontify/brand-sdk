/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    type LegacyRichTextNormalizedCode,
    type LegacyRichTextTree,
    type LegacyRichTextUnsupportedCode,
    type MentionText,
    type RtePlugin,
    type ToLegacyRichTextResult,
    convertLegacyRichText,
    findUncoveredContent,
    parseHtml,
    toLegacyPlainText,
    toLegacyRichText,
} from '@frontify/fondue/rich-text-editor';

export type EditableDocument = ReturnType<typeof parseHtml>;
type Block = EditableDocument['blocks'][number];
type NotReversibleResult = Extract<ToLegacyRichTextResult, { outcome: 'not-reversible' }>;
type LossyResult = Extract<ToLegacyRichTextResult, { outcome: 'lossy' }>;

/** What the read dropped from the stored value, so a save can report it. */
export type ReadLoss = { code: LegacyRichTextUnsupportedCode };

/** Marks a stored block the plugin set cannot hold, which opened as paragraphs. */
export const UNCOVERED_BLOCK_CODE = 'uncovered-block';

export type StoredRichText =
    | { read: 'exact'; document: EditableDocument }
    | {
          read: 'normalized';
          document: EditableDocument;
          normalized: readonly (LegacyRichTextNormalizedCode | typeof UNCOVERED_BLOCK_CODE)[];
      }
    | { read: 'lossy'; document: EditableDocument; loss: ReadLoss };

export type WrittenRichText =
    | { outcome: 'written'; value: string }
    | { outcome: 'unchanged' }
    | { outcome: 'not-reversible'; diagnostics: NotReversibleResult['diagnostics'] | LossyResult['diagnostics'] };

const PLAIN_TEXT_LINE_BREAK = '\n';
const PARAGRAPH_TYPE = 'paragraph';
const HTML_VALUE_CODE: LegacyRichTextUnsupportedCode = 'html-value';
const HTML_MIME_TYPE = 'text/html';
const LINK_WITHOUT_TARGET_SELECTOR = 'a:not([target])';
const TARGET_ATTRIBUTE = 'target';
const NEW_TAB_TARGET = '_blank';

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

// The legacy editor opened a link from stored HTML in a new tab.
const withNewTabLinks = (html: string): string => {
    const { body } = new DOMParser().parseFromString(html, HTML_MIME_TYPE);

    for (const link of body.querySelectorAll(LINK_WITHOUT_TARGET_SELECTOR)) {
        link.setAttribute(TARGET_ATTRIBUTE, NEW_TAB_TARGET);
    }

    return body.innerHTML;
};

const readHtml = (value: string, plugins: readonly RtePlugin[]): StoredRichText => {
    try {
        return { read: 'exact', document: parseHtml(withNewTabLinks(value), { plugins }) };
    } catch (error) {
        // HTML nested deeper than the call stack allows opens as its raw text.
        if (error instanceof RangeError) {
            return readText(value, undefined);
        }

        throw error;
    }
};

type TextLeaf = { text: string };

const isTextLeaf = (value: unknown): value is TextLeaf =>
    typeof value === 'object' && value !== null && 'text' in value && typeof value.text === 'string';

// A node's children, or the array itself when the stored value is a list of nodes.
const childrenOf = (value: unknown): readonly unknown[] => {
    if (Array.isArray(value)) {
        return value;
    }

    if (typeof value === 'object' && value !== null && 'children' in value && Array.isArray(value.children)) {
        return value.children;
    }

    return [];
};

const pushInOrder = (stack: unknown[], values: readonly unknown[]): void => {
    for (let index = values.length - 1; index >= 0; index--) {
        stack.push(values[index]);
    }
};

// Explicit stacks below: a value nested past the reader's limit is far deeper than the call stack is safe for.
const textUnder = (node: unknown): string => {
    const pending: unknown[] = [node];
    let text = '';
    while (pending.length > 0) {
        const next = pending.pop();
        if (isTextLeaf(next)) {
            text += next.text;
            continue;
        }

        pushInOrder(pending, childrenOf(next));
    }

    return text;
};

// A node holding a text leaf is one line, marks and links included; any other node passes its children on in order.
const plainLinesOf = (tree: unknown): string[] => {
    const lines: string[] = [];
    const pending: unknown[] = [tree];
    while (pending.length > 0) {
        const node = pending.pop();
        const children = childrenOf(node);
        if (children.some(isTextLeaf)) {
            lines.push(textUnder(node));
            continue;
        }

        pushInOrder(pending, children);
    }

    return lines;
};

const readUnreadableTree = (
    value: string,
    plugins: readonly RtePlugin[],
    code: ReadLoss['code'] | undefined,
): StoredRichText => {
    let tree: unknown;
    try {
        tree = JSON.parse(value);
    } catch (error) {
        if (error instanceof SyntaxError) {
            return readHtml(value, plugins);
        }

        throw error;
    }

    if (!Array.isArray(tree)) {
        return readText(value, code);
    }

    return readText(plainLinesOf(tree).join(PLAIN_TEXT_LINE_BREAK), code);
};

const readStoredText = (
    value: string,
    plugins: readonly RtePlugin[],
    code: ReadLoss['code'] | undefined,
): StoredRichText => {
    const plain = toLegacyPlainText(value, { mentionText: NO_MENTION_TEXT });
    if (plain.status === 'no-legacy-tree') {
        return readUnreadableTree(value, plugins, code);
    }

    return readText(plain.text, code);
};

type Child = NonNullable<Block['children']>[number];

const PATH_KEY_SEPARATOR = ',';

const pathKey = (path: readonly number[]): string => path.join(PATH_KEY_SEPARATOR);

const isTextBlock = (block: Block): boolean => (block.children ?? []).every((child) => 'text' in child);

// A loose text run becomes a paragraph of its own, so no text is lost.
const asBlock = (child: Child): Block => {
    if ('text' in child) {
        return { type: PARAGRAPH_TYPE, children: [child] };
    }

    return child;
};

const blocksOf = (block: Block): Block[] => (block.children ?? []).map(asBlock);

type AlignedBlock = Block & { align?: unknown };

// Keeps only the text runs and their alignment: a leftover style or check state would be written as a legacy key.
const paragraphsOf = (block: Block): Block[] => {
    if (isTextBlock(block)) {
        const source: AlignedBlock = block;
        const paragraph: AlignedBlock = { type: PARAGRAPH_TYPE };

        if (source.align !== undefined) {
            paragraph.align = source.align;
        }

        paragraph.children = block.children;

        return [paragraph];
    }

    return blocksOf(block).flatMap(paragraphsOf);
};

const replaceUncovered = (
    blocks: readonly Block[],
    uncoveredKeys: ReadonlySet<string>,
    parentPath: readonly number[],
): Block[] =>
    blocks.flatMap((block, index) => {
        const path = [...parentPath, index];

        if (uncoveredKeys.has(pathKey(path))) {
            return paragraphsOf(block);
        }

        if (isTextBlock(block)) {
            return [block];
        }

        return [{ ...block, children: replaceUncovered(blocksOf(block), uncoveredKeys, path) }];
    });

const readConverted = (
    document: EditableDocument,
    plugins: readonly RtePlugin[],
    codes: readonly LegacyRichTextNormalizedCode[] | undefined,
): StoredRichText => {
    const uncoveredKeys = new Set(
        findUncoveredContent(document, { plugins })
            .filter(({ kind }) => kind === 'block')
            .map(({ path }) => pathKey(path)),
    );

    if (uncoveredKeys.size === 0) {
        if (codes === undefined) {
            return { read: 'exact', document };
        }

        return { read: 'normalized', document, normalized: codes };
    }

    return {
        read: 'normalized',
        document: { ...document, blocks: replaceUncovered(document.blocks, uncoveredKeys, []) },
        normalized: [...(codes ?? []), UNCOVERED_BLOCK_CODE],
    };
};

const readStoredValue = (value: string, plugins: readonly RtePlugin[], columns: number | undefined): StoredRichText => {
    const converted = convertLegacyRichText(value, { columns });

    switch (converted.outcome) {
        case 'exact':
        case 'requires-review':
            return readConverted(converted.document, plugins, undefined);
        case 'normalized':
            return readConverted(
                converted.document,
                plugins,
                converted.diagnostics.map(({ code }) => code),
            );
        case 'unsupported': {
            if (converted.diagnostics.some(({ code }) => code === HTML_VALUE_CODE)) {
                return readHtml(value, plugins);
            }

            const first = converted.diagnostics.find(({ code }) => code !== HTML_VALUE_CODE);

            return readStoredText(value, plugins, first?.code);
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
    if (typeof value !== 'string') {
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

/** Reads the document for another column count. A document the old count cannot write stays, so no typed text is lost. */
export const documentForColumns = (
    document: EditableDocument,
    plugins: readonly RtePlugin[],
    previousColumns: number | undefined,
    columns: number | undefined,
): EditableDocument => {
    const written = writeRichTextValue(document, previousColumns, undefined);
    if (written.outcome !== 'written') {
        return document;
    }

    return readRichTextValue(written.value, plugins, columns).document;
};
