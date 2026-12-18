/* (c) Copyright Frontify Ltd., all rights reserved. */

import { cleanup, render, renderHook } from '@testing-library/react';
import sinon from 'sinon';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { type AppBridgeBlock } from '../AppBridgeBlock';
import { emitAppBridgeBlockStubEvent, getAppBridgeBlockStub } from '../tests/AppBridgeBlockStub';
import { AssetDummy } from '../tests/AssetDummy';
import { withAppBridgeBlockStubs } from '../tests/withAppBridgeBlockStubs';
import { type Asset } from '../types/Asset';

import { useAssetChooser } from './useAssetChooser';

const OPEN_ASSET_CHOOSER_BUTTON_ID = 'open-asset-chooser';
const CLOSE_ASSET_CHOOSER_BUTTON_ID = 'close-asset-chooser';

const AssetChooserDummy = ({
    appBridge,
    onAssetChosen,
}: {
    appBridge: AppBridgeBlock;
    onAssetChosen?: (selectedAssets: Asset[]) => void;
}) => {
    const { openAssetChooser, closeAssetChooser } = useAssetChooser(appBridge);

    return (
        <>
            <button
                data-test-id={OPEN_ASSET_CHOOSER_BUTTON_ID}
                onClick={() => openAssetChooser(onAssetChosen ?? (() => null), {})}
                type="button"
            />
            <button data-test-id={CLOSE_ASSET_CHOOSER_BUTTON_ID} onClick={() => closeAssetChooser()} type="button" />
        </>
    );
};

describe('useAssetChooser hook', () => {
    afterEach(() => {
        cleanup();
    });

    it('should open the asset chooser', () => {
        const [BlockWithStubs, appBridge] = withAppBridgeBlockStubs(AssetChooserDummy);
        const { getByTestId } = render(<BlockWithStubs />);
        const openAssetChooserButton = getByTestId(OPEN_ASSET_CHOOSER_BUTTON_ID) as HTMLButtonElement;
        openAssetChooserButton.click();
        expect(appBridge.dispatch.calledWith(sinon.match.has('name', 'openAssetChooser'))).toBe(true);
    });

    it('should close the asset chooser', () => {
        const [BlockWithStubs, appBridge] = withAppBridgeBlockStubs(AssetChooserDummy);
        const { getByTestId } = render(<BlockWithStubs />);
        const closeAssetChooserButton = getByTestId(CLOSE_ASSET_CHOOSER_BUTTON_ID) as HTMLButtonElement;
        closeAssetChooserButton.click();
        expect(appBridge.dispatch.calledWith(sinon.match.has('name', 'closeAssetChooser'))).toBe(true);
    });

    it('should call the onAssetChosen callback when an asset is chosen', () => {
        const [BlockWithStubs] = withAppBridgeBlockStubs(AssetChooserDummy);
        const onAssetChosen = sinon.spy();
        const { getByTestId } = render(<BlockWithStubs onAssetChosen={onAssetChosen} />);
        const openAssetChooserButton = getByTestId(OPEN_ASSET_CHOOSER_BUTTON_ID) as HTMLButtonElement;
        openAssetChooserButton.click();
        expect(onAssetChosen.calledWith([AssetDummy.with(123)])).toBe(true);
    });

    it('should unsubscribe if asset chooser gets opened and closed', () => {
        const unsubscribeSpy = sinon.spy();
        const [BlockWithStubs] = withAppBridgeBlockStubs(AssetChooserDummy, { unsubscribe: unsubscribeSpy });
        const { getByTestId } = render(<BlockWithStubs />);
        const openTemplateChooserButton = getByTestId(OPEN_ASSET_CHOOSER_BUTTON_ID) as HTMLButtonElement;
        openTemplateChooserButton.click();
        const closeTemplateChooserButton = getByTestId(CLOSE_ASSET_CHOOSER_BUTTON_ID) as HTMLButtonElement;
        closeTemplateChooserButton.click();
        expect(unsubscribeSpy.calledOnce).toBe(true);
    });

    it('should only call the callback of the latest open when the chooser was dismissed and opened again', () => {
        const appBridge = getAppBridgeBlockStub({ emitChosenEventsOnSubscribe: false });
        const { result } = renderHook(() => useAssetChooser(appBridge));
        const dismissedCallback = vi.fn();
        const latestCallback = vi.fn();

        result.current.openAssetChooser(dismissedCallback, {});
        result.current.openAssetChooser(latestCallback, {});
        emitAppBridgeBlockStubEvent(appBridge, 'assetsChosen', { assets: [AssetDummy.with(5)] });

        expect(dismissedCallback).not.toHaveBeenCalled();
        expect(latestCallback).toHaveBeenCalledWith([AssetDummy.with(5)]);
    });
});
