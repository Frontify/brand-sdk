/* (c) Copyright Frontify Ltd., all rights reserved. */

const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
export const MAX_NODES = 50_000;
export const MAX_DEPTH = 64;
export const MAX_TEXT_LENGTH = 1_000_000;
/** How many value nodes one conversion may copy, which bounds the size of its output however the input is split. */
export const MAX_COPIED_VALUES = 1_000_000;

/** Every UTF-16 unit takes at least one UTF-8 byte, so only a value that fits by length needs encoding. */
export const exceedsDocumentBytes = (value: string): boolean => {
    if (value.length > MAX_DOCUMENT_BYTES) {
        return true;
    }

    return new TextEncoder().encode(value).length > MAX_DOCUMENT_BYTES;
};
