/* (c) Copyright Frontify Ltd., all rights reserved. */

import sinon from 'sinon';

import { type EventCallbackParameter } from '../AppBridge';
import { type AppBridgeBlock, type BlockEvent } from '../AppBridgeBlock';
import { type LinkDestination, type Template, type TemplateLegacy, type User } from '../types';
import { type Asset } from '../types/Asset';
import { type PrivacySettings } from '../types/PrivacySettings';
import { mergeDeep } from '../utilities/object';

import { AssetDummy } from './AssetDummy';
import { BulkDownloadDummy } from './BulkDownloadDummy';
import { TemplateDummy } from './TemplateDummy';
import { TemplateLegacyDummy } from './TemplateLegacyDummy';
import { UserDummy } from './UserDummy';

const BLOCK_ID = 3452;
const SECTION_ID = 2341;
const USER_ID = 4561;
const PROJECT_ID = 345214;
const LINK_DESTINATIONS: LinkDestination[] = [
    { id: '1', title: 'Brand Guidelines', permanentLink: 'https://example.com/document/1' },
    { id: '2', title: 'Brand Colors', permanentLink: 'https://example.com/document/1#/colors' },
    { id: '3', title: 'Logo Usage', permanentLink: 'https://example.com/document/1#/logo-usage' },
];

type ChosenEventName = 'assetsChosen' | 'linkChosen' | 'templateChosen';

type StubSubscription = { callback: (payload: unknown) => void };

const stubSubscriptions = new WeakMap<AppBridgeBlock, Map<string, Set<StubSubscription>>>();

export type getAppBridgeBlockStubProps = {
    blockSettings?: Record<string, unknown>;
    blockAssets?: Record<string, Asset[]>;
    editorState?: boolean;
    blockId?: number;
    sectionId?: number;
    projectId?: number;
    isNewlyInserted?: boolean;
    isAuthenticated?: boolean;
    user?: User;
    translationLanguage?: string;
    privacySettings?: PrivacySettings;
    blockTemplates?: Record<string, Template[]>;
    unsubscribe?: () => void;
    emitChosenEventsOnSubscribe?: boolean;
};

