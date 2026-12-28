/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    type BulletLevelLook,
    type BulletListLook,
    type ButtonLook,
    type LinkLook,
    type NumberedLevelLook,
    type NumberedListLook,
    type QuoteLook,
    type TextLinkLook,
    type TextLook,
    type TextStyleLook,
} from '@frontify/fondue/rich-text-editor/plugins';

import { THEME_KEYS, themeVariable } from '../helpers/themeVariables';

const UNFILLED_BACKGROUND = 'transparent';
const CURRENT_COLOR = 'currentColor';
const ZERO_LENGTH = '0';
/** Keeps a button clear of the lines above and below it. */
const BUTTON_MARGIN = '10px';
const BULLET_MARKER_FALLBACK = "'•'";
const BULLET_SIZE_FALLBACK = '1em';
const NUMBERED_MARKER_FALLBACKS = ['decimal', 'lower-alpha', 'lower-roman'] as const;
/** Room from a parent item's text to its own items' text. */
const LIST_ROOM = '25px';
/**
 * A marker sits centred in a box one line high before the text. A native marker ends one gap before the
 * text, so the gap is half that box less half the marker's width. Widths are those of "•" and "1. ".
 */
const BULLET_GAP = 'calc(0.5lh - 0.175em)';
const NUMBERED_GAP = 'max(0px, calc(0.5lh - 0.7em))';
/**
 * The first level starts one line further in, so a list stands apart from the paragraphs around it.
 * A nested level starts inside its parent's text.
 */
const listIndent = (level: number, gap: string): string => {
    if (level === 1) {
        return `calc(1lh + ${LIST_ROOM} - ${gap})`;
    }

    return `calc(${LIST_ROOM} - ${gap})`;
};

const textLook = (key: string, colorFallback?: string): TextLook => ({
    fontFamily: themeVariable(key, 'font-family'),
    fontSize: themeVariable(key, 'font-size'),
    fontWeight: themeVariable(key, 'font-weight'),
    fontStyle: themeVariable(key, 'font-style'),
    lineHeight: themeVariable(key, 'line-height'),
    letterSpacing: themeVariable(key, 'letter-spacing'),
    textTransform: themeVariable(key, 'text-transform'),
    textDecoration: themeVariable(key, 'text-decoration'),
    marginTop: themeVariable(key, 'margin-top'),
    marginBottom: themeVariable(key, 'margin-bottom'),
    color: themeVariable(key, 'color', colorFallback),
});

const textLinkLook = (key: string, colorFallback?: string): TextLinkLook => ({
    fontFamily: themeVariable(key, 'font-family'),
    fontSize: themeVariable(key, 'font-size'),
    fontWeight: themeVariable(key, 'font-weight'),
    fontStyle: themeVariable(key, 'font-style'),
    lineHeight: themeVariable(key, 'line-height'),
    letterSpacing: themeVariable(key, 'letter-spacing'),
    textTransform: themeVariable(key, 'text-transform'),
    textDecoration: themeVariable(key, 'text-decoration'),
    color: themeVariable(key, 'color', colorFallback),
});

/** Unset theme colours stay unfilled instead of taking Fondue's default. */
const buttonLook = (key: string): ButtonLook => ({
    fontFamily: themeVariable(key, 'font-family'),
    fontSize: themeVariable(key, 'font-size'),
    fontWeight: themeVariable(key, 'font-weight'),
    fontStyle: themeVariable(key, 'font-style'),
    lineHeight: themeVariable(key, 'line-height'),
    textTransform: themeVariable(key, 'text-transform'),
    marginTop: BUTTON_MARGIN,
    marginBottom: BUTTON_MARGIN,
    paddingTop: themeVariable(key, 'padding-top'),
    paddingRight: themeVariable(key, 'padding-right'),
    paddingBottom: themeVariable(key, 'padding-bottom'),
    paddingLeft: themeVariable(key, 'padding-left'),
    borderWidth: themeVariable(key, 'border-width'),
    borderRadius: themeVariable(key, 'border-radius'),
    backgroundColor: themeVariable(key, 'background-color', UNFILLED_BACKGROUND),
    borderColor: themeVariable(key, 'border-color', CURRENT_COLOR),
    color: themeVariable(key, 'color', CURRENT_COLOR),
    hover: {
        backgroundColor: themeVariable(key, 'background-color-hover'),
        borderColor: themeVariable(key, 'border-color-hover'),
        color: themeVariable(key, 'color-hover'),
    },
});

const bulletLevelLook = (level: number): BulletLevelLook => {
    const key = `list-bullet${level}`;

    return {
        marker: themeVariable(key, 'shape', BULLET_MARKER_FALLBACK),
        color: themeVariable(key, 'color', CURRENT_COLOR),
        size: themeVariable(key, 'size', BULLET_SIZE_FALLBACK),
        indent: listIndent(level, BULLET_GAP),
        gap: BULLET_GAP,
    };
};

const numberedLevelLook = (level: number, markerFallback: string): NumberedLevelLook => {
    const key = `list-numbered${level}`;

    return {
        marker: themeVariable(key, 'counter-type', markerFallback),
        color: themeVariable(key, 'color', CURRENT_COLOR),
        indent: listIndent(level, NUMBERED_GAP),
        gap: NUMBERED_GAP,
    };
};

/** The theme and the Quote block own a quote's appearance, so it draws no bar and no indent of its own. */
const quoteLook: QuoteLook = {
    ...textLook(THEME_KEYS.quote, CURRENT_COLOR),
    borderInlineStartWidth: ZERO_LENGTH,
    paddingInlineStart: ZERO_LENGTH,
};

export const textStyleLook: TextStyleLook = {
    heading1: textLook(THEME_KEYS.heading1),
    heading2: textLook(THEME_KEYS.heading2),
    heading3: textLook(THEME_KEYS.heading3),
    heading4: textLook(THEME_KEYS.heading4),
    custom1: textLook(THEME_KEYS.custom1),
    custom2: textLook(THEME_KEYS.custom2, CURRENT_COLOR),
    custom3: textLook(THEME_KEYS.custom3),
    imageTitle: textLook(THEME_KEYS.imageTitle),
    imageCaption: textLook(THEME_KEYS.imageCaption, CURRENT_COLOR),
    body: textLook(THEME_KEYS.body),
    quote: quoteLook,
};

export const linkLook: LinkLook = {
    text: textLinkLook(THEME_KEYS.link, CURRENT_COLOR),
    button: {
        primary: buttonLook(THEME_KEYS.buttonPrimary),
        secondary: buttonLook(THEME_KEYS.buttonSecondary),
        tertiary: buttonLook(THEME_KEYS.buttonTertiary),
    },
};

export const bulletListLook: BulletListLook = [bulletLevelLook(1), bulletLevelLook(2), bulletLevelLook(3)];

export const numberedListLook: NumberedListLook = [
    numberedLevelLook(1, NUMBERED_MARKER_FALLBACKS[0]),
    numberedLevelLook(2, NUMBERED_MARKER_FALLBACKS[1]),
    numberedLevelLook(3, NUMBERED_MARKER_FALLBACKS[2]),
];
