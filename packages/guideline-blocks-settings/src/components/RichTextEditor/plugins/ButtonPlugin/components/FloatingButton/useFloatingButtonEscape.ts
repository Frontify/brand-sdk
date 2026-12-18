/* (c) Copyright Frontify Ltd., all rights reserved. */

import { focusEditor, useEditorRef, useHotkeys } from '@frontify/fondue/rte';

import { floatingButtonActions, floatingButtonSelectors } from './floatingButtonStore';

export const useFloatingButtonEscape = () => {
    const editor = useEditorRef();

    useHotkeys(
        'escape',
        () => {
            if (floatingButtonSelectors.mode() !== 'edit') {
                return;
            }

            if (floatingButtonSelectors.isEditing()) {
                floatingButtonActions.show('edit', String(editor.id));
                focusEditor(editor, editor.selection ?? undefined);
                return;
            }

            floatingButtonActions.reset();
        },
        {
            enableOnFormTags: ['INPUT'],
            enableOnContentEditable: true,
        },
        [],
    );
};
