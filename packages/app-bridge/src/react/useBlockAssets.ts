/* (c) Copyright Frontify Ltd., all rights reserved. */

import { useCallback, useSyncExternalStore } from 'react';

import { type AppBridgeBlock } from '../AppBridgeBlock';
import { type Asset } from '../types';

// One shared object, so a host without assets in its context doesn't give `useSyncExternalStore` a new snapshot on every read.
const NO_BLOCK_ASSETS: Record<string, Asset[]> = {};

export const useBlockAssets = (appBridge: AppBridgeBlock) => {
    // `context()` returns a new object on every call, so keep `subscribe` stable to avoid resubscribing on every render.
    const subscribe = useCallback(
        (onStoreChange: () => void) => appBridge.context('assets').subscribe(onStoreChange),
        [appBridge],
    );
    const getSnapshot = useCallback(() => appBridge.context('assets').get() ?? NO_BLOCK_ASSETS, [appBridge]);
    const blockAssets = useSyncExternalStore(subscribe, getSnapshot);

    const updateAssetIdsFromKey = useCallback(
        async (key: string, newAssetIds: number[]) => {
            try {
                await appBridge.api({ name: 'setAssetIdsByBlockAssetKey', payload: { key, assetIds: newAssetIds } });
            } catch (error) {
                console.error(error);
            }
        },
        [appBridge],
    );

    const deleteAssetIdsFromKey = useCallback(
        async (key: string, assetIds: number[]) => {
            await appBridge.deleteAssetIdsFromBlockAssetKey(key, assetIds);
        },
        [appBridge],
    );

    const addAssetIdsToKey = useCallback(
        async (key: string, assetIds: number[]) => {
            await appBridge.addAssetIdsToBlockAssetKey(key, assetIds);
        },
        [appBridge],
    );

    return {
        blockAssets,
        addAssetIdsToKey,
        deleteAssetIdsFromKey,
        updateAssetIdsFromKey,
    };
};
