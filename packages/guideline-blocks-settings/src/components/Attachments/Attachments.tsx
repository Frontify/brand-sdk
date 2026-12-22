/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    DndContext,
    type DragEndEvent,
    type DragStartEvent,
    KeyboardSensor,
    PointerSensor,
    closestCenter,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import { restrictToParentElement } from '@dnd-kit/modifiers';
import { SortableContext, arrayMove, rectSortingStrategy } from '@dnd-kit/sortable';
import { type Asset, useAssetChooser, useAssetUpload, useEditorState } from '@frontify/app-bridge';
import { Tooltip, Flyout, AssetInput, Flex } from '@frontify/fondue/components';
import { IconArrowCircleUp, IconImageStack } from '@frontify/fondue/icons';
import { useEffect, useState } from 'react';

import { SortableAttachmentItem } from './AttachmentItem';
import { AttachmentsButtonTrigger } from './AttachmentsButtonTrigger';
import { type AttachmentsProps } from './types';

// Shows the loading state while the task runs and clears it again when the task fails.
const runWhileLoading = (setIsLoading: (isLoading: boolean) => void, task: () => void | Promise<void>) => {
    setIsLoading(true);
    new Promise<void>((resolve) => resolve(task())).finally(() => setIsLoading(false)).catch(console.error);
};

