/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type SetStateAction } from 'react';

/**
 * Spec helper that resolves what `setOpenFlyoutIds` received to the flyout ids it produces from `previousIds`.
 */
export const applyStateUpdate = (update: SetStateAction<string[]> | undefined, previousIds: string[]) =>
    typeof update === 'function' ? update(previousIds) : update;
