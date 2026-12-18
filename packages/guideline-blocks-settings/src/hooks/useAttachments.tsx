/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type AppBridgeBlock, type Asset, useBlockAssets } from '@frontify/app-bridge';
import { type ReactNode, createContext, useCallback, useContext, useMemo } from 'react';

import { type BlockProps } from '../types';

export const useAttachmentOperations = (attachmentKey: string, blockAssetBundle: ReturnType<typeof useBlockAssets>) => {
    const { blockAssets, addAssetIdsToKey, deleteAssetIdsFromKey, updateAssetIdsFromKey } = blockAssetBundle;
    const attachments = useMemo(() => blockAssets?.[attachmentKey] || [], [blockAssets, attachmentKey]);

    const onAttachmentsAdd = useCallback(
        async (newAssets: Asset[]) => {
            await addAssetIdsToKey(
                attachmentKey,
                newAssets.map((asset) => asset.id),
            );
        },
        [addAssetIdsToKey, attachmentKey],
    );

    const onAttachmentDelete = useCallback(
        async (assetToDelete: Asset) => {
            await deleteAssetIdsFromKey(attachmentKey, [assetToDelete.id]);
        },
        [deleteAssetIdsFromKey, attachmentKey],
    );

    const onAttachmentReplace = useCallback(
        async (attachmentToReplace: Asset, newAsset: Asset) => {
            const newAssetIds = attachments.map((attachment) =>
                attachment.id === attachmentToReplace.id ? newAsset.id : attachment.id,
            );

            await updateAssetIdsFromKey(attachmentKey, newAssetIds);
        },
        [attachments, updateAssetIdsFromKey, attachmentKey],
    );

    const onAttachmentsSorted = useCallback(
        async (assets: Asset[]) => {
            const newAssetIds = assets.map((asset) => asset.id);

            await updateAssetIdsFromKey(attachmentKey, newAssetIds);
        },
        [updateAssetIdsFromKey, attachmentKey],
    );

    return useMemo(
        () => ({
            onAttachmentsAdd,
            onAttachmentDelete,
            onAttachmentReplace,
            onAttachmentsSorted,
            attachments,
        }),
        [onAttachmentsAdd, onAttachmentDelete, onAttachmentReplace, onAttachmentsSorted, attachments],
    );
};

export const useAttachments = (appBridge: AppBridgeBlock, attachmentKey: string) => {
    const { onAttachmentsAdd, onAttachmentDelete, onAttachmentReplace, onAttachmentsSorted, attachments } =
        useAttachmentOperations(attachmentKey, useBlockAssets(appBridge));

    return {
        onAttachmentsAdd,
        onAttachmentDelete,
        onAttachmentReplace,
        onAttachmentsSorted,
        attachments,
        appBridge,
    };
};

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
    const attachmentOperations = useAttachmentOperations(assetId, blockAssetBundle);
    const attachmentContext = useMemo(
        () => ({ ...attachmentOperations, appBridge }),
        [attachmentOperations, appBridge],
    );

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
