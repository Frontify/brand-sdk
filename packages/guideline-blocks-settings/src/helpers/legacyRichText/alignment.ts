/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type Alignment } from './types';

type LegacyAlign = 'left' | 'center' | 'right' | 'justify';
type LogicalAlign = 'start' | 'end';
type TextDirection = 'leftToRight' | 'rightToLeft';

const FIRST_LETTER = /\p{L}/u;
const RIGHT_TO_LEFT_LETTER =
    /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Samaritan}\p{Script=Mandaic}\p{Script=Adlam}\p{Script=Hanifi_Rohingya}]/u;

// Every legacy value maps to the new format's own value; a release that renames them fails typecheck here.
const ALIGNMENT_BY_LEGACY: Record<LegacyAlign, Alignment> = {
    left: 'left',
    center: 'center',
    right: 'right',
    justify: 'justify',
};

// Legacy has no logical alignment, so each side is the one it lands on in the block's direction.
const LEGACY_ALIGN_BY_LOGICAL: Record<LogicalAlign, Record<TextDirection, LegacyAlign>> = {
    start: { leftToRight: 'left', rightToLeft: 'right' },
    end: { leftToRight: 'right', rightToLeft: 'left' },
};

const isLegacyAlign = (value: string): value is LegacyAlign => {
    return Object.keys(ALIGNMENT_BY_LEGACY).includes(value);
};

export const isLogicalAlign = (value: string): value is LogicalAlign => {
    return Object.keys(LEGACY_ALIGN_BY_LOGICAL).includes(value);
};

// The first letter decides, as the first strong character does for `dir="auto"`.
const readTextDirection = (text: string): TextDirection => {
    const firstLetter = FIRST_LETTER.exec(text);
    if (firstLetter !== null && RIGHT_TO_LEFT_LETTER.test(firstLetter[0])) {
        return 'rightToLeft';
    }

    return 'leftToRight';
};

/** Writes `start` or `end` as the legacy side it lands on for the direction of the block's text. */
export const writeLogicalAlign = (alignment: LogicalAlign, text: string): LegacyAlign => {
    return LEGACY_ALIGN_BY_LOGICAL[alignment][readTextDirection(text)];
};

/** Returns the legacy alignment of a new-format one, or the value unchanged when the table has no entry for it. */
export const writeAlignment = (alignment: string): string => {
    for (const legacy of Object.keys(ALIGNMENT_BY_LEGACY)) {
        if (isLegacyAlign(legacy) && ALIGNMENT_BY_LEGACY[legacy] === alignment) {
            return legacy;
        }
    }

    return alignment;
};

/** Returns the new format's alignment, or undefined when the value is not one of the four legacy ones. */
export const readAlignment = (value: unknown): Alignment | undefined => {
    if (typeof value !== 'string' || !isLegacyAlign(value)) {
        return undefined;
    }

    return ALIGNMENT_BY_LEGACY[value];
};