export const getAppBridgeBlockStub = ({
    blockSettings = {},
    blockAssets = {},
    editorState = false,
    blockId = BLOCK_ID,
    sectionId = SECTION_ID,
    projectId = PROJECT_ID,
    isNewlyInserted = false,
    isAuthenticated = true,
    user = UserDummy.with(USER_ID),
    translationLanguage = '',
    privacySettings = {
        assetViewerEnabled: false,
        assetDownloadEnabled: false,
    },
    blockTemplates = {},
    unsubscribe = () => null,
    emitChosenEventsOnSubscribe = true,
}: getAppBridgeBlockStubProps = {}): sinon.SinonStubbedInstance<AppBridgeBlock> => {
    const deletedAssetIds: Record<string, number[]> = {};
    const addedAssetIds: Record<string, number[]> = {};
    const deletedTemplateIds: Record<string, number[]> = {};
    const addedTemplateIds: Record<string, number[]> = {};

    const contextAssetsSubscribers: Set<(nextAssets: Record<string, Asset[]>) => void> = new Set();
    let contextAssets = blockAssets;

    const contextTemplatesSubscribers: Set<(nextTemplates: Record<string, Template[]>) => void> = new Set();
    let contextTemplates = blockTemplates;

    const contextSettingsSubscribers: Set<(nextSettings: Record<string, unknown>) => void> = new Set();
    let contextSettings = blockSettings;

    const updateContextSettings = (newSettings: Record<string, unknown>) => {
        contextSettings = mergeDeep(structuredClone(contextSettings), newSettings);
        for (const subscriber of contextSettingsSubscribers) {
            subscriber(contextSettings);
        }
    };

    const computeBlockAssets = (): Record<string, Asset[]> =>
        Object.entries(blockAssets).reduce<Record<string, Asset[]>>((assetsDiff, [key, assets]) => {
            const addedAssetIdsList = addedAssetIds[key] ?? [];
            const deletedAssetIdsList = deletedAssetIds[key] ?? [];
            assetsDiff[key] = [
                ...assets.filter((asset) => !deletedAssetIdsList.includes(asset.id)),
                ...addedAssetIdsList.map((id) => AssetDummy.with(id)),
            ];
            return assetsDiff;
        }, {});

    const updateContextAssets = () => {
        contextAssets = computeBlockAssets();
        for (const subscriber of contextAssetsSubscribers) {
            subscriber(contextAssets);
        }
    };

    const computeBlockTemplates = (): Record<string, Template[]> =>
        Object.entries(blockTemplates).reduce<Record<string, Template[]>>((templatesDiff, [key, templates]) => {
            const addedTemplateIdsList = addedTemplateIds[key] ?? [];
            const deletedTemplateIdsList = deletedTemplateIds[key] ?? [];
            templatesDiff[key] = [
                ...templates.filter((template) => !deletedTemplateIdsList.includes(template.id)),
                ...addedTemplateIdsList.map((id) => TemplateDummy.with(id)),
            ];
            return templatesDiff;
        }, {});

    const updateContextTemplates = () => {
        contextTemplates = computeBlockTemplates();
        for (const subscriber of contextTemplatesSubscribers) {
            subscriber(contextTemplates);
        }
    };

    const subscriptions = new Map<string, Set<StubSubscription>>();

    const appBridgeStub: sinon.SinonStubbedInstance<AppBridgeBlock> = {
        getEditorState: sinon.stub<Parameters<AppBridgeBlock['getEditorState']>>().returns(editorState),
        getBlockSettings: sinon
            .stub<Parameters<AppBridgeBlock['getBlockSettings']>>()
            .callsFake(() => Promise.resolve(contextSettings)),
        updateBlockSettings: sinon
            .stub<Parameters<AppBridgeBlock['updateBlockSettings']>>()
            .callsFake((newSettings) => {
                updateContextSettings(newSettings as Record<string, unknown>);
                return Promise.resolve();
            }),
        getCurrentLoggedUser: sinon.stub<Parameters<AppBridgeBlock['getCurrentLoggedUser']>>().resolves(user),
        getAssetById: sinon
            .stub<Parameters<AppBridgeBlock['getAssetById']>>()
            .callsFake((assetId) => Promise.resolve(AssetDummy.with(assetId))),
        getBlockAssets: sinon
            .stub<Parameters<AppBridgeBlock['getBlockAssets']>>()
            .callsFake(() => computeBlockAssets()),
        addAssetIdsToBlockAssetKey: sinon
            .stub<Parameters<AppBridgeBlock['addAssetIdsToBlockAssetKey']>>()
            .callsFake((key, assetsIds) => {
                addedAssetIds[key] = [...(addedAssetIds[key] ?? []), ...assetsIds];
                updateContextAssets();
            }),
        deleteAssetIdsFromBlockAssetKey: sinon
            .stub<Parameters<AppBridgeBlock['deleteAssetIdsFromBlockAssetKey']>>()
            .callsFake((key, assetIds) => {
                deletedAssetIds[key] = [...(deletedAssetIds[key] ?? []), ...assetIds];
                updateContextAssets();
            }),
        getBlockTemplates: sinon
            .stub<Parameters<AppBridgeBlock['getBlockTemplates']>>()
            .callsFake(() => computeBlockTemplates()),
        addTemplateIdsToBlockTemplateKey: sinon
            .stub<Parameters<AppBridgeBlock['addTemplateIdsToBlockTemplateKey']>>()
            .callsFake((key, templateIds) => {
                addedTemplateIds[key] = [...(addedTemplateIds[key] ?? []), ...templateIds];
                updateContextTemplates();
            }),
        deleteTemplateIdsFromBlockTemplateKey: sinon
            .stub<Parameters<AppBridgeBlock['deleteTemplateIdsFromBlockTemplateKey']>>()
            .callsFake((key, templateIds) => {
                deletedTemplateIds[key] = [...(deletedTemplateIds[key] ?? []), ...templateIds];
                updateContextTemplates();
            }),
        getBulkDownloadBySignature: sinon
            .stub<Parameters<AppBridgeBlock['getBulkDownloadBySignature']>>()
            .resolves(BulkDownloadDummy.default()),
        getBulkDownloadByToken: sinon
            .stub<Parameters<AppBridgeBlock['getBulkDownloadByToken']>>()
            .resolves(BulkDownloadDummy.default()),
        getPrivacySettings: sinon.stub<Parameters<AppBridgeBlock['getPrivacySettings']>>().returns(privacySettings),
        api: sinon.stub<Parameters<AppBridgeBlock['api']>>().callsFake((args) => {
            switch (args.name) {
                case 'createAssetBulkDownload': {
                    return Promise.resolve({ downloadUrl: 'https://example.com/bulk-download.zip' });
                }
                case 'createAssets': {
                    const { files, onProgress, onFileProgress, onFileDone } = args.payload;
                    const total = files.reduce((size, file) => size + file.size, 0);
                    let loaded = 0;

                    const assets = files.map((file, index) => {
                        loaded += file.size;
                        onFileProgress?.({ file, index, loaded: file.size, total: file.size });
                        onProgress?.({ loaded, total });

                        const asset = { ...AssetDummy.with(index + 1), fileName: file.name, fileSize: file.size };
                        onFileDone?.({ file, index, asset });
                        return asset;
                    });

                    return Promise.resolve({ assets, failures: [] });
                }
                case 'getAssetBulkDownloadToken': {
                    return { assetBulkDownloadToken: 'token' };
                }
                case 'getLinkDestinations': {
                    const query = args.payload.query.trim().toLowerCase();
                    if (query === '') {
                        return Promise.resolve([]);
                    }

                    return Promise.resolve(
                        LINK_DESTINATIONS.filter(({ title }) => title.toLowerCase().includes(query)).map(
                            (destination) => ({ ...destination }),
                        ),
                    );
                }
                case 'setAssetIdsByBlockAssetKey': {
                    blockAssets[args.payload.key] = args.payload.assetIds.map((id) => AssetDummy.with(id));
                    updateContextAssets();
                    return Promise.resolve();
                }
            }

            throw new Error('Method is not stubbed');
        }),

        context: sinon.stub<Parameters<AppBridgeBlock['context']>>().callsFake((args) => {
            if (args === undefined) {
                return {
                    get: () => [blockId, sectionId, isAuthenticated],
                };
            } else {
                switch (args) {
                    case 'blockId':
                        return {
                            get: () => blockId,
                        };
                    case 'sectionId':
                        return {
                            get: () => sectionId,
                        };

                    case 'isAuthenticated':
                        return {
                            get: () => isAuthenticated,
                        };
                    case 'isNewlyInserted':
                        return {
                            get: () => isNewlyInserted,
                        };
                    case 'isEditing':
                        return {
                            get: () => editorState,
                            subscribe: () => () => {},
                        };
                    case 'privacySettings':
                        return {
                            get: () => privacySettings,
                            subscribe: () => () => {},
                        };
                    case 'projectId':
                        return {
                            get: () => projectId,
                        };
                    case 'translationLanguage':
                        return {
                            get: () => translationLanguage,
                        };
                    case 'settings':
                        return {
                            get: () => contextSettings,
                            subscribe: (callback: (nextSettings: Record<string, unknown>) => void) => {
                                contextSettingsSubscribers.add(callback);
                                return () => {
                                    contextSettingsSubscribers.delete(callback);
                                };
                            },
                        };
                    case 'assets':
                        return {
                            get: () => contextAssets,
                            subscribe: (callback: (nextAssets: Record<string, Asset[]>) => void) => {
                                contextAssetsSubscribers.add(callback);
                                return () => {
                                    contextAssetsSubscribers.delete(callback);
                                };
                            },
                        };
                    case 'templates':
                        return {
                            get: () => contextTemplates,
                            subscribe: (callback: (nextTemplates: Record<string, Template[]>) => void) => {
                                contextTemplatesSubscribers.add(callback);
                                return () => {
                                    contextTemplatesSubscribers.delete(callback);
                                };
                            },
                        };
                    default:
                        return {
                            get: () => {
                                throw new Error(`Unknown context key: ${args}`);
                            },
                        };
                }
            }
        }),

        subscribe: sinon.stub<Parameters<AppBridgeBlock['subscribe']>>().callsFake((eventName, callback) => {
            const subscription: StubSubscription = { callback: callback as StubSubscription['callback'] };
            const eventSubscriptions = subscriptions.get(eventName) ?? new Set<StubSubscription>();
            eventSubscriptions.add(subscription);
            subscriptions.set(eventName, eventSubscriptions);

            if (emitChosenEventsOnSubscribe) {
                if (eventName === 'assetsChosen') {
                    (callback as EventCallbackParameter<'assetsChosen', BlockEvent>)({
                        assets: [AssetDummy.with(123)],
                    });
                } else if (eventName === 'templateChosen') {
                    (callback as EventCallbackParameter<'templateChosen', BlockEvent>)({
                        template: TemplateLegacyDummy.with(234),
                    });
                } else if (eventName === 'linkChosen') {
                    (callback as EventCallbackParameter<'linkChosen', BlockEvent>)({ url: 'https://example.com' });
                }
            }

            return () => {
                eventSubscriptions.delete(subscription);
                unsubscribe();
            };
        }),

        // TODO: Stub the following methods
        getTemplateById: sinon.stub<Parameters<AppBridgeBlock['getTemplateById']>>().resolves({} as TemplateLegacy),
        state: sinon.stub<Parameters<AppBridgeBlock['state']>>().resolves(),
        dispatch: sinon.stub<Parameters<AppBridgeBlock['dispatch']>>().resolves(),
    };

    stubSubscriptions.set(appBridgeStub, subscriptions);

    return appBridgeStub;
};

export const emitAppBridgeBlockStubEvent = <EventName extends ChosenEventName>(
    appBridge: AppBridgeBlock,
    eventName: EventName,
    payload: Parameters<EventCallbackParameter<EventName, BlockEvent>>[0],
) => {
    const subscriptions = stubSubscriptions.get(appBridge);
    if (!subscriptions) {
        throw new Error('emitAppBridgeBlockStubEvent only works with an app bridge from getAppBridgeBlockStub.');
    }

    for (const { callback } of subscriptions.get(eventName) ?? []) {
        callback(payload);
    }
};
