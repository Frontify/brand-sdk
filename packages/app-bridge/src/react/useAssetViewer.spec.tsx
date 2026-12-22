/* (c) Copyright Frontify Ltd., all rights reserved. */

import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AssetDummy, getAppBridgeBlockStub } from '../tests';

import { useAssetViewer } from './useAssetViewer';

describe('useAssetViewer', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        cleanup();
    });

    const loadUseAssetViewer = () => {
        const asset = AssetDummy.with(1);
        const appBridgeStub = getAppBridgeBlockStub({
            blockId: 123,
            blockAssets: { key: [AssetDummy.with(1)] },
        });

        const { result, rerender } = renderHook(() => useAssetViewer(appBridgeStub));
        return { result, rerender, appBridgeStub, asset };
    };

    it('should open the asset viewer', async () => {
        const { result, appBridgeStub, asset } = loadUseAssetViewer();
        result.current.open(asset);

        await waitFor(() => {
            expect(
                appBridgeStub.dispatch.calledOnceWithExactly({
                    name: 'openAssetViewer',
                    payload: { token: asset.token, isDownloadable: undefined },
                }),
            ).toBe(true);
        });
    });

    it('should log the error when the asset viewer fails to open', async () => {
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
        const error = new Error('Unsuccessful dispatch');
        const { result, appBridgeStub, asset } = loadUseAssetViewer();
        appBridgeStub.dispatch.rejects(error);

        result.current.open(asset);

        await waitFor(() => {
            expect(consoleError).toHaveBeenCalledExactlyOnceWith(error);
        });
    });

    it('should keep the same open function across re-renders', () => {
        const { result, rerender } = loadUseAssetViewer();
        const { open } = result.current;

        rerender();

        expect(result.current.open).toBe(open);
    });
});