export const Attachments = ({
    items = [],
    onDelete,
    onReplaceWithBrowse,
    onReplaceWithUpload,
    onBrowse,
    onUpload,
    onSorted,
    appBridge,
    triggerComponent: TriggerComponent = AttachmentsButtonTrigger,
    isOpen,
    onOpenChange,
}: AttachmentsProps) => {
    const [internalItems, setInternalItems] = useState<Asset[]>(items);
    const [isFlyoutOpenInternal, setIsFlyoutOpenInternal] = useState(false);
    const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor));
    const [draggedAssetId, setDraggedAssetId] = useState<number | undefined>(undefined);
    const [isUploadLoading, setIsUploadLoading] = useState(false);
    const [isBrowseLoading, setIsBrowseLoading] = useState(false);
    const [assetIdsLoading, setAssetIdsLoading] = useState<number[]>([]);
    const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
    const isEditing = useEditorState(appBridge);
    const { openAssetChooser, closeAssetChooser } = useAssetChooser(appBridge);
    const isControllingStateExternally = isOpen !== undefined;
    const isFlyoutOpen = isControllingStateExternally ? isOpen : isFlyoutOpenInternal;

    const draggedItem = internalItems?.find((item) => item.id === draggedAssetId);

    const attachmentCount = items.length;
    const triggerLabel =
        attachmentCount > 0
            ? `Open attachments, ${attachmentCount} ${attachmentCount === 1 ? 'attachment' : 'attachments'}`
            : 'Add attachments';

    const [uploadFile, { results: uploadResults, doneAll }] = useAssetUpload(appBridge, {
        onUploadProgress: () => !isUploadLoading && setIsUploadLoading(true),
        onUploadFail: () => setIsUploadLoading(false),
    });

    const setIsItemLoading = (itemId: number) => (isLoading: boolean) =>
        setAssetIdsLoading((ids) => (isLoading ? [...ids, itemId] : ids.filter((id) => id !== itemId)));

    const handleFlyoutOpenChange = (isOpen: boolean) => {
        const stateSetter = isControllingStateExternally ? onOpenChange : setIsFlyoutOpenInternal;

        stateSetter?.(isOpen);
    };

    useEffect(() => {
        setInternalItems(items);
    }, [items]);

    useEffect(() => {
        if (selectedFiles) {
            setIsUploadLoading(true);
            uploadFile(selectedFiles);
        }
        // oxlint-disable-next-line @eslint-react/exhaustive-deps
    }, [selectedFiles]);

    useEffect(() => {
        if (doneAll) {
            runWhileLoading(setIsUploadLoading, () => onUpload(uploadResults));
        }
        // oxlint-disable-next-line @eslint-react/exhaustive-deps
    }, [doneAll, uploadResults]);

    const onOpenAssetChooser = () => {
        handleFlyoutOpenChange(false);
        openAssetChooser(
            (result: Asset[]) => {
                closeAssetChooser();
                handleFlyoutOpenChange(true);
                runWhileLoading(setIsBrowseLoading, () => onBrowse(result));
            },
            {
                multiSelection: true,
                selectedValueIds: internalItems.map((internalItem) => internalItem.id),
            },
        );
    };

    const onReplaceItemWithBrowse = (toReplace: Asset) => {
        handleFlyoutOpenChange(false);
        openAssetChooser(
            (result: Asset[]) => {
                handleFlyoutOpenChange(true);
                closeAssetChooser();
                runWhileLoading(setIsItemLoading(toReplace.id), () => onReplaceWithBrowse(toReplace, result[0]));
            },
            {
                multiSelection: false,
                selectedValueIds: internalItems.map((internalItem) => internalItem.id),
            },
        );
    };

    const onReplaceItemWithUpload = (toReplace: Asset, uploadedAsset: Asset) => {
        runWhileLoading(setIsItemLoading(toReplace.id), () => onReplaceWithUpload(toReplace, uploadedAsset));
    };

    const handleDragStart = (event: DragStartEvent) => {
        const { active } = event;
        setDraggedAssetId(active.id as number);
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (over && active.id !== over.id && internalItems) {
            const oldIndex = internalItems.findIndex((i) => i.id === active.id);
            const newIndex = internalItems.findIndex((i) => i.id === over.id);
            const sortedItems = arrayMove(internalItems, oldIndex, newIndex);
            setInternalItems(sortedItems);
            onSorted(sortedItems);
        }
        setDraggedAssetId(undefined);
    };

    const autoFocusModifier = {
        onEscapeKeyDown: (event: Event) => {
            event.stopPropagation();
            handleFlyoutOpenChange(false);
        },
    };

    return isEditing || (internalItems?.length ?? 0) > 0 ? (
        <div data-test-id="attachments-flyout-button">
            <Flyout.Root
                open={isFlyoutOpen}
                onOpenChange={(isOpen) => handleFlyoutOpenChange(draggedItem ? true : isOpen)}
            >
                <Tooltip.Root enterDelay={500}>
                    <Tooltip.Trigger asChild>
                        <Flyout.Trigger asChild data-test-id="attachments-button-trigger">
                            <TriggerComponent isFlyoutOpen={isFlyoutOpen} aria-label={triggerLabel}>
                                <div aria-hidden="true">{attachmentCount > 0 ? attachmentCount : 'Add'}</div>
                            </TriggerComponent>
                        </Flyout.Trigger>
                    </Tooltip.Trigger>
                    <Flyout.Content side="bottom" align="end" width="300px" {...autoFocusModifier}>
                        <div className="tw-w-full" data-test-id="attachments-flyout-content">
                            {internalItems.length > 0 && (
                                <DndContext
                                    sensors={sensors}
                                    collisionDetection={closestCenter}
                                    onDragStart={handleDragStart}
                                    onDragEnd={handleDragEnd}
                                    modifiers={[restrictToParentElement]}
                                >
                                    <SortableContext items={internalItems} strategy={rectSortingStrategy}>
                                        <div className="tw-border-b tw-border-b-line-mid tw-relative">
                                            {internalItems.map((item) => (
                                                <SortableAttachmentItem
                                                    appBridge={appBridge}
                                                    isEditing={isEditing}
                                                    isLoading={assetIdsLoading.includes(item.id)}
                                                    key={item.id}
                                                    item={item}
                                                    onDelete={() => onDelete(item)}
                                                    onReplaceWithBrowse={() => onReplaceItemWithBrowse(item)}
                                                    onReplaceWithUpload={(uploadedAsset: Asset) =>
                                                        onReplaceItemWithUpload(item, uploadedAsset)
                                                    }
                                                    onDownload={() =>
                                                        appBridge.dispatch({
                                                            name: 'downloadAsset',
                                                            payload: item,
                                                        })
                                                    }
                                                />
                                            ))}
                                        </div>
                                    </SortableContext>
                                </DndContext>
                            )}
                            {isEditing && (
                                <div className="tw-px-5 tw-py-3" data-test-id="asset-input-placeholder">
                                    <div className="tw-font-primary tw-font-medium tw-text-primary tw-text-small tw-my-4">
                                        Add attachments
                                    </div>
                                    {isUploadLoading || isBrowseLoading ? (
                                        <AssetInput.Root orientation="horizontal">
                                            <AssetInput.Preview>
                                                <AssetInput.PreviewLoading />
                                            </AssetInput.Preview>
                                            <AssetInput.Title>Asset</AssetInput.Title>
                                            <AssetInput.Metadata>
                                                <AssetInput.MetadataItem>
                                                    <Flex align="center" gap={0.5}>
                                                        {isBrowseLoading ? (
                                                            <IconImageStack size={16} />
                                                        ) : (
                                                            <IconArrowCircleUp size={16} />
                                                        )}
                                                        {isBrowseLoading ? 'Loading' : 'Uploading'}
                                                    </Flex>
                                                </AssetInput.MetadataItem>
                                            </AssetInput.Metadata>
                                        </AssetInput.Root>
                                    ) : (
                                        <AssetInput.Placeholder>
                                            <AssetInput.UploadInput
                                                allowMultiple
                                                onSelect={(event) => setSelectedFiles(event.target.files)}
                                            />
                                            <AssetInput.BrowseInput onBrowse={onOpenAssetChooser} />
                                        </AssetInput.Placeholder>
                                    )}
                                </div>
                            )}
                        </div>
                    </Flyout.Content>
                    <Tooltip.Content side="top">Attachments</Tooltip.Content>
                </Tooltip.Root>
            </Flyout.Root>
        </div>
    ) : null;
};
