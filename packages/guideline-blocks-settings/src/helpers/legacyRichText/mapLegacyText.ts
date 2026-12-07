/* (c) Copyright Frontify Ltd., all rights reserved. */

import { parseLegacyColor } from './color';
import { type CopyBudget, chargeCopyBudget, copyValue, isDeepEqual, setOwn } from './copyValue';
import {
    type LegacyElement,
    type LegacyRichTextPath,
    type LegacyRichTextReviewCode,
    type LegacyRichTextReviewDiagnostic,
    type LegacyText,
    type LinkValue,
    type OpenBlock,
    type OpenInline,
    type ResolveMention,
} from './types';
import { LEGACY_COLOR_KEY, LEGACY_TEXT_STYLE_KEY, LINE_BREAK, TEXT_MARK_KEYS, isReservedType } from './vocabulary';

export type OpenNode = OpenBlock & { [property: string]: unknown };
export type OpenText = Extract<OpenInline, { text: string }>;
type OpenInlineElement = Exclude<OpenInline, OpenText>;
type KeptWholeNode = OpenNode & OpenInlineElement;

export type MappingContext = {
    diagnostics: LegacyRichTextReviewDiagnostic[];
    copyBudget: CopyBudget;
    reservedTypePath?: LegacyRichTextPath;
    resolveMention?: ResolveMention;
};
export type TextLeafOptions = {
    path: LegacyRichTextPath;
    blockStyle: string;
    link?: LinkValue;
    context: MappingContext;
};

type MarkEntry = { key: string; value: unknown };

// Keys the new format gives a meaning of its own; a legacy value under them must not read as that meaning.
const RESERVED_TEXT_KEYS = ['type', 'children', 'fontColor', 'link', ...TEXT_MARK_KEYS];

export const isOpenText = (inline: OpenInline): inline is OpenText => {
    return inline.type === undefined;
};

export const report = (context: MappingContext, code: LegacyRichTextReviewCode, path: LegacyRichTextPath): void => {
    context.diagnostics.push({ code, path });
};

const copyElementInto = (target: object, element: LegacyElement, context: MappingContext): void => {
    for (const key of Object.keys(element)) {
        setOwn(target, key, copyValue(element[key], context.copyBudget));
    }
};

// A node kept whole keeps its type, so a type the new format declares would be read as a real node of it.
const noteReservedType = (element: LegacyElement, path: LegacyRichTextPath, context: MappingContext): void => {
    if (isReservedType(element.type) && context.reservedTypePath === undefined) {
        context.reservedTypePath = path;
    }
};

export const keepWhole = (element: LegacyElement, path: LegacyRichTextPath, context: MappingContext): KeptWholeNode => {
    noteReservedType(element, path, context);
    const copy: KeptWholeNode = { type: element.type };
    copyElementInto(copy, element, context);

    return copy;
};

const haveSameMarks = (first: OpenText, second: OpenText): boolean => {
    const firstKeys = Object.keys(first).filter((key) => key !== 'text');
    const secondKeys = new Set(Object.keys(second).filter((key) => key !== 'text'));
    if (firstKeys.length !== secondKeys.size) {
        return false;
    }

    for (const key of firstKeys) {
        if (!secondKeys.has(key) || !isDeepEqual(first[key], second[key])) {
            return false;
        }
    }

    return true;
};

export const mergeAdjacentText = (inlines: OpenInline[]): OpenInline[] => {
    const merged: OpenInline[] = [];

    for (const inline of inlines) {
        const previous: OpenInline | undefined = merged[merged.length - 1];
        if (previous !== undefined && isOpenText(previous) && isOpenText(inline) && haveSameMarks(previous, inline)) {
            previous.text += inline.text;
            continue;
        }

        merged.push(inline);
    }

    return merged;
};

// Every part gets its own leaf and copy of the marks, and all of it is charged, so a long text cannot multiply its marks.
const createText = (text: string, marks: MarkEntry[], context: MappingContext): OpenText => {
    const leaf: OpenText = { text };
    chargeCopyBudget(context.copyBudget, 1);

    for (const mark of marks) {
        if (!chargeCopyBudget(context.copyBudget, 1)) {
            break;
        }

        setOwn(leaf, mark.key, copyValue(mark.value, context.copyBudget));
    }

    return leaf;
};

const readTextMarks = (leaf: LegacyText, options: TextLeafOptions): MarkEntry[] => {
    const { path, blockStyle, link, context } = options;
    const entries: MarkEntry[] = [];
    const acceptedKeys = ['text'];

    for (const key of TEXT_MARK_KEYS) {
        const value = leaf[key];
        if (value === false) {
            acceptedKeys.push(key);
            continue;
        }

        if (value !== true) {
            continue;
        }

        acceptedKeys.push(key);
        if (key === 'superscript' && leaf.subscript === true) {
            report(context, 'excluded-marks', path);
            continue;
        }

        entries.push({ key, value: true });
    }

    if (leaf[LEGACY_COLOR_KEY] !== undefined) {
        acceptedKeys.push(LEGACY_COLOR_KEY);
        const color = parseLegacyColor(leaf[LEGACY_COLOR_KEY]);
        if (color === null) {
            report(context, 'color-unparsed', path);
        } else {
            entries.push({ key: 'fontColor', value: { color } });
        }
    }

    if (link !== undefined) {
        entries.push({ key: 'link', value: link });
    }

    if (leaf[LEGACY_TEXT_STYLE_KEY] === blockStyle) {
        acceptedKeys.push(LEGACY_TEXT_STYLE_KEY);
    }

    for (const key of Object.keys(leaf)) {
        if (acceptedKeys.includes(key)) {
            continue;
        }

        report(context, 'unknown-property', path);
        if (!RESERVED_TEXT_KEYS.includes(key)) {
            entries.push({ key, value: leaf[key] });
        }
    }

    return entries;
};

export const appendTextLeaf = (output: OpenInline[], leaf: LegacyText, options: TextLeafOptions): void => {
    if (leaf.text === '') {
        return;
    }

    const { context } = options;
    const marks = readTextMarks(leaf, options);
    const parts = leaf.text.split(LINE_BREAK);

    for (let index = 0; index < parts.length; index++) {
        if (context.copyBudget.remaining < 0) {
            return;
        }

        if (index > 0) {
            chargeCopyBudget(context.copyBudget, 1);
            output.push({ type: 'break' });
        }

        if (parts[index] !== '') {
            output.push(createText(parts[index], marks, context));
        }
    }
};
