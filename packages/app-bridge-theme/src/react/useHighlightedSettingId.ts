/* (c) Copyright Frontify Ltd., all rights reserved. */

import { useSyncExternalStore } from 'react';

import { type AppBridgeTheme } from '../AppBridgeTheme.ts';

export const useHighlightedSettingId = (appBridge: AppBridgeTheme) => {
    return useSyncExternalStore(
        appBridge.context('highlightedSettingId').subscribe,
        appBridge.context('highlightedSettingId').get,
    );
};
