/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it, vi } from 'vitest';

import { type AppBridgeBlock } from '../AppBridgeBlock';
import { createAssets, getLinkDestinations } from '../registries';

import { emitAppBridgeBlockStubEvent, getAppBridgeBlockStub } from './AppBridgeBlockStub';
import { AssetDummy } from './AssetDummy';
import { TemplateDummy } from './TemplateDummy';
import { TemplateLegacyDummy } from './TemplateLegacyDummy';

describe('getAppBridgeBlockStub', () => {
    it('should call chosen event callbacks with a dummy selection on subscribe by default', () => {
        const appBridge = getAppBridgeBlockStub();
        const onAssetsChosen = vi.fn();
        const onTemplateChosen = vi.fn();
        const onLinkChosen = vi.fn();

        appBridge.subscribe('assetsChosen', onAssetsChosen);
        appBridge.subscribe('templateChosen', onTemplateChosen);
        appBridge.subscribe('linkChosen', onLinkChosen);

        expect(onAssetsChosen).toHaveBeenCalledWith({ assets: [expect.objectContaining({ id: 123 })] });
        expect(onTemplateChosen).toHaveBeenCalledWith({ template: TemplateLegacyDummy.with(234) });
        expect(onLinkChosen).toHaveBeenCalledWith({ url: 'https://example.com' });
    });

    it('should not call chosen event callbacks on subscribe when emitChosenEventsOnSubscribe is false', () => {
        const appBridge = getAppBridgeBlockStub({ emitChosenEventsOnSubscribe: false });
        const onAssetsChosen = vi.fn();
        const onTemplateChosen = vi.fn();
        const onLinkChosen = vi.fn();

        appBridge.subscribe('assetsChosen', onAssetsChosen);
        appBridge.subscribe('templateChosen', onTemplateChosen);
        appBridge.subscribe('linkChosen', onLinkChosen);

        expect(onAssetsChosen).not.toHaveBeenCalled();
        expect(onTemplateChosen).not.toHaveBeenCalled();
        expect(onLinkChosen).not.toHaveBeenCalled();
    });

    it('should send an emitted event only to callbacks that are still subscribed to it', () => {
        const appBridge = getAppBridgeBlockStub({ emitChosenEventsOnSubscribe: false });
        const unsubscribedCallback = vi.fn();
        const subscribedCallback = vi.fn();
        const otherEventCallback = vi.fn();

        const unsubscribe = appBridge.subscribe('assetsChosen', unsubscribedCallback);
        appBridge.subscribe('assetsChosen', subscribedCallback);
        appBridge.subscribe('templateChosen', otherEventCallback);
        unsubscribe();

        emitAppBridgeBlockStubEvent(appBridge, 'assetsChosen', { assets: [AssetDummy.with(5)] });

        expect(unsubscribedCallback).not.toHaveBeenCalled();
        expect(subscribedCallback).toHaveBeenCalledWith({ assets: [expect.objectContaining({ id: 5 })] });
        expect(otherEventCallback).not.toHaveBeenCalled();
    });

    it('should still send an event to later subscribers when a callback unsubscribes while it is sent', () => {
        const appBridge = getAppBridgeBlockStub({ emitChosenEventsOnSubscribe: false });
        const laterCallback = vi.fn();

        const unsubscribe = appBridge.subscribe('assetsChosen', () => unsubscribe());
        appBridge.subscribe('assetsChosen', laterCallback);
        emitAppBridgeBlockStubEvent(appBridge, 'assetsChosen', { assets: [AssetDummy.with(5)] });

        expect(laterCallback).toHaveBeenCalledOnce();
    });

    it('should call the unsubscribe option when a subscription ends', () => {
        const unsubscribeSpy = vi.fn();
        const appBridge = getAppBridgeBlockStub({ unsubscribe: unsubscribeSpy, emitChosenEventsOnSubscribe: false });

        const unsubscribe = appBridge.subscribe('assetsChosen', vi.fn());
        unsubscribe();

        expect(unsubscribeSpy).toHaveBeenCalledOnce();
    });

    it('should answer the projectId context from the projectId option', () => {
        const appBridge = getAppBridgeBlockStub({ projectId: 42 });

        expect(appBridge.context('projectId').get()).toBe(42);
    });

    it('should answer the translationLanguage context from the translationLanguage option', () => {
        const appBridge = getAppBridgeBlockStub({ translationLanguage: 'de' });

        expect(appBridge.context('translationLanguage').get()).toBe('de');
    });

    it('should answer an empty translationLanguage context by default', () => {
        const appBridge = getAppBridgeBlockStub();

        expect(appBridge.context('translationLanguage').get()).toBe('');
    });

    it('should answer the settings context from the blockSettings option', () => {
        const appBridge = getAppBridgeBlockStub({ blockSettings: { color: 'red' } });

        expect(appBridge.context('settings').get()).toEqual({ color: 'red' });
    });

    it('should merge updated block settings into the settings context and notify its subscribers', async () => {
        const blockSettings = { color: 'red', layout: { columns: 2, gap: 8 } };
        const appBridge = getAppBridgeBlockStub({ blockSettings });
        const onSettingsChanged = vi.fn();
        appBridge.context('settings').subscribe(onSettingsChanged);

        await appBridge.updateBlockSettings({ layout: { columns: 3 } });

        const expectedSettings = { color: 'red', layout: { columns: 3, gap: 8 } };
        expect(appBridge.context('settings').get()).toEqual(expectedSettings);
        expect(onSettingsChanged).toHaveBeenCalledWith(expectedSettings);
        expect(blockSettings).toEqual({ color: 'red', layout: { columns: 2, gap: 8 } });
    });

    it('should not notify a settings subscriber after it unsubscribes', async () => {
        const appBridge = getAppBridgeBlockStub();
        const onSettingsChanged = vi.fn();
        const unsubscribe = appBridge.context('settings').subscribe(onSettingsChanged);
        unsubscribe();

        await appBridge.updateBlockSettings({ color: 'blue' });

        expect(onSettingsChanged).not.toHaveBeenCalled();
    });

    it('should answer the templates context from the blockTemplates option', () => {
        const appBridge = getAppBridgeBlockStub({ blockTemplates: { templates: [TemplateDummy.with(1)] } });

        expect(appBridge.context('templates').get()).toEqual({ templates: [TemplateDummy.with(1)] });
    });

    it('should update the templates context and notify its subscribers when template ids are added or deleted', async () => {
        const appBridge = getAppBridgeBlockStub({
            blockTemplates: { templates: [TemplateDummy.with(1), TemplateDummy.with(2)] },
        });
        const onTemplatesChanged = vi.fn();
        appBridge.context('templates').subscribe(onTemplatesChanged);

        await appBridge.addTemplateIdsToBlockTemplateKey('templates', [3]);
        await appBridge.deleteTemplateIdsFromBlockTemplateKey('templates', [1]);

        const expectedTemplates = { templates: [TemplateDummy.with(2), TemplateDummy.with(3)] };
        expect(appBridge.context('templates').get()).toEqual(expectedTemplates);
        expect(onTemplatesChanged).toHaveBeenCalledTimes(2);
        expect(onTemplatesChanged).toHaveBeenLastCalledWith(expectedTemplates);
    });

    it('should not notify a templates subscriber after it unsubscribes', async () => {
        const appBridge = getAppBridgeBlockStub({ blockTemplates: { templates: [] } });
        const onTemplatesChanged = vi.fn();
        const unsubscribe = appBridge.context('templates').subscribe(onTemplatesChanged);
        unsubscribe();

        await appBridge.addTemplateIdsToBlockTemplateKey('templates', [3]);

        expect(onTemplatesChanged).not.toHaveBeenCalled();
    });

    it('should answer createAssets with one dummy asset per file', async () => {
        const appBridge = getAppBridgeBlockStub();
        const files = [new File(['abc'], 'first.png'), new File(['defgh'], 'second.pdf')];

        const { assets, failures } = await appBridge.api(createAssets({ files }));

        expect(assets).toHaveLength(2);
        expect(assets.map(({ fileName, fileSize }) => ({ fileName, fileSize }))).toEqual([
            { fileName: 'first.png', fileSize: 3 },
            { fileName: 'second.pdf', fileSize: 5 },
        ]);
        expect(failures).toEqual([]);
    });

    it('should report the progress and each created asset while answering createAssets', async () => {
        const appBridge = getAppBridgeBlockStub();
        const files = [new File(['abc'], 'first.png'), new File(['defgh'], 'second.pdf')];
        const onProgress = vi.fn();
        const onFileProgress = vi.fn();
        const onFileDone = vi.fn();

        const { assets } = await appBridge.api(createAssets({ files, onProgress, onFileProgress, onFileDone }));

        expect(onProgress.mock.calls).toEqual([[{ loaded: 3, total: 8 }], [{ loaded: 8, total: 8 }]]);
        expect(onFileProgress.mock.calls).toEqual([
            [{ file: files[0], index: 0, loaded: 3, total: 3 }],
            [{ file: files[1], index: 1, loaded: 5, total: 5 }],
        ]);
        expect(onFileDone.mock.calls).toEqual([
            [{ file: files[0], index: 0, asset: assets[0] }],
            [{ file: files[1], index: 1, asset: assets[1] }],
        ]);
    });

    it('should throw when emitting an event on an app bridge that is not a stub', () => {
        expect(() =>
            emitAppBridgeBlockStubEvent({} as AppBridgeBlock, 'assetsChosen', { assets: [AssetDummy.with(5)] }),
        ).toThrow();
    });

    it('should resolve createAssetBulkDownload with a dummy download url', async () => {
        const appBridge = getAppBridgeBlockStub();

        const response = await appBridge.api({
            name: 'createAssetBulkDownload',
            payload: { blockAssets: { images: [AssetDummy.with(1)] } },
        });

        expect(response).toStrictEqual({ downloadUrl: 'https://example.com/bulk-download.zip' });
    });

    it('should resolve getLinkDestinations with the destinations whose title matches the query', async () => {
        const appBridge = getAppBridgeBlockStub();

        const response = await appBridge.api(getLinkDestinations({ query: 'brand' }));
        const paddedResponse = await appBridge.api(getLinkDestinations({ query: '  brand ' }));

        expect(response.map(({ title }) => title)).toStrictEqual(['Brand Guidelines', 'Brand Colors']);
        expect(paddedResponse.map(({ title }) => title)).toStrictEqual(['Brand Guidelines', 'Brand Colors']);
    });

    it('should resolve getLinkDestinations with an empty list for an empty or whitespace-only query', async () => {
        const appBridge = getAppBridgeBlockStub();

        const emptyResponse = await appBridge.api(getLinkDestinations({ query: '' }));
        const whitespaceResponse = await appBridge.api(getLinkDestinations({ query: '   ' }));

        expect(emptyResponse).toStrictEqual([]);
        expect(whitespaceResponse).toStrictEqual([]);
    });
});
