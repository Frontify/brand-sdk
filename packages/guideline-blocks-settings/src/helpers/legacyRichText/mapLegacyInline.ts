/* (c) Copyright Frontify Ltd., all rights reserved. */

import { isDeepEqual } from './copyValue';
import { isLegacyText } from './legacyNode';
import { createLinkValue, isSafeHref, readButtonAppearance, readSearchResultLink, readsAsNewTab } from './link';
import {
    type MappingContext,
    type TextLeafOptions,
    appendTextLeaf,
    isOpenText,
    keepWhole,
    report,
} from './mapLegacyText';
import {
    type LegacyElement,
    type LegacyRichTextPath,
    type LegacyRichTextReviewCode,
    type LegacyRichTextReviewDiagnostic,
    type LinkAppearance,
    type LinkValue,
    type MentionInline,
    type MentionLookup,
    type OpenInline,
} from './types';
import {
    LEGACY_BUTTON_STYLE_KEY,
    LEGACY_BUTTON_TYPE,
    LEGACY_CATEGORY_KEY,
    LEGACY_CHOSEN_LINK_KEY,
    LEGACY_ID_KEY,
    LEGACY_LINK_TYPE,
    LEGACY_MENTION_TYPE,
    LEGACY_TARGET_KEY,
    LEGACY_URL_KEY,
    LEGACY_VALUE_KEY,
    LINE_BREAK,
    readMentionKind,
} from './vocabulary';

export type InlineElementOptions = Pick<TextLeafOptions, 'path' | 'blockStyle' | 'context'>;

type LinkReading =
    | { status: 'linked'; link: LinkValue }
    | { status: 'button-style-unknown'; link: LinkValue }
    | { status: 'chosen-link-dropped'; link: LinkValue }
    | { status: 'link-conflict'; link: LinkValue }
    | { status: 'unsafe' };
type EditorView = { url: unknown; target: unknown; searchResultLink: unknown; chosenOpenInNewTab: unknown };

const LINK_KEYS = ['type', 'children', LEGACY_URL_KEY, LEGACY_TARGET_KEY, LEGACY_CHOSEN_LINK_KEY];
const BUTTON_KEYS = [...LINK_KEYS, LEGACY_BUTTON_STYLE_KEY];
const LEGACY_MENTION_KEYS = ['type', 'children', LEGACY_VALUE_KEY, LEGACY_ID_KEY, LEGACY_CATEGORY_KEY];

const DEFAULT_BUTTON_APPEARANCE: LinkAppearance = 'primary';

const LINK_REVIEW_CODES: Record<LinkReading['status'], LegacyRichTextReviewCode | null> = {
    linked: null,
    'button-style-unknown': 'button-style-unknown',
    'chosen-link-dropped': 'unknown-property',
    'link-conflict': 'link-conflict',
    unsafe: 'link-unsafe',
};

// The legacy editor reads the url and target of an anchor; the legacy display reads its chosen link.
const editorViewDiffers = (view: EditorView): boolean => {
    const { url, target, searchResultLink, chosenOpenInNewTab } = view;
    const addressDiffers = Boolean(url) && Boolean(searchResultLink) && url !== searchResultLink;
    const tabDiffers = readsAsNewTab(target) !== Boolean(chosenOpenInNewTab);

    return addressDiffers || tabDiffers;
};

// The new format's link has no place for a chosen link, so a link that held one loses it.
const readLinkedStatus = (element: LegacyElement, link: LinkValue): LinkReading => {
    if (Boolean(element[LEGACY_CHOSEN_LINK_KEY])) {
        return { status: 'chosen-link-dropped', link };
    }

    return { status: 'linked', link };
};

