/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type AppBridgeBlock, type Asset, useBlockAssets } from '@frontify/app-bridge';
import { type ReactNode, createContext, useContext, useMemo } from 'react';

import { type BlockProps } from '../types';

export const useAttachmentOperations = (attachmentKey: string, blockAssetBundle: ReturnType<typeof useBlockAssets>) => {
    const { blockAssets, addAssetIdsToKey, deleteAssetIdsFromKey, updateAssetIdsFromKey } = blockAssetBundle;
    const attachments = useMemo(() => blockAssets?.[attachmentKey] || [], [blockAssets, attachmentKey]);

    return useMemo(
        () => ({
            onAttachmentsAdd: async (newAssets: Asset[]) => {
                await addAssetIdsToKey(
                    attachmentKey,
                    newAssets.map((asset) => asset.id),
                );
            },
            onAttachmentDelete: async (assetToDelete: Asset) => {
                await deleteAssetIdsFromKey(attachmentKey, [assetToDelete.id]);
            },
            onAttachmentReplace: async (attachmentToReplace: Asset, newAsset: Asset) => {
                const newAssetIds = attachments.map((attachment) =>
                    attachment.id === attachmentToReplace.id ? newAsset.id : attachment.id,
                );

                await updateAssetIdsFromKey(attachmentKey, newAssetIds);
            },
            onAttachmentsSorted: async (assets: Asset[]) => {
                const newAssetIds = assets.map((asset) => asset.id);

                await updateAssetIdsFromKey(attachmentKey, newAssetIds);
            },
            attachments,
        }),
        [attachments, attachmentKey, addAssetIdsToKey, deleteAssetIdsFromKey, updateAssetIdsFromKey],
    );
};

const useAttachmentsContextValue = (
    appBridge: AppBridgeBlock,
    attachmentKey: string,
    blockAssetBundle: ReturnType<typeof useBlockAssets>,
) => {
    const attachmentOperations = useAttachmentOperations(attachmentKey, blockAssetBundle);

    return useMemo(() => ({ ...attachmentOperations, appBridge }), [attachmentOperations, appBridge]);
};

export const useAttachments = (appBridge: AppBridgeBlock, attachmentKey: string) =>
    useAttachmentsContextValue(appBridge, attachmentKey, useBlockAssets(appBridge));

const AttachmentsContext = createContext<ReturnType<typeof useAttachments> | null>(null);
AttachmentsContext.displayName = 'AttachmentsContext';

export const AttachmentsProvider = ({
    appBridge,
    children,
    assetId,
}: {
    appBridge: AppBridgeBlock;
    children: ReactNode;
    assetId: string;
}) => {
    const attachmentContext = useAttachments(appBridge, assetId);

    return <AttachmentsContext.Provider value={attachmentContext}>{children}</AttachmentsContext.Provider>;
};

export const AttachmentOperationsProvider = ({
    blockAssetBundle,
    appBridge,
    children,
    assetId,
}: {
    blockAssetBundle: ReturnType<typeof useBlockAssets>;
    children: ReactNode;
    assetId: string;
    appBridge: AppBridgeBlock;
}) => {
    const attachmentContext = useAttachmentsContextValue(appBridge, assetId, blockAssetBundle);

    return <AttachmentsContext.Provider value={attachmentContext}>{children}</AttachmentsContext.Provider>;
};

export const useAttachmentsContext = () => {
    const context = useContext(AttachmentsContext);

    if (!context) {
        throw new Error(
            "No AttachmentsContext Provided. Component must be wrapped in an 'AttachmentsProvider' or the 'withAttachmentsProvider' HOC",
        );
    }

    return context;
};

/**
 * Block-level HOC for cases when there is only one attachment asset field related to the block.
 * Recommended for most cases.
 * If finer control is required over attachments, use {@link AttachmentsProvider} component.
 */
export const withAttachmentsProvider = <T extends BlockProps>(Component: (props: T) => ReactNode, assetId: string) => {
    const wrappedComponent = (props: T) => (
        <AttachmentsProvider appBridge={props.appBridge} assetId={assetId}>
            <Component {...props} />
        </AttachmentsProvider>
    );

    wrappedComponent.displayName = 'withAttachmentsProvider';

    return wrappedComponent;
};
