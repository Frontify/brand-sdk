/* (c) Copyright Frontify Ltd., all rights reserved. */

import { useCallback } from 'react';

import { type AppBridgeBlock } from '../AppBridgeBlock';
import { openAssetViewer } from '../registries/commands/AssetViewer';
import { type Asset } from '../types';

export const useAssetViewer = (appBridge: AppBridgeBlock) => {
    const open = useCallback(
        ({ token }: Asset, isDownloadable?: boolean) => {
            appBridge.dispatch(openAssetViewer({ token, isDownloadable })).catch(console.error);
        },
        [appBridge],
    );

    return {
        open,
    };
};