const readAnchor = (element: LegacyElement): LinkReading => {
    const chosenLink = element[LEGACY_CHOSEN_LINK_KEY];
    const url = element[LEGACY_URL_KEY];
    const target = element[LEGACY_TARGET_KEY];
    let href: unknown = url;
    let openInNewTab = readsAsNewTab(target);
    let hasKnownChosenLink = true;
    let hasEditorConflict = false;

    if (typeof chosenLink === 'object' && chosenLink !== null) {
        const searchResultLink = readSearchResultLink(chosenLink);
        if (typeof searchResultLink === 'string' && searchResultLink !== '') {
            href = searchResultLink;
        }

        let flag: unknown;
        if ('openInNewTab' in chosenLink) {
            flag = chosenLink.openInNewTab;
        }

        // The legacy display opens a new tab for any truthy value; only the boolean ones are the stored shape.
        openInNewTab = Boolean(flag);
        hasKnownChosenLink = flag === true || flag === false || flag === undefined || flag === null;
        hasEditorConflict = editorViewDiffers({ url, target, searchResultLink, chosenOpenInNewTab: flag });
    } else if (Boolean(chosenLink)) {
        // The legacy display takes any truthy chosenLink for a chosen link: no search result and no new tab.
        openInNewTab = false;
        hasKnownChosenLink = false;
    }

    if (!isSafeHref(href)) {
        return { status: 'unsafe' };
    }

    const link = createLinkValue({ href, openInNewTab, appearance: undefined });
    if (!hasKnownChosenLink) {
        return { status: 'chosen-link-dropped', link };
    }

    if (hasEditorConflict) {
        return { status: 'link-conflict', link };
    }

    return readLinkedStatus(element, link);
};

const readButton = (element: LegacyElement): LinkReading => {
    const href = element[LEGACY_URL_KEY];
    if (!isSafeHref(href)) {
        return { status: 'unsafe' };
    }

    const target = element[LEGACY_TARGET_KEY];
    const buttonStyle = element[LEGACY_BUTTON_STYLE_KEY];
    let openInNewTab = true;
    if (target !== undefined && target !== null) {
        openInNewTab = readsAsNewTab(target);
    }

    let appearance: LinkAppearance | undefined = DEFAULT_BUTTON_APPEARANCE;
    if (buttonStyle !== undefined && buttonStyle !== null) {
        appearance = readButtonAppearance(buttonStyle);
    }

    const link = createLinkValue({ href, openInNewTab, appearance });
    if (appearance === undefined) {
        return { status: 'button-style-unknown', link };
    }

    return readLinkedStatus(element, link);
};

const mapMention = (element: LegacyElement, path: LegacyRichTextPath, context: MappingContext): OpenInline => {
    const keys = Object.keys(element);
    for (const key of keys) {
        if (!LEGACY_MENTION_KEYS.includes(key)) {
            report(context, 'unknown-property', path);
        }
    }

    const legacyValue = element[LEGACY_VALUE_KEY];
    if (keys.includes(LEGACY_VALUE_KEY) && typeof legacyValue !== 'string') {
        report(context, 'unknown-property', path);
    }

    const id = element[LEGACY_ID_KEY];
    const category = readMentionKind(element[LEGACY_CATEGORY_KEY]);
    if ((typeof id !== 'string' && typeof id !== 'number') || category.status === 'unknown') {
        report(context, 'unknown-element', path);

        return keepWhole(element, path, context);
    }

    const mentionId = String(id);
    const mention: MentionInline = { type: 'mention', id: mentionId, username: '', name: '' };
    if (typeof legacyValue === 'string') {
        mention.name = legacyValue;
    }

    let lookup: MentionLookup = { status: 'unknown' };
    if (context.resolveMention !== undefined) {
        lookup = context.resolveMention(category.kind, mentionId);
    }

    switch (lookup.status) {
        case 'resolved':
            mention.username = lookup.username;
            mention.name = lookup.name;
            break;
        case 'unknown':
            report(context, 'mention-unresolved', path);
            break;
    }

    if (category.kind !== undefined) {
        mention.kind = category.kind;
    }

    return mention;
};

// The new format's mention carries no link, so a link around one has no form there.
const readMentionPaths = (element: LegacyElement, path: LegacyRichTextPath): LegacyRichTextPath[] => {
    const paths: LegacyRichTextPath[] = [];

    for (let index = 0; index < element.children.length; index++) {
        const child = element.children[index];
        if (!isLegacyText(child) && child.type === LEGACY_MENTION_TYPE) {
            paths.push([...path, index]);
        }
    }

    return paths;
};

// A link lives on text leaves, so one with no text to put it on would lose its url and style.
const hasLinkableText = (element: LegacyElement): boolean => {
    return element.children.some((child) => {
        return isLegacyText(child) && child.text.split(LINE_BREAK).some((part) => part !== '');
    });
};

