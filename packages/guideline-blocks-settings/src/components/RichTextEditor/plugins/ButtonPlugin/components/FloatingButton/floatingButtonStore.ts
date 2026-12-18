/* (c) Copyright Frontify Ltd., all rights reserved. */

import { createStore } from '@frontify/fondue/rte';

import { type RichTextButtonStyle } from '../../types';

export type FloatingButtonMode = '' | 'insert' | 'edit';

type FloatingButtonState = {
    openEditorId: null | string;
    mouseDown: boolean;
    updated: boolean;
    url: string;
    text: string;
    buttonStyle: RichTextButtonStyle;
    newTab: boolean;
    mode: FloatingButtonMode;
    isEditing: boolean;
};

type FloatingButtonActions = {
    [Key in keyof FloatingButtonState]: (value: FloatingButtonState[Key]) => void;
} & {
    reset: () => void;
    show: (mode: FloatingButtonMode, editorId: string) => void;
    hide: () => void;
};

type FloatingButtonSelectors = {
    [Key in keyof FloatingButtonState]: () => FloatingButtonState[Key];
} & {
    isOpen: (editorId: string) => boolean;
};

const initialState: FloatingButtonState = {
    openEditorId: null,
    mouseDown: false,
    updated: false,
    url: '',
    text: '',
    buttonStyle: 'primary',
    newTab: false,
    mode: '',
    isEditing: false,
};

const floatingButtonStore = createStore('floatingButton')(initialState)
    .extendActions((set) => ({
        reset: () => {
            set.url('');
            set.text('');
            set.buttonStyle('primary');
            set.newTab(false);
            set.mode('');
            set.isEditing(false);
        },
    }))
    .extendActions((set) => ({
        show: (mode: FloatingButtonMode, editorId: string) => {
            set.mode(mode);
            set.isEditing(false);
            set.openEditorId(editorId);
        },
        hide: () => {
            set.reset();
            set.openEditorId(null);
        },
    }))
    .extendSelectors((state) => ({
        isOpen: (editorId: string) => state.openEditorId === editorId,
    }));

// The explicit types keep the declaration build from referencing the store library's internal types.
export const floatingButtonActions: FloatingButtonActions = floatingButtonStore.set;
export const floatingButtonSelectors: FloatingButtonSelectors = floatingButtonStore.get;
export const floatingButtonHooks: FloatingButtonSelectors = floatingButtonStore.use;
