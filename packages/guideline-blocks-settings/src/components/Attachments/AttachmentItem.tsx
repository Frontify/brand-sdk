/* (c) Copyright Frontify Ltd., all rights reserved. */

import { useSortable } from '@dnd-kit/sortable';
import { type Asset, useAssetUpload, useFileInput } from '@frontify/app-bridge';
import { LoadingCircle, Dropdown, Button } from '@frontify/fondue/components';
import {
    IconArrowCircleUp,
    IconImageStack,
    IconPen,
    IconTrashBin,
    IconDocument,
    IconImage,
    IconPlayFrame,
    IconMusicNote,
    IconGrabHandle,
} from '@frontify/fondue/icons';
import { forwardRef, useEffect, useState } from 'react';

import { joinClassNames } from '../../utilities';

import { type AttachmentItemProps, type SortableAttachmentItemProps } from './types';

const getDecorator = (type: string) => {
    if (type === 'IMAGE') {
        return <IconImage size="24" />;
    } else if (type === 'VIDEO') {
        return <IconPlayFrame size="24" />;
    } else if (type === 'AUDIO') {
        return <IconMusicNote size="24" />;
    } else {
        return <IconDocument size="24" />;
    }
};

export const AttachmentItem = forwardRef<HTMLButtonElement, AttachmentItemProps>(
    (
        {
            appBridge,
            item,
            isEditing,
            draggableProps,
            transformStyle,
            isDragging,
            isOverlay,
            isLoading,
            onDelete,
            onReplaceWithBrowse,
            onReplaceWithUpload,
            onDownload,
        },
        ref,
    ) => {
        const [selectedAsset, setSelectedAsset] = useState<Asset | undefined>();
        const [openFileDialog, { selectedFiles }] = useFileInput({ multiple: true, accept: 'image/*' });
        const [failedFiles, setFailedFiles] = useState<FileList | null>(null);
        const [uploadFile, { results: uploadResults, doneAll }] = useAssetUpload(appBridge, {
            onUploadFail: () => setFailedFiles(selectedFiles),
        });

        useEffect(() => {
            if (selectedFiles) {
                uploadFile(selectedFiles[0]);
            }
            // oxlint-disable-next-line @eslint-react/exhaustive-deps
        }, [selectedFiles]);

        useEffect(() => {
            if (doneAll) {
                onReplaceWithUpload(uploadResults[0]);
            }
            // oxlint-disable-next-line @eslint-react/exhaustive-deps
        }, [doneAll, uploadResults]);

        const showLoadingCircle = isLoading || (selectedFiles && !doneAll && selectedFiles !== failedFiles);

        return (
            <button
                type="button"
                data-test-id="attachments-item"
                onClick={() => !selectedAsset && onDownload?.()}
                ref={ref}
                style={{
                    ...transformStyle,
                    opacity: isDragging && !isOverlay ? 0.3 : 1,
                    fontFamily: 'var(-f-theme-settings-body-font-family)',
                }}
                className={joinClassNames([
                    'tw-cursor-pointer tw-text-left tw-w-full tw-relative tw-flex tw-gap-3 tw-px-5 tw-py-3 tw-items-center tw-group hover:tw-bg-surface-hover focus-visible:tw-outline focus-visible:!-tw-outline-offset-4',
                    isDragging ? 'tw-bg-surface-hover' : '',
                ])}
            >
                <div className="tw-text-secondary group-hover:tw-text-container-secondary-on-secondary-container">
                    {showLoadingCircle ? <LoadingCircle size="small" /> : getDecorator(item.objectType)}
                </div>
                <div className="tw-text-small tw-flex-1 tw-min-w-0">
                    <div className="tw-whitespace-nowrap tw-overflow-hidden tw-text-ellipsis tw-font-bold tw-text-secondary group-hover:tw-text-container-secondary-on-secondary-container">
                        <span className="tw-sr-only">Download attachment </span>
                        {item.title}
                    </div>
                    <div className="tw-text-secondary">{`${item.fileSizeHumanReadable} - ${item.extension}`}</div>
                </div>
                {isEditing && (
                    <div
                        data-test-id="attachments-actionbar"
                        className={joinClassNames([
                            'tw-flex tw-gap-0.5 group-hover:tw-opacity-100 group-focus-visible:tw-opacity-100 has-[:focus-visible]:tw-opacity-100',
                            isOverlay || selectedAsset?.id === item.id ? 'tw-opacity-100' : 'tw-opacity-0',
                        ])}
                    >
                        <Button
                            aspect="square"
                            emphasis="weak"
                            aria-label="Drag attachment"
                            className={joinClassNames([
                                isDragging || isOverlay ? 'tw-cursor-grabbing' : 'tw-cursor-grab',
                                'focus-visible:tw-z-[2]',
                            ])}
                            {...draggableProps}
                        >
                            <IconGrabHandle />
                        </Button>
                        <div data-test-id="attachments-actionbar-flyout">
                            <Dropdown.Root
                                open={selectedAsset?.id === item.id}
                                onOpenChange={(isOpen) => setSelectedAsset(isOpen ? item : undefined)}
                            >
                                <Dropdown.Trigger>
                                    <Button
                                        aspect="square"
                                        emphasis={selectedAsset?.id === item.id ? 'default' : 'weak'}
                                        onPress={(e) => {
                                            e?.stopPropagation();
                                            e?.preventDefault();
                                        }}
                                    >
                                        <IconPen size="20" />
                                    </Button>
                                </Dropdown.Trigger>
                                <Dropdown.Content side="right">
                                    <Dropdown.Group>
                                        <Dropdown.Item
                                            data-test-id="menu-item"
                                            onSelect={(event) => {
                                                event?.stopPropagation();
                                                openFileDialog();
                                                setSelectedAsset(undefined);
                                            }}
                                        >
                                            <IconArrowCircleUp size="20" />
                                            Replace with upload
                                        </Dropdown.Item>
                                        <Dropdown.Item
                                            onSelect={(event) => {
                                                event?.stopPropagation();
                                                onReplaceWithBrowse();
                                                setSelectedAsset(undefined);
                                            }}
                                        >
                                            <IconImageStack size="20" />
                                            Replace with asset
                                        </Dropdown.Item>
                                    </Dropdown.Group>
                                    <Dropdown.Group>
                                        <Dropdown.Item
                                            emphasis="danger"
                                            onSelect={(event) => {
                                                event?.stopPropagation();
                                                onDelete();
                                                setSelectedAsset(undefined);
                                            }}
                                        >
                                            <IconTrashBin size="20" />
                                            Delete
                                        </Dropdown.Item>
                                    </Dropdown.Group>
                                </Dropdown.Content>
                            </Dropdown.Root>
                        </div>
                    </div>
                )}
            </button>
        );
    },
);

AttachmentItem.displayName = 'AttachmentItem';

export const SortableAttachmentItem = (props: SortableAttachmentItemProps) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: props.item.id,
    });

    const transformStyle = {
        transform: transform ? `translate(${transform.x}px, ${transform.y}px)` : '',
        transition,
        zIndex: isDragging ? 2 : 1,
    };

    const draggableProps = { ...attributes, ...listeners };

    return (
        <AttachmentItem
            ref={setNodeRef}
            isDragging={isDragging}
            transformStyle={transformStyle}
            draggableProps={draggableProps}
            {...props}
        />
    );
};
