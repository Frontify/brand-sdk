/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type UseVirtualFloatingOptions, flip, offset, useEditorRef } from '@frontify/fondue/rte';

import { FloatingToolbarStyles } from '../../../../../RichTextEditor/plugins/styles';
import { ScopedThemePortal } from '../../../ScopedThemePortal';
import {
    useFloatingButtonEdit,
    useFloatingButtonInsert,
    useFloatingButtonMode,
    useIsFloatingButtonEditing,
    useIsFloatingButtonOpen,
} from '../FloatingButton';

import { EditModal } from './EditButtonModal/EditModal';
import { InsertButtonModal } from './InsertButtonModal/InsertButtonModal';

const floatingOptions: UseVirtualFloatingOptions = {
    placement: 'bottom-start',
    strategy: 'absolute',
    middleware: [
        offset(12),
        flip({
            padding: 12,
            fallbackPlacements: ['bottom-end', 'top-start', 'top-end'],
        }),
    ],
};

export const CustomFloatingButton = () => {
    const { ref: insertRef, ...insertProps } = useFloatingButtonInsert(floatingOptions);
    const { ref: editRef, ...editProps } = useFloatingButtonEdit(floatingOptions);
    const editor = useEditorRef();
    const isOpen = useIsFloatingButtonOpen(editor.id);
    const isEditing = useIsFloatingButtonEditing();
    const mode = useFloatingButtonMode();

    const input = <InsertButtonModal />;
    const editContent = isEditing ? input : <EditModal />;

    return (
        <>
            {isOpen && mode === 'insert' && (
                <ScopedThemePortal
                    data-is-underlay
                    ref={insertRef}
                    {...insertProps}
                    style={{ ...insertProps.style, ...FloatingToolbarStyles.text, zIndex: 'auto' }}
                >
                    {input}
                </ScopedThemePortal>
            )}

            {isOpen && mode === 'edit' && (
                <ScopedThemePortal
                    data-is-underlay
                    ref={editRef}
                    {...editProps}
                    style={{ ...editProps.style, ...FloatingToolbarStyles.text, zIndex: 'auto' }}
                >
                    {editContent}
                </ScopedThemePortal>
            )}
        </>
    );
};