// A legacy button draws a break inside its box, and the new format's break carries no link.
const hasButtonLineBreak = (element: LegacyElement): boolean => {
    return (
        element.type === LEGACY_BUTTON_TYPE &&
        element.children.some((child) => isLegacyText(child) && child.text.includes(LINE_BREAK))
    );
};

// Two equal links side by side are one run for the new format, which would merge two buttons into one box.
const repeatsPreviousButton = (output: OpenInline[], element: LegacyElement, reading: LinkReading): boolean => {
    if (element.type !== LEGACY_BUTTON_TYPE || reading.status === 'unsafe') {
        return false;
    }

    const previous: OpenInline | undefined = output[output.length - 1];

    return previous !== undefined && isOpenText(previous) && isDeepEqual(previous.link, reading.link);
};

// The first reason that applies wins; any reason keeps the whole element.
const readKeepWholeDiagnostics = (
    output: OpenInline[],
    element: LegacyElement,
    reading: LinkReading,
    path: LegacyRichTextPath,
): LegacyRichTextReviewDiagnostic[] => {
    let allowedKeys = LINK_KEYS;
    if (element.type === LEGACY_BUTTON_TYPE) {
        allowedKeys = BUTTON_KEYS;
    }

    const diagnostics: LegacyRichTextReviewDiagnostic[] = [];
    for (const key of Object.keys(element)) {
        if (!allowedKeys.includes(key)) {
            diagnostics.push({ code: 'unknown-property', path });
        }
    }

    if (diagnostics.length > 0) {
        return diagnostics;
    }

    for (const mentionPath of readMentionPaths(element, path)) {
        diagnostics.push({ code: 'unknown-element', path: mentionPath });
    }

    if (diagnostics.length > 0) {
        return diagnostics;
    }

    if (!hasLinkableText(element) || hasButtonLineBreak(element) || repeatsPreviousButton(output, element, reading)) {
        diagnostics.push({ code: 'unknown-element', path });
    }

    return diagnostics;
};

const appendLink = (output: OpenInline[], element: LegacyElement, options: InlineElementOptions): void => {
    const { path, blockStyle, context } = options;
    let reading: LinkReading;
    if (element.type === LEGACY_BUTTON_TYPE) {
        reading = readButton(element);
    } else {
        reading = readAnchor(element);
    }

    const keepWholeDiagnostics = readKeepWholeDiagnostics(output, element, reading, path);
    if (keepWholeDiagnostics.length > 0) {
        for (const diagnostic of keepWholeDiagnostics) {
            report(context, diagnostic.code, diagnostic.path);
        }

        output.push(keepWhole(element, path, context));
        return;
    }

    const reviewCode = LINK_REVIEW_CODES[reading.status];
    if (reviewCode !== null) {
        report(context, reviewCode, path);
    }

    let link: LinkValue | undefined;
    if (reading.status !== 'unsafe') {
        link = reading.link;
    }

    for (let index = 0; index < element.children.length; index++) {
        const child = element.children[index];
        const childPath = [...path, index];

        if (isLegacyText(child)) {
            appendTextLeaf(output, child, { path: childPath, blockStyle, link, context });
        } else {
            report(context, 'unknown-element', childPath);
            output.push(keepWhole(child, childPath, context));
        }
    }
};

const MAPPED_INLINE_TYPES = [LEGACY_LINK_TYPE, LEGACY_BUTTON_TYPE, LEGACY_MENTION_TYPE];

/** Whether the reader keeps an inline element of this type whole, as `appendInlineElement` does for its default. */
export const isInlineKeptWhole = (type: string): boolean => {
    return !MAPPED_INLINE_TYPES.includes(type);
};

export const appendInlineElement = (
    output: OpenInline[],
    element: LegacyElement,
    options: InlineElementOptions,
): void => {
    const { path, context } = options;

    switch (element.type) {
        case LEGACY_LINK_TYPE:
        case LEGACY_BUTTON_TYPE:
            appendLink(output, element, options);
            return;
        case LEGACY_MENTION_TYPE:
            output.push(mapMention(element, path, context));
            return;
        default:
            // The element type is an arbitrary stored string, not a union: any other type is kept whole.
            report(context, 'unknown-element', path);
            output.push(keepWhole(element, path, context));
    }
};
