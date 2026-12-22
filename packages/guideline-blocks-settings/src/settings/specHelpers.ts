/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type SwitchBlock } from '..';

/**
 * Spec helpers that narrow the blocks a settings helper returns, so specs can read their properties without casts.
 */

export const getMultiInput = (settings: SwitchBlock) => {
    const block = settings.on?.[0];
    if (!block || !('blocks' in block)) {
        throw new Error('Expected the first "on" block to have nested blocks');
    }
    return block;
};

export const getInput = (settings: SwitchBlock) => {
    const block = settings.on?.[0];
    if (!block || !('rules' in block)) {
        throw new Error('Expected the first "on" block to have rules');
    }
    return block;
};

export const getNestedInput = (multiInput: ReturnType<typeof getMultiInput>, index: number) => {
    const block = multiInput.blocks[index];
    if (!block || !('rules' in block)) {
        throw new Error(`Expected the nested block at index ${index} to have rules`);
    }
    return block;
};
